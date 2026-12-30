import { database, unseal } from "../../../lib/server/storage.mjs";
import { notion } from "../../../lib/server/notion.mjs";
import { statuses, practiceStatuses } from "../../../lib/views.mjs";
import { createHash, randomUUID } from "node:crypto";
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
    const session = await db.collection("sessions").findOne({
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
    const { id, status, previous } = (await req.json().catch(() => null)) ?? {};
    const jobs = section === "jobs";
    if (
      typeof id !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(id) ||
      !(jobs ? statuses : practiceStatuses).includes(status)
    )
      return reply({ error: "Invalid request." }, 400);
    if (jobs) return reply(await client.update(id, status, previous));
    // Serialize the archive read and write across serverless instances.
    // An abandoned lease expires after the route's maximum lifetime.
    const locks = db.collection("practiceLocks");
    const ownerId = randomUUID();
    try {
      await locks.updateOne(
        { _id: id, expires: { $lte: new Date() } },
        {
          $set: {
            ownerId,
            expires: new Date(Date.now() + (maxDuration + 30) * 1000),
          },
        },
        { upsert: true },
      );
    } catch (error) {
      // An active lease does not match the filter, so the unique _id blocks the insert.
      if (error.code === 11000)
        return reply(
          {
            error: "This question is being saved. Refresh before trying again.",
          },
          409,
        );
      throw error;
    }
    try {
      return reply(await client.mark(id, status, previous));
    } finally {
      await locks.deleteOne({ _id: id, ownerId });
    }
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
