import { MongoClient } from "mongodb";

export interface OwnerDocument {
  _id: "owner";
  username: string;
  /** Hex scrypt hash of the password. */
  hash: string;
  salt: string;
  /** Notion token sealed with DESK_KEY. */
  token: string;
  /** Login attempts since `window`. */
  attempts: number;
  /** The same count for each caller, by the SHA-256 of its IP address. */
  addresses?: Record<string, number>;
  window: Date;
}
export interface SessionDocument {
  /** SHA-256 of the cookie value, so a database leak exposes no sessions. */
  _id: string;
  username: string;
  expires: Date;
}
export interface PracticeLockDocument {
  _id: string;
  ownerId?: string;
  expires: Date;
}

// Reuse one connection pool across hot reloads and warm serverless calls.
declare global {
  var deskMongo: Pick<MongoClient, "db" | "close"> | undefined;
}

export function database() {
  globalThis.deskMongo ??= new MongoClient(process.env.MONGODB_URI ?? "", {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 6000,
  });
  const db = globalThis.deskMongo.db("desk");
  return {
    users: db.collection<OwnerDocument>("users"),
    sessions: db.collection<SessionDocument>("sessions"),
    practiceLocks: db.collection<PracticeLockDocument>("practiceLocks"),
  };
}
