import { ChevronLeft, ChevronRight } from "lucide-react";
import { ExternalLink } from "@/components/shared/external-link";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import type { Job, JobView } from "@/types/desk";
import { FollowUpDate } from "./follow-up-date";
import { JobStatusSelect, type SaveJob } from "./job-status";
import { JobSummary } from "./job-summary";

export const pageSize = 12;

/** Each view shows the date that matters for its next action. */
function dateColumn(view: JobView) {
  if (view === "follow-ups") return "Follow-up";
  return view === "ready-to-apply" ? "Date Found" : "Date Applied";
}

export function JobsTable({
  jobs,
  view,
  page,
  save,
  savingIds,
  onOpen,
  onPage,
}: {
  jobs: Job[];
  view: JobView;
  page: number;
  save: SaveJob;
  savingIds: Set<string>;
  onOpen: (id: string) => void;
  onPage: (page: number) => void;
}) {
  const start = page * pageSize;
  const end = Math.min(start + pageSize, jobs.length);
  const column = dateColumn(view);
  return (
    <>
      <div className="row headings">
        <span>Role & company</span>
        <span>Location</span>
        <span>Status</span>
        <span>{column[0] + column.slice(1).toLowerCase()}</span>
        <span>Posting</span>
        <span />
      </div>
      {jobs.slice(start, end).map((job) => (
        <div className="row" key={job.id}>
          <JobSummary job={job} onOpen={onOpen} />
          <span>{job.Location || "—"}</span>
          <JobStatusSelect
            job={job}
            save={save}
            saving={savingIds.has(job.id)}
          />
          {column === "Follow-up" ? (
            <FollowUpDate job={job} />
          ) : (
            <span>{formatDate(job[column])}</span>
          )}
          <span>
            {job.Posting ? (
              <ExternalLink url={job.Posting}>View</ExternalLink>
            ) : (
              "—"
            )}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={"Open " + job.Role}
            onClick={() => onOpen(job.id)}
          >
            <ChevronRight />
          </Button>
        </div>
      ))}
      <footer>
        {start + 1}–{end} of {jobs.length} jobs{" "}
        <Button
          variant="outline"
          size="icon"
          disabled={!page}
          aria-label="Previous"
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon"
          disabled={end >= jobs.length}
          aria-label="Next"
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight />
        </Button>
      </footer>
    </>
  );
}
