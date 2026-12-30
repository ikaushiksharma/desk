import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { PATCH } from "../app/api/[section]/route.js";
import { seal } from "../lib/server/storage.mjs";

const uri = process.env.DESK_TEST_MONGODB_URI;
test(
  "overlapping practice saves create only one checkbox and release the lease",
  {
    skip: !uri && "set DESK_TEST_MONGODB_URI for integration tests",
    timeout: 15000,
  },
  async (t) => {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    const db = client.db("desk_test_" + randomUUID());
    globalThis.deskMongo = { db: () => db };
    const key = process.env.DESK_KEY;
    process.env.DESK_KEY = randomBytes(32).toString("hex");
    t.after(async () => {
      delete globalThis.deskMongo;
      if (key === undefined) delete process.env.DESK_KEY;
      else process.env.DESK_KEY = key;
      try {
        await db.dropDatabase();
      } finally {
        await client.close();
      }
    });
    const id = randomUUID(),
      sid = randomUUID();
    const locks = db.collection("practiceLocks");
    await db
      .collection("users")
      .insertOne({ _id: "owner", username: "demo", token: seal("mock") });
    await db
      .collection("sessions")
      .insertOne({
        _id: createHash("sha256").update(sid).digest("hex"),
        username: "demo",
        expires: new Date(Date.now() + 60000),
      });
    const save = (status) =>
      PATCH(
        {
          method: "PATCH",
          cookies: { get: () => ({ value: sid }) },
          headers: new Headers({
            origin: (process.env.VERCEL ? "https" : "http") + "://desk.test",
            host: "desk.test",
            "content-type": "application/json",
          }),
          json: async () => ({ id, status, previous: "Pending" }),
        },
        { params: { section: "practice" } },
      );

    const started = Promise.withResolvers(),
      resume = Promise.withResolvers();
    let writes = 0,
      reads = 0;
    t.mock.method(globalThis, "fetch", async (url, { method }) => {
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
    });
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
