"use client";
import dynamic from "next/dynamic";
import { useRoute } from "./lib/use-route";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQueryClient,
  useQuery,
} from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  BookOpen,
  Layers,
  RefreshCw,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

async function api(path, body) {
  const r = await fetch(
    ["login", "logout", "session"].includes(path)
      ? "/api/auth?action=" + path
      : "/api/" + path,
    body
      ? {
          method: ["login", "logout"].includes(path) ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (r.status === 401 && path !== "login") location.reload();
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
}
function Brand() {
  return (
    <div className="brand">
      <span>
        <Layers size={21} />
      </span>
      Desk
    </div>
  );
}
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
// Start the view import alongside its query, and mount its hooks once data arrives.
function panel({ default: View }) {
  return function Panel({ fallback, ...props }) {
    return props.rows ? <View {...props} /> : fallback;
  };
}
const Jobs = dynamic(() => import("./components/jobs").then(panel), {
  loading: () => <LoadingPanel tab="jobs" />,
});
const Practice = dynamic(() => import("./components/practice").then(panel), {
  loading: () => <LoadingPanel tab="practice" />,
});
const workspaceKey = (user, tab) => ["workspace", user, tab];

function LoadingPanel({ tab }) {
  return (
    <div
      role="status"
      aria-label={tab === "jobs" ? "Loading applications" : "Loading questions"}
    >
      <div className="metrics" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <div className="metric skeleton-card" key={i}>
            <span className="shimmer" />
            <span className="shimmer" />
          </div>
        ))}
      </div>
      <section aria-hidden="true">
        {tab === "jobs" && (
          <div className="skeleton-tabs">
            {[1, 2, 3, 4, 5].map((i) => (
              <span className="shimmer" key={i} />
            ))}
          </div>
        )}
        <div className="toolbar">
          <span className="shimmer" />
          <span className="shimmer" />
          <span className="shimmer" />
          {tab === "practice" && <span className="shimmer" />}
        </div>
        <div className="skeleton-heading" />
        {Array.from({ length: 8 }, (_, i) => (
          <div className="skeleton-row" key={i}>
            {tab === "jobs" && <span className="shimmer skeleton-logo" />}
            <span
              className="shimmer"
              style={{ width: [29, 36, 24, 33][i % 4] + "%" }}
            />
            <span className="shimmer" />
            <span className="shimmer" />
          </div>
        ))}
      </section>
    </div>
  );
}

function Workspace({ user, session }) {
  const client = useQueryClient();
  const navigation = useRoute();
  const { tab } = navigation.route;

  const save = useMutation({
    mutationFn: ({ section, change }) => api(section, change),
    onSuccess: (result, { section, change }) => {
      const jobs = section === "jobs";
      const update = (row) => (row.id === change.id ? result : row);
      client.setQueryData(workspaceKey(user, section), (rows) =>
        rows.map((row) =>
          jobs ? update(row) : { ...row, questions: row.questions.map(update) },
        ),
      );
      toast.success(change.status + " · Saved to Notion");
    },
    onError: (e) => toast.error(e.message),
  });
  const query = useQuery({
    queryKey: workspaceKey(user, tab),
    queryFn: () => api(tab),
    enabled: !save.isPending,
  });
  const rows = query.data;
  const busy = query.isFetching || save.isPending;
  const error =
    query.error?.message ||
    (save.variables?.section === tab && save.error?.message);
  async function refresh() {
    save.reset();
    const result = await query.refetch();
    if (result.error) toast.error(result.error.message);
    else if (result.isSuccess) toast.success("Refreshed from Notion");
  }
  const Panel = tab === "jobs" ? Jobs : Practice;
  return (
    <>
      <Tabs value={tab} onValueChange={(tab) => navigation.navigate({ tab })}>
        <header>
          <div className="wrap">
            <Brand />
            <TabsList aria-label="Workspace">
              <TabsTrigger value="jobs">
                <BriefcaseBusiness />
                Applications
              </TabsTrigger>
              <TabsTrigger value="practice">
                <BookOpen />
                Interview prep
              </TabsTrigger>
            </TabsList>
            <div className="account">
              <span title={user}>{user.slice(0, 2).toUpperCase()}</span>
              <Button
                disabled={busy}
                variant="ghost"
                size="icon"
                aria-label="Sign out"
                onClick={async () => {
                  try {
                    session(await api("logout", {}));
                  } catch (e) {
                    toast.error(e.message);
                  }
                }}
              >
                <LogOut />
              </Button>
            </div>
          </div>
        </header>
        <main className="wrap">
          <TabsContent key={tab} value={tab}>
            <div className="title">
              <div>
                <h1>
                  {tab === "jobs" ? "Job applications" : "Interview prep"}
                </h1>
                <p>
                  {tab === "practice"
                    ? rows
                      ? rows.length + " practice sets · Notion archive"
                      : "Notion archive"
                    : "Job tracker · Notion"}
                </p>
              </div>

              <Button
                variant="outline"
                size="lg"
                disabled={busy}
                onClick={refresh}
              >
                <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
                {query.isFetching ? "Refreshing…" : "Refresh"}
              </Button>
            </div>
            {error && <p role="alert">{error}</p>}
            <Panel
              fallback={
                query.isPending || query.isFetching ? (
                  <LoadingPanel tab={tab} />
                ) : null
              }
              navigation={navigation}
              rows={rows}
              save={(change) => save.mutate({ section: tab, change })}
              busy={busy}
              error={error}
            />
          </TabsContent>
        </main>
      </Tabs>
    </>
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
