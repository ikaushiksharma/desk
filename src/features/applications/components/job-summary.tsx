import type { Job } from "@/types/desk";

/** The company badge, role and company. Opens the job's details. */
export function JobSummary({
  job,
  onOpen,
}: {
  job: Job;
  onOpen: (id: string) => void;
}) {
  return (
    <button className="role" onClick={() => onOpen(job.id)}>
      <span className="logo" data-color={job.Company.charCodeAt(0) % 7}>
        {job.Company.slice(0, 2).toUpperCase() || "–"}
      </span>
      <span>
        <strong>{job.Role}</strong>
        <small>{job.Company}</small>
      </span>
    </button>
  );
}
