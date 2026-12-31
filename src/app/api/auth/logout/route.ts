import { fail, isTrustedWrite, reply } from "../../../../server/http.ts";
import { endSession } from "../../../../server/session.ts";

export async function POST(request: Request) {
  if (!isTrustedWrite(request)) return fail(403, "Invalid origin.");
  try {
    return reply({ configured: true }, 200, await endSession(request));
  } catch {
    return fail(
      503,
      "Desk database is unavailable. Check the server configuration.",
    );
  }
}
