import { randomBytes, randomUUID } from "node:crypto";
import type { TestContext } from "node:test";
import { MongoClient } from "mongodb";
import { database } from "../../src/server/database.ts";

const uri = process.env.DESK_TEST_MONGODB_URI;

/** Options for tests that need a disposable MongoDB server. */
export const integration = {
  skip: !uri && "set DESK_TEST_MONGODB_URI for integration tests",
  timeout: 15000,
};

/** Points the app at a randomly named database that is dropped afterwards. */
export function testDatabase(t: TestContext) {
  const client = new MongoClient(uri!, { serverSelectionTimeoutMS: 5000 });
  const db = client.db("desk_test_" + randomUUID());
  globalThis.deskMongo = { db: () => db, close: () => client.close() };
  const key = process.env.DESK_KEY;
  process.env.DESK_KEY = randomBytes(32).toString("hex");
  t.after(async () => {
    globalThis.deskMongo = undefined;
    if (key === undefined) delete process.env.DESK_KEY;
    else process.env.DESK_KEY = key;
    try {
      await db.dropDatabase();
    } finally {
      await client.close();
    }
  });
  return database();
}
