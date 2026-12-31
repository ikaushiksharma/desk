import { formatDate, isPast } from "@/lib/dates";
import type { Job } from "@/types/desk";

const closed = ["Rejected", "Accepted", "Closed", "Withdrawn"];

/** The follow-up date, highlighted once it has passed on an open application. */
export function FollowUpDate({ job }: { job: Job }) {
  const date = job["Follow-up"] ?? "";
  const overdue = !!date && isPast(date) && !closed.includes(job.Status);
  return (
    <span className={overdue ? "overdue" : undefined}>
      {formatDate(date)}
      {overdue && " · Overdue"}
    </span>
  );
}
