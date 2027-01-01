import { useCallback, useEffect, useMemo } from "react";
import { Bookmark, BriefcaseBusiness, Clock3, Send } from "lucide-react";
import { Metrics, type Metric } from "@/components/shared/metrics";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { SectionPage } from "@/features/workspace/components/section-page";
import { useSection } from "@/features/workspace/hooks/use-section";
import type { Navigation } from "@/hooks/use-route";
import type { Job, JobStatus, JobView } from "@/types/desk";
import { filterJobs } from "../filter-jobs";
import { jobsSection } from "../section";
import { JobDialog } from "./job-dialog";
import type { SaveJob } from "./job-status";
import { JobsBoard } from "./jobs-board";
import { JobsTable, pageSize } from "./jobs-table";
import { JobsToolbar } from "./jobs-toolbar";

const metrics: Metric<JobStatus>[] = [
  { label: "All jobs", icon: BriefcaseBusiness, status: "" },
  { label: "Not applied", icon: Bookmark, status: "Not Applied" },
  { label: "Applied", icon: Send, status: "Applied" },
  { label: "In progress", icon: Clock3, status: "In Progress" },
];

function Applications({
  jobs,
  save,
  savingIds,
  navigation,
}: {
  jobs: Job[];
  save: SaveJob;
  savingIds: Set<string>;
  navigation: Navigation;
}) {
  const { route, navigate } = navigation;
  const { view, query, status, sort, id } = route;
  const records = useMemo(
    () => jobs.map((job) => ({ status: job.Status, date: job["Date Found"] })),
    [jobs],
  );
  const list = useMemo(
    () => filterJobs(jobs, { view, query, status, sort }),
    [jobs, view, query, status, sort],
  );
  const lastPage = Math.max(0, Math.ceil(list.length / pageSize) - 1);
  const page = Math.min(route.page, lastPage);
  const selected = jobs.find((job) => job.id === id);
  const missing = !!id && !selected;

  // Correct a URL that points past the last page or to a removed job.
  useEffect(() => {
    if (route.page !== page || missing)
      navigate({ page, ...(missing && { id: null }) }, { replace: true });
  }, [route.page, page, missing, navigate]);

  const onOpen = useCallback((id: string) => navigate({ id }), [navigate]);
  function closeJob() {
    if (history.state?.fromList) history.back();
    else navigate({ id: null }, { replace: true });
  }

  return (
    <>
      <Metrics
        metrics={metrics}
        records={records}
        active={view === "all" ? status : null}
        onChoose={(status) => navigate({ view: "all", status, page: 0 })}
      />
      <Tabs
        asChild
        className="list block"
        value={view}
        onValueChange={(next) => navigate({ view: next as JobView, page: 0 })}
      >
        <section>
          <JobsToolbar navigation={navigation} />
          <TabsContent value={view}>
            {!list.length ? (
              <div className="empty">
                No matching jobs
                <Button
                  variant="outline"
                  onClick={() =>
                    navigate({
                      view: "all",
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
            ) : view === "pipeline" ? (
              <JobsBoard
                jobs={list}
                save={save}
                savingIds={savingIds}
                onOpen={onOpen}
              />
            ) : (
              <JobsTable
                jobs={list}
                view={view}
                page={page}
                save={save}
                savingIds={savingIds}
                onOpen={onOpen}
                onPage={(page) => navigate({ page })}
              />
            )}
          </TabsContent>
        </section>
      </Tabs>
      <JobDialog
        job={selected}
        save={save}
        savingIds={savingIds}
        onClose={closeJob}
      />
    </>
  );
}

export default function ApplicationsPage({
  user,
  navigation,
}: {
  user: string;
  navigation: Navigation;
}) {
  const data = useSection(jobsSection, user);
  return (
    <SectionPage
      tab="jobs"
      title="Job applications"
      summary="Job tracker · Notion"
      data={data}
    >
      {data.rows && (
        <Applications
          jobs={data.rows}
          save={data.save}
          savingIds={data.savingIds}
          navigation={navigation}
        />
      )}
    </SectionPage>
  );
}
