/**
 * Keeps the last synced rows in localStorage so a reload within the stale time
 * does not fetch again. Signing out removes them.
 */
const prefix = "desk:v1:";
const storageKey = (user: string, section: string) =>
  prefix + user + ":" + section;

export interface StoredRows {
  rows: unknown[];
  updatedAt: number;
}

export function readStoredRows(
  user: string,
  section: string,
): StoredRows | undefined {
  try {
    const stored = JSON.parse(
      localStorage.getItem(storageKey(user, section)) ?? "null",
    );
    if (Array.isArray(stored?.rows) && typeof stored.updatedAt === "number")
      return stored;
  } catch {
    // Storage can be blocked or hold an old format. Fetch instead.
  }
}

export function storeRows(user: string, section: string, stored: StoredRows) {
  try {
    localStorage.setItem(storageKey(user, section), JSON.stringify(stored));
  } catch {
    // Storage can be full or blocked. The in-memory cache still works.
  }
}

export function clearStoredRows() {
  try {
    for (const key of Object.keys(localStorage))
      if (key.startsWith(prefix)) localStorage.removeItem(key);
  } catch {
    // Nothing was stored if storage is blocked.
  }
}
