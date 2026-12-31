import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import type { Session } from "@/types/desk";
import { ApiError } from "./api-client";

export const sessionKey = ["session"] as const;
export const workspaceKey = (user: string, section: string) =>
  ["workspace", user, section] as const;

const signedOut = (error: unknown) =>
  error instanceof ApiError && error.status === 401;

/** Drops all loaded records, including the copy stored in IndexedDB. */
export const clearWorkspace = (client: QueryClient) =>
  client.removeQueries({ queryKey: ["workspace"] });

/** Switches the signed-in user and drops everything the last one loaded. */
export function setSession(client: QueryClient, session: Session) {
  client.setQueryData(sessionKey, session);
  clearWorkspace(client);
}

export function createQueryClient() {
  // An expired session shows the sign-in form in place, without a page reload.
  const onError = (error: unknown) => {
    if (signedOut(error)) setSession(client, { configured: true });
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        gcTime: Infinity,
        retry: (failures, error) => failures < 1 && !signedOut(error),
      },
    },
  });
  return client;
}
