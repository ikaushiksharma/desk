import type { StatusChange } from "../types/desk.ts";
import { database } from "./database.ts";
import { unseal } from "./encryption.ts";
import { fail, isTrustedWrite, readJson, reply, UserError } from "./http.ts";
import { createNotion, type Notion } from "./notion/client.ts";
import { findSession } from "./session.ts";

/** Runs a request with the signed-in owner's Notion access. */
export async function withNotion(
  request: Request,
  work: (notion: Notion) => Promise<unknown>,
) {
  try {
    const session = await findSession(request);
    const owner =
      session &&
      (await database().users.findOne(
        { _id: "owner", username: session.username },
        { projection: { token: 1 } },
      ));
    if (!owner) return fail(401, "Sign in again.");
    return reply(await work(createNotion(unseal(owner.token))));
  } catch (error) {
    if (error instanceof UserError) return fail(error.status, error.message);
    return fail(
      502,
      "Could not sync. Check the database and Notion connection.",
    );
  }
}

/** Reads and validates a status change from a same-origin PATCH. */
export async function readChange<Status extends string>(
  request: Request,
  statuses: readonly Status[],
): Promise<StatusChange<Status>> {
  if (!isTrustedWrite(request)) throw new UserError("Invalid origin.", 403);
  const { id, status, previous } = (await readJson(request)) ?? {};
  const known = statuses.find((choice) => choice === status);
  if (typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id) || !known)
    throw new UserError("Invalid request.", 400);
  // `previous` is only compared with Notion, so an unknown value is a conflict.
  return { id, status: known, previous: previous as Status };
}
