import { useCallback, useDeferredValue, useMemo } from "react";
import {
  BookOpen,
  CheckCircle2,
  CircleDashed,
  ListRestart,
} from "lucide-react";
import { Metrics, type Metric } from "@/components/shared/metrics";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { SectionPage } from "@/features/workspace/components/section-page";
import { useSection } from "@/features/workspace/hooks/use-section";
import type { Navigation } from "@/hooks/use-route";
import type { PracticeDay, PracticeStatus } from "@/types/desk";
import {
  filterQuestions,
  findTopic,
  listQuestions,
  listTopics,
} from "../list-questions";
import { practiceSection } from "../section";
import { PracticeToolbar } from "./practice-toolbar";
import { QuestionItem, type SaveQuestion } from "./question-item";

const firstRows = 20;
const metrics: Metric<PracticeStatus>[] = [
  { label: "All questions", icon: BookOpen, status: "" },
  { label: "Pending", icon: CircleDashed, status: "Pending" },
  { label: "Needs revision", icon: ListRestart, status: "Needs revision" },
  { label: "Done", icon: CheckCircle2, status: "Done" },
];

function Questions({
  days,
  save,
  savingIds,
  navigation,
}: {
  days: PracticeDay[];
  save: SaveQuestion;
  savingIds: Set<string>;
  navigation: Navigation;
}) {
  const { route, navigate } = navigation;
  const { query, status, sort } = route;
  const all = useMemo(() => listQuestions(days), [days]);
  const topics = useMemo(() => listTopics(all), [all]);
  const topic = findTopic(topics, route.topic);
  const results = useMemo(
    () => filterQuestions(all, { topic, query, status, sort }),
    [all, topic, query, status, sort],
  );
  // Paint the first rows at once and fill in the rest without blocking input.
  const visible = useDeferredValue(results);
  const limit = useDeferredValue(Infinity, firstRows);

  // Keep the same array until a question opens or closes, so rows can skip rendering.
  const openKey = route.open.join(" ");
  const open = useMemo(() => (openKey ? openKey.split(" ") : []), [openKey]);
  const onOpen = useCallback(
    (open: string[]) => navigate({ open }),
    [navigate],
  );

  if (!days.length)
    return <section className="empty">No practice sets found.</section>;
  return (
    <>
      <Metrics
        metrics={metrics}
        records={all}
        active={status}
        onChoose={(status) => navigate({ status })}
      />
      <section className="list">
        <PracticeToolbar
          navigation={navigation}
          topic={topic}
          topics={topics}
        />
        <div className="questionHead">
          <span>Question · {results.length}</span>
          <span>Topic</span>
          <span>Practice date</span>
          <span>Status</span>
        </div>
        <Accordion type="multiple" value={open} onValueChange={onOpen}>
          {visible.slice(0, limit).map((question) => (
            <QuestionItem
              key={question.id}
              id={question.id}
              title={question.title}
              topic={question.topic}
              date={question.date}
              status={question.status}
              lines={question.lines}
              saving={savingIds.has(question.id)}
              save={save}
            />
          ))}
        </Accordion>
        {!results.length && (
          <div className="empty">
            No matching questions
            <Button
              variant="outline"
              onClick={() => navigate({ topic: "", status: "", query: "" })}
            >
              Clear filters
            </Button>
          </div>
        )}
      </section>
    </>
  );
}

function summarize(days: PracticeDay[] = []) {
  const questions = days.flatMap((day) => day.questions);
  if (!questions.length) return "Notion archive";
  const done = questions.filter(({ status }) => status === "Done").length;
  const percent = Math.round((done / questions.length) * 100);
  return `${days.length} practice sets · ${percent}% done`;
}

export default function PracticePage({
  user,
  navigation,
}: {
  user: string;
  navigation: Navigation;
}) {
  const data = useSection(practiceSection, user);
  return (
    <SectionPage
      tab="practice"
      title="Interview prep"
      summary={summarize(data.rows)}
      data={data}
    >
      {data.rows && (
        <Questions
          days={data.rows}
          save={data.save}
          savingIds={data.savingIds}
          navigation={navigation}
        />
      )}
    </SectionPage>
  );
}
