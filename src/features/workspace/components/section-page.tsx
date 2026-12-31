import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { formatAge } from "@/lib/dates";
import type { SectionName } from "@/types/desk";
import { LoadingPanel } from "./loading-panel";

/** Says how old the data is, or how many changes are still being saved. */
function SyncStatus({
  saving,
  updatedAt,
}: {
  saving: number;
  updatedAt: number;
}) {
  const now = useNow(30_000);
  if (saving)
    return (
      <span className="sync" data-saving>
        Saving {saving} {saving === 1 ? "change" : "changes"}…
      </span>
    );
  if (!updatedAt) return null;
  return (
    <time
      className="sync"
      dateTime={new Date(updatedAt).toISOString()}
      title={new Date(updatedAt).toLocaleString()}
    >
      Updated {formatAge(updatedAt, Math.max(now, updatedAt))}
    </time>
  );
}

/** The heading, refresh button and loading state shared by both sections. */
export function SectionPage({
  tab,
  title,
  summary,
  data,
  children,
}: {
  tab: SectionName;
  title: string;
  summary: string;
  data: {
    rows?: unknown[];
    savingIds: Set<string>;
    isFetching: boolean;
    error: Error | null;
    updatedAt: number;
    refresh: () => void;
  };
  children: ReactNode;
}) {
  const { rows, savingIds, isFetching, error, updatedAt, refresh } = data;
  return (
    <>
      <div className="title">
        <div>
          <h1>{title}</h1>
          <p>{summary}</p>
        </div>
        <div className="actions">
          <SyncStatus saving={savingIds.size} updatedAt={updatedAt} />
          <Button
            variant="outline"
            size="lg"
            disabled={isFetching}
            onClick={refresh}
          >
            <RefreshCw className={isFetching ? "animate-spin" : ""} />
            {isFetching ? "Refreshing…" : "Refresh"}
          </Button>
        </div>
      </div>
      {error && <p role="alert">{error.message}</p>}
      {rows ? children : isFetching && <LoadingPanel tab={tab} />}
    </>
  );
}
