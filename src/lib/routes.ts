import {
  jobSorts,
  jobStatuses,
  jobViews,
  practiceSorts,
  practiceStatuses,
} from "./constants.ts";
import type { Route } from "../types/desk.ts";

export const slug = (value: string) =>
  value.toLowerCase().replace(/[ /]+/g, "-");
const option = <T extends string>(
  choices: readonly T[],
  value: string | null,
) => choices.find((choice) => slug(choice) === value);
const validId = (id: string) => /^[a-z0-9-]{1,64}$/i.test(id);

export function readRoute({
  pathname,
  search,
}: Pick<Location, "pathname" | "search">): Route {
  const [, section, subtab = ""] = pathname.split("/");
  const params = new URLSearchParams(search);
  const query = params.get("q") || "";
  const status = params.get("status");
  const sort = params.get("sort");

  if (section === "interview-prep") {
    const topic = params.get("topic") || "";
    return {
      tab: "practice",
      view: "all",
      topic: topic === "js-ts-coding" ? "javascript-typescript" : topic,
      query,
      status: option(practiceStatuses, status) || "",
      sort: option(practiceSorts, sort) || "Newest",
      page: 0,
      id: null,
      open: [...new Set(params.getAll("open").filter(validId))],
    };
  }

  const view = option(jobViews, subtab) || "all";
  const page = Number(params.get("page"));
  const job = params.get("job") || "";
  return {
    tab: "jobs",
    view,
    query,
    status: option(jobStatuses, status) || "",
    sort: option(jobSorts, sort) || "",
    page:
      view !== "pipeline" && Number.isSafeInteger(page) && page > 0
        ? page - 1
        : 0,
    id: validId(job) ? job : null,
    open: [],
  };
}

export function routeUrl(route: Partial<Route>) {
  const { tab, view = "all", topic, query, status, sort, page = 0, id } = route;
  const practice = tab === "practice";
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (practice && topic) params.set("topic", topic);
  if (status) params.set("status", slug(status));
  if (sort && !(practice && sort === "Newest")) params.set("sort", slug(sort));
  if (practice) {
    for (const key of route.open || []) params.append("open", key);
  } else {
    if (page > 0 && view !== "pipeline") params.set("page", String(page + 1));
    if (id) params.set("job", id);
  }
  const path = practice ? "/interview-prep" : "/applications/" + view;
  return path + (params.size ? "?" + params : "");
}
