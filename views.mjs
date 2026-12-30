export const practiceStatuses = ["Pending", "Needs revision", "Done"];
export const statuses = [
  "Not Applied",
  "Applied",
  "Pending",
  "In Progress",
  "Rejected",
  "Accepted",
  "Closed",
  "Withdrawn",
];
export const views = [
  "All jobs",
  "Application Pipeline",
  "Follow-ups",
  "Ready to Apply",
  "Default view · Visa",
];
export function filterJobs(rows, view, search, status, sort) {
  const date =
    view === 2 ? "Follow-up" : view === 4 ? "Date Applied" : "Date Found";
  const term = search.trim().toLowerCase();
  const visible = rows.filter(
    (r) =>
      (!status || status === r.Status) &&
      (!term || Object.values(r).join(" ").toLowerCase().includes(term)) &&
      (view !== 2 ||
        (r["Follow-up"] &&
          ["Applied", "Pending", "In Progress"].includes(r.Status))) &&
      (view !== 3 || r.Status === "Not Applied") &&
      (view !== 4 ||
        (r.Status === "Applied" && r.Company.toLowerCase().includes("visa"))),
  );
  return visible.sort((a, b) =>
    sort === "Company"
      ? a.Company.localeCompare(b.Company)
      : (a[date] || "").localeCompare(b[date] || "") *
        (sort === "Oldest" || (!sort && view === 2) ? 1 : -1),
  );
}
