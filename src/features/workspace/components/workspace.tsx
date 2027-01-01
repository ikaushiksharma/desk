import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { jobsSection } from "@/features/applications/section";
import { practiceSection } from "@/features/practice/section";
import { useRoute } from "@/hooks/use-route";
import type { SectionName, Session } from "@/types/desk";
import { sectionQuery } from "../section";
import { LoadingPanel } from "./loading-panel";
import { WorkspaceHeader } from "./workspace-header";

const importPage = {
  jobs: () => import("@/features/applications/components/applications-page"),
  practice: () => import("@/features/practice/components/practice-page"),
};
const ApplicationsPage = dynamic(importPage.jobs, {
  loading: () => <LoadingPanel tab="jobs" />,
});
const PracticePage = dynamic(importPage.practice, {
  loading: () => <LoadingPanel tab="practice" />,
});

/** Loads the visible section first, then the other so switching is instant. */
function usePreload(user: string, tab: SectionName) {
  const client = useQueryClient();
  useEffect(() => {
    const load = {
      jobs: () => client.prefetchQuery(sectionQuery(jobsSection, user)),
      practice: () => client.prefetchQuery(sectionQuery(practiceSection, user)),
    };
    const other = tab === "jobs" ? "practice" : "jobs";
    void load[tab]().then(() => {
      void importPage[other]();
      return load[other]();
    });
    // Later tab changes find both sections cached.
  }, [client, user]);
}

export function Workspace({
  user,
  onSession,
}: {
  user: string;
  onSession: (session: Session) => void;
}) {
  const navigation = useRoute();
  const { tab } = navigation.route;
  usePreload(user, tab);
  const Page = tab === "jobs" ? ApplicationsPage : PracticePage;
  return (
    <Tabs
      className="block"
      value={tab}
      onValueChange={(next) =>
        navigation.navigate({ tab: next as SectionName })
      }
    >
      <WorkspaceHeader user={user} onSession={onSession} />
      <main className="wrap">
        <TabsContent key={tab} value={tab}>
          <Page user={user} navigation={navigation} />
        </TabsContent>
      </main>
    </Tabs>
  );
}
