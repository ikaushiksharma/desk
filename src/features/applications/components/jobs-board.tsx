import { useMemo } from "react";
import { jobStatuses } from "@/lib/constants";
import type { Job } from "@/types/desk";
import { FollowUpDate } from "./follow-up-date";
import { JobStatusSelect, type SaveJob } from "./job-status";
import { JobSummary } from "./job-summary";

export function JobsBoard({
  jobs,
  save,
  savingIds,
  onOpen,
}: {
  jobs: Job[];
  save: SaveJob;
  savingIds: Set<string>;
  onOpen: (id: string) => void;
}) {
  const columns = useMemo(
    () => Object.groupBy(jobs, (job) => job.Status),
    [jobs],
  );
  return (
    <div className="board">
      {jobStatuses.map((status) => {
        const column = columns[status] ?? [];
        return (
          <div key={status}>
            <h3>
              <i data-tone={status} />
              {status}
              <span className="count">{column.length}</span>
            </h3>
            {!column.length && <p className="board-empty">No jobs</p>}
            {column.map((job) => (
              <article key={job.id}>
                <JobSummary job={job} onOpen={onOpen} />
                {job["Next Step"] && <p>{job["Next Step"]}</p>}
                {job["Follow-up"] && (
                  <small>
                    Follow up <FollowUpDate job={job} />
                  </small>
                )}
                <JobStatusSelect
                  job={job}
                  save={save}
                  saving={savingIds.has(job.id)}
                />
              </article>
            ))}
          </div>
        );
      })}
    </div>
  );
}
