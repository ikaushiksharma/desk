import { useMemo, useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  ArrowDownUp,
  ChevronRight,
  ChevronLeft,
  Send,
  Bookmark,
  Clock3,
  LayoutGrid,
  CalendarDays,
  Table2,
  Columns3,
  ListFilter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { statuses, views, filterJobs } from "@/lib/views.mjs";
import { jobSorts } from "@/lib/routes.mjs";
import {
  Link,
  Pick,
  Metrics,
  SearchBar,
  date,
} from "./desk-controls";

function Status({ row, save, busy }) {
  return (
    <Pick
      status
      label={"Status for " + row.Company + " " + row.Role}
      options={statuses}
      value={row.Status}
      disabled={busy}
      change={(status) => save({ id: row.id, status, previous: row.Status })}
    />
  );
}

export default function Jobs({ rows, save, busy, error, navigation }) {
  const { route, navigate } = navigation;
  const { view, query, status, sort, page, id } = route;
  const list = useMemo(
    () => filterJobs(rows, view, query, status, sort),
    [rows, view, query, status, sort],
  );
  const columns = useMemo(
    () => (view === 1 ? Object.groupBy(list, (r) => r.Status) : null),
    [view, list],
  );
  const selected = rows.find((r) => r.id === id);
  // Keep the last record available while Radix closes the dialog.
  const [lastJob, setLastJob] = useState(selected);
  if (selected && selected !== lastJob) setLastJob(selected);
  const current = Math.min(page, Math.max(0, Math.ceil(list.length / 12) - 1)),
    start = current * 12;
  useEffect(() => {
    if (page !== current || (id && !selected))
      navigate({ page: current, id: selected?.id || null }, { replace: true });
  }, [page, current, id, selected]);
  const badge = (r) => <Status row={r} save={save} busy={busy} />;
  const role = (r) => (
    <button className="role" onClick={() => navigate({ id: r.id })}>
      <span className="logo" data-color={r.Company.charCodeAt(0) % 7}>
        {r.Company.slice(0, 2).toUpperCase() || "–"}
      </span>
      <span>
        <strong>{r.Role}</strong>
        <small>{r.Company}</small>
      </span>
    </button>
  );
  return (
    <>
      <Metrics
        rows={rows}
        active={view === 0 ? status : null}
        choose={(status) => navigate({ view: 0, status, page: 0 })}
        items={[
          ["All jobs", BriefcaseBusiness, ""],
          ["Not applied", Bookmark, "Not Applied"],
          ["Applied", Send, "Applied"],
          ["In progress", Clock3, "In Progress"],
        ]}
      />
      <section>
        <div className="views">
          {views.map((v, i) => {
            const Icon = [LayoutGrid, Columns3, CalendarDays, Bookmark, Table2][
              i
            ];
            return (
              <button
                key={v}
                aria-pressed={view === i}
                onClick={() => navigate({ view: i, page: 0 })}
              >
                <Icon size={16} />
                {v}
              </button>
            );
          })}
        </div>
        <div className="toolbar">
          <SearchBar
            {...navigation}
            placeholder="Search roles, companies, skills…"
          />
          <Pick
            label="Filter status"
            icon={ListFilter}
            value={status || "All statuses"}
            options={["All statuses", ...statuses]}
            change={(s) =>
              navigate({ status: s === "All statuses" ? "" : s, page: 0 })
            }
          />
          <Pick
            label="Sort jobs"
            icon={ArrowDownUp}
            value={sort || "View order"}
            caption={sort || "Sort"}
            options={["View order", ...jobSorts]}
            change={(s) =>
              navigate({ sort: s === "View order" ? "" : s, page: 0 })
            }
          />
        </div>
        {!list.length ? (
          <div className="empty">
            No matching jobs
            <Button
              variant="outline"
              onClick={() =>
                navigate({
                  view: 0,
                  query: "",
                  status: "",
                  sort: "",
                  page: 0,
                })
              }
            >
              Show all jobs
            </Button>
          </div>
        ) : view === 1 ? (
          <div className="board">
            {statuses.map((s) => (
              <div key={s}>
                <h3>
                  {s} · {columns[s]?.length || 0}
                </h3>
                {columns[s]?.map((r) => (
                  <article key={r.id}>
                    {role(r)}
                    <p>{r["Next Step"]}</p>
                    {r["Follow-up"] && (
                      <small>Follow up {date(r["Follow-up"])}</small>
                    )}
                    {badge(r)}
                  </article>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="row headings">
              <span>Role & company</span>
              <span>Location</span>
              <span>Status</span>
              <span>
                {view === 2
                  ? "Follow-up"
                  : view === 3
                    ? "Date found"
                    : "Date applied"}
              </span>
              <span>Posting</span>
              <span />
            </div>
            {list.slice(start, start + 12).map((r) => (
              <div className="row" key={r.id}>
                {role(r)}
                <span>{r.Location || "—"}</span>
                {badge(r)}
                <span>
                  {date(
                    r[
                      view === 2
                        ? "Follow-up"
                        : view === 3
                          ? "Date Found"
                          : "Date Applied"
                    ],
                  )}
                </span>
                <span>
                  {r.Posting ? <Link url={r.Posting}>View</Link> : "—"}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={"Open " + r.Role}
                  onClick={() => navigate({ id: r.id })}
                >
                  <ChevronRight />
                </Button>
              </div>
            ))}
            <footer>
              {start + 1}–{Math.min(start + 12, list.length)} of {list.length}{" "}
              jobs{" "}
              <Button
                variant="outline"
                size="icon"
                disabled={!current}
                aria-label="Previous"
                onClick={() => navigate({ page: current - 1 })}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon"
                disabled={start + 12 >= list.length}
                aria-label="Next"
                onClick={() => navigate({ page: current + 1 })}
              >
                <ChevronRight />
              </Button>
            </footer>
          </>
        )}
      </section>
      {lastJob && (
        <Dialog
          open={!!selected}
          onOpenChange={(open) => {
            if (!open)
              history.state?.fromList
                ? history.back()
                : navigate({ id: null }, { replace: true });
          }}
        >
          <DialogContent className="sm:max-w-xl">
            <DialogTitle>{lastJob.Role}</DialogTitle>
            <DialogDescription>{lastJob.Company}</DialogDescription>
            {badge(lastJob)}
            {error && <p role="alert">{error}</p>}
            <dl>
              {Object.entries(lastJob)
                .filter(
                  ([k]) =>
                    !["Role", "Company", "Status", "id", "url"].includes(k),
                )
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>
                      {/^https?:\/\//i.test(v) ? (
                        <Link url={v}>Open link</Link>
                      ) : (
                        v || "—"
                      )}
                    </dd>
                  </div>
                ))}
            </dl>
            <Link url={lastJob.url}>Open in Notion</Link>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
