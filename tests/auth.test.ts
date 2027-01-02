import test from "node:test";
import assert from "node:assert/strict";
import { createHash, scryptSync } from "node:crypto";
import { POST as login } from "../src/app/api/auth/login/route.ts";
import { POST as logout } from "../src/app/api/auth/logout/route.ts";
import { GET as session } from "../src/app/api/auth/session/route.ts";
import { integration, testDatabase } from "./helpers/database.ts";

const url = "https://desk.test/api/auth/";
const headers = {
  host: "desk.test",
  origin: "https://desk.test",
  "content-type": "application/json",
  "x-forwarded-proto": "https",
};
const post = (body: unknown, extra: Record<string, string> = {}) =>
  new Request(url, {
    method: "POST",
    headers: { ...headers, ...extra },
    body: JSON.stringify(body),
  });
const credentials = { username: "demo", password: "test-password" };

async function addOwner(t: Parameters<typeof testDatabase>[0]) {
  const db = testDatabase(t);
  // The stored format is the one existing accounts use: hex scrypt, N=16384, r=8, p=1.
  await db.users.insertOne({
    _id: "owner",
    username: credentials.username,
    salt: "test-salt",
    hash: scryptSync(credentials.password, "test-salt", 64, {
      N: 16384,
      r: 8,
      p: 1,
    }).toString("hex"),
    token: "",
    attempts: 0,
    window: new Date(),
  });
  return db;
}

test("sign in, restore the session, then sign out", integration, async (t) => {
  const db = await addOwner(t);
  const user = async (cookie?: string) => {
    const response = await session(
      new Request(url, { headers: cookie ? { cookie } : {} }),
    );
    assert.equal(response.status, 200);
    return (await response.json()).user;
  };
  assert.equal(await user(), undefined);

  const signedIn = await login(post(credentials));
  assert.equal(signedIn.status, 200);
  assert.equal((await signedIn.json()).user, "demo");
  const setCookie = signedIn.headers.get("set-cookie") ?? "";
  for (const attribute of [
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Path=/",
    "Max-Age=43200",
  ])
    assert.ok(setCookie.includes("; " + attribute), attribute);

  const cookie = setCookie.split(";")[0]!;
  assert.equal(await user("other=1; " + cookie), "demo");
  const saved = await db.sessions.findOne({});
  const value = cookie.split("=")[1]!;
  assert.equal(saved?._id, createHash("sha256").update(value).digest("hex"));

  const signedOut = await logout(post({}, { cookie }));
  assert.equal(signedOut.status, 200);
  assert.match(signedOut.headers.get("set-cookie") ?? "", /Max-Age=0/);
  assert.equal(await user(cookie), undefined);
  assert.equal(await db.sessions.countDocuments(), 0);
});

test(
  "limit login attempts and reset after a minute",
  integration,
  async (t) => {
    const db = await addOwner(t);
    const attempt = async (body: unknown) => (await login(post(body))).status;
    for (let i = 0; i < 8; i++)
      assert.equal(await attempt({ ...credentials, password: "wrong" }), 401);
    assert.equal(await attempt(credentials), 429);
    await db.users.updateOne(
      { _id: "owner" },
      { $set: { window: new Date(Date.now() - 61_000) } },
    );
    assert.equal(await attempt({ ...credentials, username: "other" }), 401);
    assert.equal(await attempt(credentials), 200);
    assert.equal((await db.users.findOne({ _id: "owner" }))?.attempts, 0);
    assert.equal(await db.sessions.countDocuments(), 1);
  },
);

test(
  "a stranger guessing passwords does not lock the owner out",
  integration,
  async (t) => {
    const db = await addOwner(t);
    process.env.VERCEL = "1";
    t.after(() => delete process.env.VERCEL);
    const attempt = async (address: string, password: string) =>
      (
        await login(
          post({ ...credentials, password }, { "x-real-ip": address }),
        )
      ).status;
    for (let i = 0; i < 8; i++)
      assert.equal(await attempt("203.0.113.9", "wrong"), 401);
    assert.equal(await attempt("203.0.113.9", credentials.password), 429);
    assert.equal(await attempt("198.51.100.7", credentials.password), 200);

    await db.users.updateOne({ _id: "owner" }, { $set: { attempts: 200 } });
    assert.equal(await attempt("198.51.100.8", "wrong"), 429);
  },
);

test("reject cross-site and malformed sign-in requests", async () => {
  const status = async (request: Request) => (await login(request)).status;
  assert.equal(
    await status(post(credentials, { origin: "https://evil.test" })),
    403,
  );
  assert.equal(
    await status(post(credentials, { "content-type": "text/plain" })),
    403,
  );
  assert.equal(await status(post({ username: "demo" })), 400);
  assert.equal(
    await status(post({ ...credentials, x: "x".repeat(6000) })),
    400,
  );
  assert.equal(
    (await logout(post({}, { origin: "https://evil.test" }))).status,
    403,
  );
});
