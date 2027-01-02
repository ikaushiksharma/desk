import {
  fail,
  isTrustedWrite,
  readJson,
  reply,
} from "../../../../server/http.ts";
import { checkLogin } from "../../../../server/login.ts";
import { startSession } from "../../../../server/session.ts";

export async function POST(request: Request) {
  if (!isTrustedWrite(request)) return fail(403, "Invalid origin.");
  const { username, password } = (await readJson(request)) ?? {};
  if (typeof username !== "string" || typeof password !== "string")
    return fail(400, "Invalid login.");
  try {
    const result = await checkLogin(request, username, password);
    if (result === "limited") return fail(429, "Try again in one minute.");
    if (result === "invalid")
      return fail(401, "Check your username and password.");
    const cookie = await startSession(request, username);
    return reply({ configured: true, user: username }, 200, cookie);
  } catch {
    return fail(
      503,
      "Desk database is unavailable. Check the server configuration.",
    );
  }
}
