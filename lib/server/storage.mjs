import { MongoClient } from "mongodb";
import { createDecipheriv, createCipheriv, randomBytes } from "node:crypto";
export function database() {
  const client = (globalThis.deskMongo ??= new MongoClient(
    process.env.MONGODB_URI,
    { maxPoolSize: 5, serverSelectionTimeoutMS: 6000 },
  ));
  return client.db("desk");
}
const key = () => Buffer.from(process.env.DESK_KEY, "hex");
export function seal(token) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}
export function unseal(value) {
  const data = Buffer.from(value, "base64");
  const cipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([
    cipher.update(data.subarray(28)),
    cipher.final(),
  ]).toString("utf8");
}
