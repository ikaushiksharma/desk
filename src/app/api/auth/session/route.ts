import { fail, reply } from "../../../../server/http.ts";
import { findSession } from "../../../../server/session.ts";

export async function GET(request: Request) {
  try {
    const session = await findSession(request);
    return reply({ configured: true, user: session?.username });
  } catch {
    return fail(
      503,
      "Desk database is unavailable. Check the server configuration.",
    );
  }
}
