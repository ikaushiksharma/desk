import { StatusSelect } from "@/components/shared/option-select";
import { jobStatuses } from "@/lib/constants";
import type { Job, JobStatus } from "@/types/desk";

export type SaveJob = (change: { id: string; status: JobStatus | "" }) => void;

export function JobStatusSelect({
  job,
  save,
  saving,
}: {
  job: Job;
  save: SaveJob;
  saving: boolean;
}) {
  return (
    <StatusSelect<JobStatus | "">
      label={"Status for " + job.Company + " " + job.Role}
      options={jobStatuses}
      value={job.Status}
      saving={saving}
      onChange={(status) => save({ id: job.id, status })}
    />
  );
}
