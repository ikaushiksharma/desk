import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { LoginScreen } from "@/features/auth/login-screen";
import { api } from "@/lib/api-client";
import { sessionKey, setSession } from "@/lib/query-client";
import { clearStoredRows } from "@/lib/stored-rows";
import type { Session } from "@/types/desk";
import { Workspace } from "./workspace";

async function loadSession() {
  const session = await api.session();
  // The session may have expired while Desk was closed.
  if (!session.user) clearStoredRows();
  return session;
}

/** Shows the workspace once the session is known, or the sign-in form. */
export function Desk() {
  const client = useQueryClient();
  const {
    data: session,
    isPending,
    refetch,
  } = useQuery({
    queryKey: sessionKey,
    queryFn: loadSession,
    staleTime: Infinity,
  });
  const onSession = (next: Session) => setSession(client, next);

  if (isPending)
    return (
      <div className="center" role="status" aria-label="Opening Desk">
        <span className="shimmer opening" />
      </div>
    );
  if (!session)
    return (
      <div className="center">
        Unable to reach Desk.<Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  if (!session.user) return <LoginScreen onLogin={onSession} />;
  return (
    <Workspace key={session.user} user={session.user} onSession={onSession} />
  );
}
