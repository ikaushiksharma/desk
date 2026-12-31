import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import type { Session } from "@/types/desk";
import { ApiError } from "./api-client";
import { clearStoredRows, storeRows } from "./stored-rows";

export const sessionKey = ["session"] as const;
export const workspaceKey = (user: string, section: string) =>
  ["workspace", user, section] as const;

const signedOut = (error: unknown) =>
  error instanceof ApiError && error.status === 401;

/** Switches the signed-in user and drops everything the last one loaded. */
export function setSession(client: QueryClient, session: Session) {
  client.setQueryData(sessionKey, session);
  client.removeQueries({ queryKey: ["workspace"] });
  if (!session.user) clearStoredRows();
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
  client.getQueryCache().subscribe((event) => {
    if (event.type !== "updated" || event.action.type !== "success") return;
    const [scope, user, section] = event.query.queryKey as string[];
    const { data, dataUpdatedAt } = event.query.state;
    if (scope === "workspace" && user && section)
      storeRows(user, section, {
        rows: data as unknown[],
        updatedAt: dataUpdatedAt,
      });
  });
  return client;
}
