import { memo } from "react";
import { ExternalLink } from "@/components/shared/external-link";
import { StatusSelect } from "@/components/shared/option-select";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { practiceStatuses } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import type { PracticeLine, PracticeStatus } from "@/types/desk";
import { QuestionLines } from "./question-lines";

const archiveUrl = "https://www.notion.so/433b7e8dd527810ca35aebb86689928b#";

export type SaveQuestion = (change: {
  id: string;
  status: PracticeStatus;
}) => void;

/** Takes plain values so an unchanged question skips rendering. */
export const QuestionItem = memo(function QuestionItem({
  id,
  title,
  topic,
  date,
  status,
  lines,
  saving,
  save,
}: {
  id: string;
  title: string;
  topic: string;
  date: string;
  status: PracticeStatus;
  lines: PracticeLine[];
  saving: boolean;
  save: SaveQuestion;
}) {
  return (
    <AccordionItem value={id}>
      <div className="question">
        <AccordionTrigger>
          <span>{title}</span>
        </AccordionTrigger>
        <span className="topic">{topic}</span>
        <time dateTime={date}>{formatDate(date)}</time>
        <StatusSelect
          label={"Status for " + title + " on " + formatDate(date)}
          value={status}
          options={practiceStatuses}
          saving={saving}
          onChange={(status) => save({ id, status })}
        />
      </div>
      <AccordionContent>
        <QuestionLines lines={lines} />
        {id.length === 36 && (
          <ExternalLink url={archiveUrl + id.replaceAll("-", "")}>
            Open in Notion
          </ExternalLink>
        )}
      </AccordionContent>
    </AccordionItem>
  );
});
