import { createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { database } from "./database.ts";

const maxAttemptsPerAddress = 8;
/** Across everyone, for someone guessing from many addresses. */
const maxAttempts = 200;
const attemptWindow = 60_000;
const hashPassword = promisify<string, string, number, Buffer>(scrypt);

export type LoginResult = "ok" | "invalid" | "limited";

/** Vercel sets this header itself. Anywhere else the caller could make it up, so all share a limit. */
const clientAddress = (request: Request) =>
  (process.env.VERCEL && request.headers.get("x-real-ip")) || "";

/** Checks the owner's password, allowing each address eight attempts per minute. */
export async function checkLogin(
  request: Request,
  username: string,
  password: string,
): Promise<LoginResult> {
  const { users } = database();
  const owner = await users.findOne({ _id: "owner" });
  if (!owner) throw Error("The owner account is missing.");

  if (Date.now() - owner.window.getTime() > attemptWindow)
    await users.updateOne(
      { _id: "owner" },
      { $set: { window: new Date(), attempts: 0, addresses: {} } },
    );
  // Count the attempt before hashing so parallel guesses share one limit.
  const address =
    "addresses." +
    createHash("sha256").update(clientAddress(request)).digest("hex");
  const counted = await users.findOneAndUpdate(
    {
      _id: "owner",
      attempts: { $lt: maxAttempts },
      [address]: { $not: { $gte: maxAttemptsPerAddress } },
    },
    { $inc: { attempts: 1, [address]: 1 } },
  );
  if (!counted) return "limited";

  const expected = Buffer.from(owner.hash, "hex");
  const actual = await hashPassword(password, owner.salt, 64);
  const matches =
    expected.length === actual.length && timingSafeEqual(expected, actual);
  if (!matches || username !== owner.username) return "invalid";

  await users.updateOne(
    { _id: "owner" },
    { $set: { attempts: 0, addresses: {} } },
  );
  return "ok";
}
