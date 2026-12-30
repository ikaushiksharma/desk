import { database, unseal } from "../../../lib/storage.mjs";
import { notion } from "../../../notion.mjs";
import { statuses, practiceStatuses } from "../../../views.mjs";
import { createHash } from "node:crypto";
export const maxDuration = 60;
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function handler(req, { params }) {
  const { section } = await params;
  if (!["jobs", "practice"].includes(section))
    return reply({ error: "Unknown endpoint." }, 404);
  const sid = req.cookies.get("desk.sid")?.value;
  if (!sid) return reply({ error: "Sign in again." }, 401);
  try {
    const db = database();
    const session = await db
      .collection("sessions")
      .findOne({
        _id: createHash("sha256").update(sid).digest("hex"),
        expires: { $gt: new Date() },
      });
    if (!session) return reply({ error: "Sign in again." }, 401);
    const owner = await db
      .collection("users")
      .findOne(
        { _id: "owner", username: session.username },
        { projection: { token: 1 } },
      );
    if (!owner) return reply({ error: "Sign in again." }, 401);
    const client = notion(unseal(owner.token));
    if (req.method === "GET") return reply(await client[section]());
    const origin = req.headers.get("origin");
    if (
      origin !==
        (process.env.VERCEL ? "https://" : "http://") +
          req.headers.get("host") ||
      req.headers.get("content-type") !== "application/json"
    )
      return reply({ error: "Invalid origin." }, 403);
    const { id, status, previous } = await req.json();
    const jobs = section === "jobs";
    if (
      typeof id !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(id) ||
      !(jobs ? statuses : practiceStatuses).includes(status)
    )
      return reply({ error: "Invalid request." }, 400);
    if (jobs) return reply(await client.update(id, status, previous));
    await client.practice();
    return reply(await client.mark(id, status, previous));
  } catch (e) {
    return reply(
      {
        error:
          /^(Notion returned |This application |Refresh the practice |Status could |Progress could )/.test(
            e.message,
          )
            ? e.message
            : "Could not sync. Check the database and Notion connection.",
      },
      502,
    );
  }
}
export { handler as GET, handler as PATCH };
