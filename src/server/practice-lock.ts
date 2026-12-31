import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { database } from "./database.ts";
import { UserError } from "./http.ts";

/**
 * Serializes the archive read and write for one question across serverless
 * instances. A stopped function's lock can be reclaimed once it expires.
 */
export async function withPracticeLock<T>(
  id: string,
  seconds: number,
  work: () => Promise<T>,
) {
  const { practiceLocks } = database();
  const ownerId = randomUUID();
  try {
    await practiceLocks.updateOne(
      { _id: id, expires: { $lte: new Date() } },
      { $set: { ownerId, expires: new Date(Date.now() + seconds * 1000) } },
      { upsert: true },
    );
  } catch (error) {
    // An active lock does not match the filter, so the unique _id blocks the insert.
    if (error instanceof MongoServerError && error.code === 11000)
      throw new UserError(
        "This question is being saved. Refresh before trying again.",
        409,
      );
    throw error;
  }
  try {
    return await work();
  } finally {
    await practiceLocks.deleteOne({ _id: id, ownerId });
  }
}
