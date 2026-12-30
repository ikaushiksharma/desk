import { statuses, practiceStatuses } from "./views.mjs";

export const jobViews = [
  "all",
  "pipeline",
  "follow-ups",
  "ready-to-apply",
  "visa",
];
export const jobSorts = ["Newest", "Oldest", "Company"];
export const practiceSorts = ["Newest", "Oldest", "Question"];

export const slug = (value) => value.toLowerCase().replace(/[ /]+/g, "-");
const option = (choices, value) => choices.find((c) => slug(c) === value);
const validId = (id) => /^[a-z0-9-]{1,64}$/i.test(id);

export function readRoute({ pathname, search }) {
  const [, section, subtab] = pathname.split("/");
  const practice = section === "interview-prep";
  const params = new URLSearchParams(search);
  const view = Math.max(0, jobViews.indexOf(subtab));
  const page = Number(params.get("page"));
  const job = params.get("job") || "";
  return {
    tab: practice ? "practice" : "jobs",
    view: practice ? 0 : view,
    ...(practice && {
      topic:
        params.get("topic") === "js-ts-coding"
          ? "javascript-typescript"
          : params.get("topic") || "",
    }),
    query: params.get("q") || "",
    status:
      option(practice ? practiceStatuses : statuses, params.get("status")) ||
      "",
    sort:
      option(practice ? practiceSorts : jobSorts, params.get("sort")) ||
      (practice ? "Newest" : ""),
    page:
      !practice && view !== 1 && Number.isSafeInteger(page) && page > 0
        ? page - 1
        : 0,
    id: !practice && validId(job) ? job : null,
    open: practice ? [...new Set(params.getAll("open").filter(validId))] : [],
  };
}

export function routeUrl(route) {
  const { tab, view, query, status, sort, page, id, open } = route;
  const practice = tab === "practice";
  const path = practice
    ? "/interview-prep"
    : "/applications/" + (jobViews[view] || "all");
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (practice && route.topic) params.set("topic", route.topic);
  if (status) params.set("status", slug(status));
  if (sort && !(practice && sort === "Newest")) params.set("sort", slug(sort));
  if (practice) {
    for (const key of open || []) params.append("open", key);
  } else {
    if (page > 0 && view !== 1) params.set("page", page + 1);
    if (id) params.set("job", id);
  }
  return path + (params.size ? "?" + params : "");
}
