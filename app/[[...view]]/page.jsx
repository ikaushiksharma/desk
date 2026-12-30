"use client";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
  useQuery,
} from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Toaster } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import Workspace from "@/components/desk/workspace";

function Login({ onLogin }) {
  const [error, setError] = useState(""),
    [busy, pending] = useState(false);
  async function submit(e) {
    e.preventDefault();
    pending(true);
    setError("");
    try {
      onLogin(await api("login", Object.fromEntries(new FormData(e.target))));
    } catch (e) {
      setError(e.message);
      toast.error(e.message);
    } finally {
      pending(false);
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-4">
      <label>
        Username
        <Input name="username" required autoComplete="username" />
      </label>
      <label>
        Password
        <Input
          type="password"
          name="password"
          required
          minLength={10}
          autoComplete="current-password"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <Button size="lg" disabled={busy}>
        {busy ? "Checking…" : "Sign in"}
      </Button>
    </form>
  );
}
function App() {
  const client = useQueryClient();
  const {
    data: state,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["session"],
    queryFn: () => api("session"),
    staleTime: Infinity,
  });
  function set(next) {
    client.setQueryData(["session"], next);
    client.removeQueries({ queryKey: ["workspace"] });
  }
  if (isPending)
    return (
      <div className="center" role="status" aria-label="Opening Desk">
        <span className="shimmer opening" />
      </div>
    );
  if (!state)
    return (
      <div className="center">
        Unable to reach Desk.<Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  if (!state.user)
    return (
      <div className="center">
        <section className="grid gap-6 p-8 w-full max-w-sm">
          <Brand />
          <div>
            <h1>Welcome back</h1>
            <p>Sign in to your career workspace.</p>
          </div>
          <Login onLogin={set} />
        </section>
      </div>
    );
  return <Workspace key={state.user} user={state.user} session={set} />;
}
export default function Desk() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 30000, gcTime: Infinity },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <App />
      <Toaster position="bottom-right" duration={3000} />
    </QueryClientProvider>
  );
}
