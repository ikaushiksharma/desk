import type { PracticeDay, Question, Route } from "../../types/desk.ts";
import { formatDate } from "../../lib/dates.ts";
import { slug } from "../../lib/routes.ts";

export interface DatedQuestion extends Question {
  date: string;
  searchText: string;
}

/** Flattens dated practice sets into searchable questions. */
export function listQuestions(days: PracticeDay[]): DatedQuestion[] {
  return days.flatMap((day) =>
    day.questions.map((question) => {
      const topic = question.topic || "Uncategorized";
      const searchText = [
        question.title,
        topic,
        day.date,
        formatDate(day.date),
        ...question.lines.map((line) => line.text),
      ]
        .join(" ")
        .toLowerCase();
      return { ...question, topic, date: day.date, searchText };
    }),
  );
}

export const listTopics = (questions: DatedQuestion[]) =>
  [...new Set(questions.map((question) => question.topic))].sort((a, b) =>
    a.localeCompare(b),
  );

/** Matches a topic from the URL by its exact name or its slug. */
export const findTopic = (topics: string[], requested = "") =>
  topics.find((topic) => topic === requested) ??
  topics.find((topic) => slug(topic) === requested) ??
  "";

export function filterQuestions(
  questions: DatedQuestion[],
  {
    topic,
    query,
    status,
    sort,
  }: Pick<Route, "query" | "status" | "sort"> & { topic: string },
) {
  const term = query.trim().toLowerCase();
  return questions
    .filter(
      (question) =>
        (!topic || question.topic === topic) &&
        (!status || question.status === status) &&
        question.searchText.includes(term),
    )
    .sort((a, b) =>
      sort === "Question"
        ? a.title.localeCompare(b.title)
        : a.date.localeCompare(b.date) * (sort === "Newest" ? -1 : 1),
    );
}
