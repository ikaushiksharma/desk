import { memo } from "react";
import { StatusSelect } from "@/components/shared/option-select";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { practiceStatuses } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import type { PracticeLine, PracticeStatus } from "@/types/desk";
import { QuestionContent } from "./question-content";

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
    <AccordionItem value={id} className="data-open:bg-muted/40">
      <div className="question">
        <AccordionTrigger className="items-center justify-start gap-3 py-5 wrap-anywhere max-md:py-2 **:data-[slot=accordion-trigger-icon]:order-first **:data-[slot=accordion-trigger-icon]:ml-0">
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
      {/* Automatic height: the measured one cuts text off when the window narrows. */}
      <AccordionContent className="h-auto px-13 pb-5 max-md:px-5">
        <QuestionContent
          title={title}
          topic={topic}
          date={date}
          lines={lines}
        />
      </AccordionContent>
    </AccordionItem>
  );
});
