import { practiceStatuses } from "../../../lib/constants.ts";
import { withPracticeLock } from "../../../server/practice-lock.ts";
import { readChange, withNotion } from "../../../server/section-route.ts";

export const maxDuration = 60;

export const GET = (request: Request) =>
  withNotion(request, (notion) => notion.practice());

export const PATCH = (request: Request) =>
  withNotion(request, async (notion) => {
    const change = await readChange(request, practiceStatuses);
    // Outlive the route so a lock never expires while its save is running.
    return withPracticeLock(change.id, maxDuration + 30, () =>
      notion.markQuestion(change),
    );
  });
