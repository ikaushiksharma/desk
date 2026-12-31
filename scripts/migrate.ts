import { readFileSync } from "node:fs";
import { database } from "../src/server/database.ts";
import { seal, unseal } from "../src/server/encryption.ts";

interface LegacyAccount {
  username: string;
  hash: string;
  salt: string;
  token: string;
}

try {
  const { username, hash, salt, token }: LegacyAccount = JSON.parse(
    readFileSync(".desk.json", "utf8"),
  );
  const { users, sessions } = database();
  await sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  await users.updateOne(
    { _id: "owner" },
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
  const saved = await users.findOne({ _id: "owner" });
  if (
    saved?.username !== username ||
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
