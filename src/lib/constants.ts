export const jobStatuses = [
  "Not Applied",
  "Applied",
  "Pending",
  "In Progress",
  "Rejected",
  "Accepted",
  "Closed",
  "Withdrawn",
] as const;
export const practiceStatuses = ["Pending", "Needs revision", "Done"] as const;

export const jobViews = [
  "all",
  "pipeline",
  "follow-ups",
  "ready-to-apply",
  "visa",
] as const;
export const jobSorts = ["Newest", "Oldest", "Company"] as const;
export const practiceSorts = ["Newest", "Oldest", "Question"] as const;
