import type {
  PersistQueryClientProviderProps,
  Persister,
} from "@tanstack/react-query-persist-client";
import { del, get, set } from "idb-keyval";

const storageKey = "desk-query-cache";

/**
 * Stores the query cache in IndexedDB.
 *
 * TanStack Query calls `persistClient` on every cache event, such as a fetch
 * starting. Only write when the data differs, and write at once so a reload
 * straight after a save still finds it.
 */
function createIndexedDbPersister(): Persister {
  // Unknown until the first write, so an emptied cache always reaches storage.
  let stored: unknown[] | undefined;
  return {
    async persistClient(client) {
      const { queries } = client.clientState;
      const data = queries.flatMap(({ queryHash, state }) => [
        queryHash,
        state.data,
        state.dataUpdatedAt,
      ]);
      if (
        data.length === stored?.length &&
        data.every((value, index) => value === stored?.[index])
      )
        return;
      const previous = stored;
      stored = data;
      try {
        // Signing out empties the cache, which removes the stored copy too.
        await (queries.length ? set(storageKey, client) : del(storageKey));
      } catch (error) {
        // Try again on the next event, unless a newer write has replaced this one.
        if (stored === data) stored = previous;
        throw error;
      }
    },
    restoreClient: () => get(storageKey),
    removeClient: () => del(storageKey),
  };
}

export const persistOptions: PersistQueryClientProviderProps["persistOptions"] =
  {
    persister: createIndexedDbPersister(),
    // Change this when the shape of Job or PracticeDay changes.
    buster: "v2",
    // Show old rows while newer ones load. `staleTime` decides when to refetch.
    maxAge: Infinity,
    dehydrateOptions: {
      shouldDehydrateQuery: ({ queryKey, state }) =>
        queryKey[0] === "workspace" && state.data !== undefined,
      // A queued save must not run again after a reload.
      shouldDehydrateMutation: () => false,
    },
  };
