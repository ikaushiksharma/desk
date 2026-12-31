import { createHash, randomBytes } from "node:crypto";
import { database } from "./database.ts";
import { isSecure } from "./http.ts";

const cookieName = "desk.sid";
const lifetimeSeconds = 12 * 60 * 60;

const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");

function readCookie(request: Request) {
  for (const pair of (request.headers.get("cookie") ?? "").split(";")) {
    const [name, value] = pair.trim().split("=");
    if (name === cookieName && value) return value;
  }
  return null;
}

function cookieHeader(request: Request, value: string, maxAge: number) {
  const secure = isSecure(request) ? "; Secure" : "";
  return {
    "Set-Cookie": `${cookieName}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure}`,
  };
}

/** Finds the signed-in user, or null when the cookie is absent or expired. */
export async function findSession(request: Request) {
  const value = readCookie(request);
  if (!value) return null;
  return database().sessions.findOne({
    _id: digest(value),
    expires: { $gt: new Date() },
  });
}

/** Stores a new session and returns the header that sets its cookie. */
export async function startSession(request: Request, username: string) {
  const value = randomBytes(32).toString("hex");
  await database().sessions.insertOne({
    _id: digest(value),
    username,
    expires: new Date(Date.now() + lifetimeSeconds * 1000),
  });
  return cookieHeader(request, value, lifetimeSeconds);
}

/** Revokes the current session and returns the header that clears its cookie. */
export async function endSession(request: Request) {
  const value = readCookie(request);
  if (value) await database().sessions.deleteOne({ _id: digest(value) });
  return cookieHeader(request, "", 0);
}
