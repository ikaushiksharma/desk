import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { database } from "./database.ts";

const maxAttempts = 8;
const attemptWindow = 60_000;
const hashPassword = promisify<string, string, number, Buffer>(scrypt);

export type LoginResult = "ok" | "invalid" | "limited";

/** Checks the owner's password, allowing eight attempts per minute. */
export async function checkLogin(
  username: string,
  password: string,
): Promise<LoginResult> {
  const { users } = database();
  const owner = await users.findOne({ _id: "owner" });
  if (!owner) throw Error("The owner account is missing.");

  if (Date.now() - owner.window.getTime() > attemptWindow)
    await users.updateOne(
      { _id: "owner" },
      { $set: { window: new Date(), attempts: 0 } },
    );
  // Count the attempt before hashing so parallel guesses share one limit.
  const counted = await users.findOneAndUpdate(
    { _id: "owner", attempts: { $lt: maxAttempts } },
    { $inc: { attempts: 1 } },
  );
  if (!counted) return "limited";

  const expected = Buffer.from(owner.hash, "hex");
  const actual = await hashPassword(password, owner.salt, 64);
  const matches =
    expected.length === actual.length && timingSafeEqual(expected, actual);
  if (!matches || username !== owner.username) return "invalid";

  await users.updateOne({ _id: "owner" }, { $set: { attempts: 0 } });
  return "ok";
}
