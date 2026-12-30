import { database, seal, unseal } from "../lib/server/storage.mjs";
import { readFileSync } from "node:fs";
try {
  const { username, hash, salt, token } = JSON.parse(
    readFileSync(".desk.json", "utf8"),
  );
  const db = database();
  await db
    .collection("sessions")
    .createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  const owner = { _id: "owner" };
  const users = db.collection("users");
  await users.updateOne(
    owner,
    {
      $setOnInsert: {
        username,
        hash,
        salt,
        token: seal(token),
        attempts: 0,
        window: new Date(),
      },
    },
    { upsert: true },
  );
  const saved = await users.findOne(owner);
  if (
    saved.username !== username ||
    saved.hash !== hash ||
    saved.salt !== salt ||
    unseal(saved.token) !== token
  )
    throw Error();
  console.log("Verified the Desk account and encrypted Notion token.");
} catch {
  console.error(
    "Migration failed. Check MongoDB, DESK_KEY and the existing owner. Existing credentials were not overwritten.",
  );
  process.exitCode = 1;
} finally {
  await globalThis.deskMongo?.close();
}
