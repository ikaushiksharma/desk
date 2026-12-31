import { api } from "@/lib/api-client";
import type { Section } from "@/features/workspace/section";
import type { PracticeDay, PracticeStatus, Question } from "@/types/desk";

const patch = (days: PracticeDay[], id: string, fields: Partial<Question>) =>
  days.map((day) =>
    day.questions.some((question) => question.id === id)
      ? {
          ...day,
          questions: day.questions.map((question) =>
            question.id === id ? { ...question, ...fields } : question,
          ),
        }
      : day,
  );

export const practiceSection: Section<PracticeDay, PracticeStatus, Question> = {
  name: "practice",
  load: api.practice,
  save: api.saveQuestion,
  findStatus: (days, id) => {
    for (const day of days)
      for (const question of day.questions)
        if (question.id === id) return question.status;
  },
  withStatus: (days, id, status) => patch(days, id, { status }),
  withSaved: (days, saved) => patch(days, saved.id, saved),
};
