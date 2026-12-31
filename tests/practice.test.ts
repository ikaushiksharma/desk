import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { PATCH as saveJob } from "../src/app/api/jobs/route.ts";
import { GET, PATCH } from "../src/app/api/practice/route.ts";
import { seal } from "../src/server/encryption.ts";
import { integration, testDatabase } from "./helpers/database.ts";

const url = "http://desk.test/api/practice";

async function signIn(t: Parameters<typeof testDatabase>[0]) {
  const db = testDatabase(t);
  const sid = randomUUID();
  await db.users.insertOne({
    _id: "owner",
    username: "demo",
    token: seal("mock"),
    hash: "",
    salt: "",
    attempts: 0,
    window: new Date(),
  });
  await db.sessions.insertOne({
    _id: createHash("sha256").update(sid).digest("hex"),
    username: "demo",
    expires: new Date(Date.now() + 60000),
  });
  const patch = (body: unknown, origin?: string) =>
    new Request(url, {
      method: "PATCH",
      headers: {
        cookie: "desk.sid=" + sid,
        host: "desk.test",
        origin:
          origin ?? (process.env.VERCEL ? "https" : "http") + "://desk.test",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  return { db, patch };
}

test(
  "overlapping practice saves create only one checkbox and release the lease",
  integration,
  async (t) => {
    const { db, patch } = await signIn(t);
    const locks = db.practiceLocks;
    const id = randomUUID();
    const save = (status: string) =>
      PATCH(patch({ id, status, previous: "Pending" }));

    const started = Promise.withResolvers<void>(),
      resume = Promise.withResolvers<void>();
    let writes = 0,
      reads = 0;
    t.mock.method(
      globalThis,
      "fetch",
      async (_url: string, { method }: RequestInit) => {
        if (method === "GET") {
          reads++;
          started.resolve();
          await resume.promise;
          return Response.json({
            results: [
              {
                type: "heading_2",
                heading_2: { rich_text: [{ plain_text: "2026-12-30" }] },
              },
              {
                id,
                type: "numbered_list_item",
                numbered_list_item: { rich_text: [{ plain_text: "Two Sum" }] },
              },
            ],
          });
        }
        writes++;
        return Response.json({
          results: [{ id: randomUUID(), to_do: { checked: true } }],
        });
      },
    );
    // Recover an abandoned lease, then pause the winner while it reads Notion.
    await locks.insertOne({ _id: id, expires: new Date(0) });
    const first = save("Done");
    await Promise.race([
      started.promise,
      first.then((r) => assert.fail("Unexpected early response " + r.status)),
    ]);
    const second = await save("Needs revision");
    resume.resolve();
    assert.equal((await first).status, 200);
    assert.equal(second.status, 409);
    assert.equal(reads, 1);
    assert.equal(writes, 1);
    assert.equal(await locks.countDocuments(), 0);
    t.mock.method(globalThis, "fetch", async () => Response.error());
    assert.equal((await save("Done")).status, 502);
    assert.equal(await locks.countDocuments(), 0);
  },
);

test("reject unauthorized and invalid changes", integration, async (t) => {
  const { patch } = await signIn(t);
  const change = { id: randomUUID(), status: "Done", previous: "Pending" };
  assert.equal((await GET(new Request(url))).status, 401);
  assert.equal((await PATCH(patch(change, "https://evil.test"))).status, 403);
  for (const invalid of [
    { ...change, id: "not-an-id" },
    { ...change, status: "Applied" },
    null,
  ])
    assert.equal((await PATCH(patch(invalid))).status, 400);
  // Job and practice statuses are not interchangeable.
  assert.equal((await saveJob(patch(change))).status, 400);
});
