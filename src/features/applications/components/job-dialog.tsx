import { useState } from "react";
import { ExternalLink, isWebUrl } from "@/components/shared/external-link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate, isDate } from "@/lib/dates";
import type { Job } from "@/types/desk";
import { JobStatusSelect, type SaveJob } from "./job-status";

const headerColumns = ["Role", "Company", "Status", "id", "url"];

function ColumnValue({ value }: { value: string }) {
  if (isWebUrl(value))
    return <ExternalLink url={value}>Open link</ExternalLink>;
  return isDate(value) ? formatDate(value) : value || "—";
}

export function JobDialog({
  job,
  save,
  savingIds,
  onClose,
}: {
  job?: Job;
  save: SaveJob;
  savingIds: Set<string>;
  onClose: () => void;
}) {
  // Keep the last record available while Radix closes the dialog.
  const [lastJob, setLastJob] = useState(job);
  if (job && job !== lastJob) setLastJob(job);
  if (!lastJob) return null;
  return (
    <Dialog open={!!job} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogTitle>{lastJob.Role}</DialogTitle>
        <DialogDescription>{lastJob.Company}</DialogDescription>
        <JobStatusSelect
          job={lastJob}
          save={save}
          saving={savingIds.has(lastJob.id)}
        />
        <dl>
          {Object.entries(lastJob)
            .filter(([column]) => !headerColumns.includes(column))
            .map(([column, value]) => (
              <div key={column}>
                <dt>{column}</dt>
                <dd>
                  <ColumnValue value={value} />
                </dd>
              </div>
            ))}
        </dl>
        <ExternalLink url={lastJob.url}>Open in Notion</ExternalLink>
      </DialogContent>
    </Dialog>
  );
}
