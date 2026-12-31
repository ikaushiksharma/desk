import { jobStatuses } from "../../../lib/constants.ts";
import { readChange, withNotion } from "../../../server/section-route.ts";

export const maxDuration = 60;

export const GET = (request: Request) =>
  withNotion(request, (notion) => notion.jobs());

export const PATCH = (request: Request) =>
  withNotion(request, async (notion) =>
    notion.updateJob(await readChange(request, jobStatuses)),
  );
