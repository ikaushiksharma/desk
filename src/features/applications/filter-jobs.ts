import type { Job, JobView, Route } from "../../types/desk.ts";

const awaitingReply = ["Applied", "Pending", "In Progress"];

/** The date column each saved view sorts by. */
function sortColumn(view: JobView) {
  if (view === "follow-ups") return "Follow-up";
  return view === "visa" ? "Date Applied" : "Date Found";
}

function inView(job: Job, view: JobView) {
  switch (view) {
    case "follow-ups":
      return !!job["Follow-up"] && awaitingReply.includes(job.Status);
    case "ready-to-apply":
      return job.Status === "Not Applied";
    case "visa":
      return (
        job.Status === "Applied" && job.Company.toLowerCase().includes("visa")
      );
    default:
      return true;
  }
}

export function filterJobs(
  jobs: Job[],
  {
    view,
    query,
    status,
    sort,
  }: Pick<Route, "view" | "query" | "status" | "sort">,
) {
  const term = query.trim().toLowerCase();
  const column = sortColumn(view);
  const oldestFirst = sort === "Oldest" || (!sort && view === "follow-ups");
  return jobs
    .filter(
      (job) =>
        (!status || status === job.Status) &&
        (!term || Object.values(job).join(" ").toLowerCase().includes(term)) &&
        inView(job, view),
    )
    .sort((a, b) =>
      sort === "Company"
        ? a.Company.localeCompare(b.Company)
        : (a[column] || "").localeCompare(b[column] || "") *
          (oldestFirst ? 1 : -1),
    );
}
