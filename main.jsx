"use client";
import React, { useState, useEffect, useRef } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
} from "@tanstack/react-query";

import {
  BriefcaseBusiness,
  BookOpen,
  Layers,
  RefreshCw,
  ArrowUpRight,
  ArrowDownUp,
  Search,
  ListRestart,
  ChevronRight,
  ChevronLeft,
  LogOut,
  Send,
  Bookmark,
  Clock3,
  LayoutGrid,
  CalendarDays,
  CheckCircle2,
  Table2,
  Columns3,
  ListFilter,
  Tags,
  CircleDashed,
} from "lucide-react";
import { Button } from "./components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "./components/ui/select";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "./components/ui/accordion";
import { Input } from "./components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./components/ui/tabs";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";
import SpotlightCard from "./components/SpotlightCard";
import { practiceStatuses, statuses, views, filterJobs } from "./views.mjs";
import {
  slug,
  readRoute,
  routeUrl,
  jobSorts,
  practiceSorts,
} from "./routes.mjs";

const formatDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const date = (s) =>
  s ? formatDate.format(new Date(s.slice(0, 10) + "T12:00:00")) : "—";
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
function Link({ url, children }) {
  return /^https?:\/\//i.test(url) ? (
    <a href={url} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={15} />
    </a>
  ) : null;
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
function Pick({
  label,
  options,
  value,
  change,
  icon: Icon,
  caption,
  disabled,
  status = false,
}) {
  return (
    <Select value={value} onValueChange={change} disabled={disabled}>
      <SelectTrigger
        aria-label={label}
        className={status ? "status" : "pick"}
        data-tone={status ? value : undefined}
      >
        {Icon && <Icon />}
        {status && <i />}
        {caption || value || "Set status"}
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        <SelectGroup>
          {options.map((o) => (
            <SelectItem value={o} key={o}>
              {status && <i data-tone={o} />}
              {o}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
function Status({ row, save, busy }) {
  return (
    <Pick
      status
      label={"Status for " + row.Company + " " + row.Role}
      options={statuses}
      value={row.Status}
      disabled={busy}
      change={(status) => save({ id: row.id, status, previous: row.Status })}
    />
  );
}

function Metrics({ items, rows, active, choose, practice = false }) {
  const dateKey = practice ? "date" : "Date Found";
  const dates = [
    ...new Set(rows.map((r) => r[dateKey]?.slice(0, 10)).filter(Boolean)),
  ]
    .sort()
    .slice(-14);
  return (
    <div className="metrics">
      {items.map(([label, Icon, value]) => {
        const matching = value
          ? rows.filter((r) => r[practice ? "status" : "Status"] === value)
          : rows;
        const counts = dates.map(
          (day) => matching.filter((r) => r[dateKey]?.startsWith(day)).length,
        );
        const max = Math.max(1, ...counts);
        return (
          <SpotlightCard
            key={label}
            className="metric"
            spotlightColor="#a58aff"
            intensity={0.15}
            borderGlow={0.7}
            flare={false}
          >
            <button
              aria-pressed={active === value}
              onClick={() => choose(value)}
            >
              <span className="metricTitle">
                <Icon size={17} />
                {label}
              </span>
              <b>{matching.length}</b>
              <span className="bars" aria-hidden="true">
                {counts.map((n, i) => (
                  <span
                    key={dates[i]}
                    title={date(dates[i]) + " · " + n}
                    style={{
                      height: Math.max(3, Math.round((n / max) * 35)),
                      opacity: n ? 0.86 : 0.22,
                    }}
                  />
                ))}
              </span>
            </button>
          </SpotlightCard>
        );
      })}
    </div>
  );
}
function useRoute() {
  const [route, setRoute] = useState(() => readRoute(location));
  const typing = useRef(false);
  useEffect(() => {
    function restore() {
      typing.current = false;
      const next = readRoute(location);
      const url = routeUrl(next);
      if (location.pathname + location.search !== url)
        history.replaceState(history.state, "", url);
      setRoute(next);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  function navigate(patch, { replace = false, search = false } = {}) {
    const current = readRoute(location);
    const switching = patch.tab && patch.tab !== current.tab;
    const next = switching
      ? history.state?.[patch.tab] || { tab: patch.tab }
      : { ...current, ...patch };
    const url = routeUrl(next);
    if (url === location.pathname + location.search) return;
    // Keep the other tab's last view with this history entry. The active view always comes from its URL.
    const state = {
      ...history.state,
      [current.tab]: current,
      fromList: !!patch.id && !current.id,
    };
    history[
      replace || (search && typing.current) ? "replaceState" : "pushState"
    ](state, "", url);
    typing.current = search;
    setRoute(readRoute(location));
  }
  return {
    route,
    navigate,
    endSearch: () => {
      typing.current = false;
    },
  };
}

function SearchBar({ route, navigate, endSearch, placeholder }) {
  return (
    <div className="search">
      <Search size={17} />
      <Input
        type="search"
        value={route.query}
        onChange={(e) =>
          navigate({ query: e.target.value, page: 0 }, { search: true })
        }
        onBlur={endSearch}
        onKeyDown={(e) => {
          if (e.key === "Enter") endSearch();
        }}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}
function Jobs({ rows, save, busy, error, navigation }) {
  const { route, navigate } = navigation;
  const { view, query, status, sort, page, id } = route;
  const list = filterJobs(rows, view, query, status, sort);
  const selected = rows.find((r) => r.id === id);
  const current = Math.min(page, Math.max(0, Math.ceil(list.length / 12) - 1)),
    start = current * 12;
  useEffect(() => {
    if (page !== current || (id && !selected))
      navigate({ page: current, id: selected?.id || null }, { replace: true });
  }, [page, current, id, selected]);
  const badge = (r) => <Status row={r} save={save} busy={busy} />;
  const role = (r) => (
    <button className="role" onClick={() => navigate({ id: r.id })}>
      <span className="logo" data-color={r.Company.charCodeAt(0) % 7}>
        {r.Company.slice(0, 2).toUpperCase() || "–"}
      </span>
      <span>
        <strong>{r.Role}</strong>
        <small>{r.Company}</small>
      </span>
    </button>
  );
  return (
    <>
      <Metrics
        rows={rows}
        active={view === 0 ? status : null}
        choose={(status) => navigate({ view: 0, status, page: 0 })}
        items={[
          ["All jobs", BriefcaseBusiness, ""],
          ["Not applied", Bookmark, "Not Applied"],
          ["Applied", Send, "Applied"],
          ["In progress", Clock3, "In Progress"],
        ]}
      />
      <section>
        <div className="views">
          {views.map((v, i) => {
            const Icon = [LayoutGrid, Columns3, CalendarDays, Bookmark, Table2][
              i
            ];
            return (
              <button
                key={v}
                aria-pressed={view === i}
                onClick={() => navigate({ view: i, page: 0 })}
              >
                <Icon size={16} />
                {v}
              </button>
            );
          })}
        </div>
        <div className="toolbar">
          <SearchBar
            {...navigation}
            placeholder="Search roles, companies, skills…"
          />
          <Pick
            label="Filter status"
            icon={ListFilter}
            value={status || "All statuses"}
            options={["All statuses", ...statuses]}
            change={(s) =>
              navigate({ status: s === "All statuses" ? "" : s, page: 0 })
            }
          />
          <Pick
            label="Sort jobs"
            icon={ArrowDownUp}
            value={sort || "View order"}
            caption={sort || "Sort"}
            options={["View order", ...jobSorts]}
            change={(s) =>
              navigate({ sort: s === "View order" ? "" : s, page: 0 })
            }
          />
        </div>
        {!list.length ? (
          <div className="empty">
            No matching jobs
            <Button
              variant="outline"
              onClick={() =>
                navigate({
                  view: 0,
                  query: "",
                  status: "",
                  sort: "",
                  page: 0,
                })
              }
            >
              Show all jobs
            </Button>
          </div>
        ) : view === 1 ? (
          <div className="board">
            {statuses.map((s) => (
              <div key={s}>
                <h3>
                  {s} · {list.filter((r) => r.Status === s).length}
                </h3>
                {list
                  .filter((r) => r.Status === s)
                  .map((r) => (
                    <article key={r.id}>
                      {role(r)}
                      <p>{r["Next Step"]}</p>
                      {r["Follow-up"] && (
                        <small>Follow up {date(r["Follow-up"])}</small>
                      )}
                      {badge(r)}
                    </article>
                  ))}
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="row headings">
              <span>Role & company</span>
              <span>Location</span>
              <span>Status</span>
              <span>
                {view === 2
                  ? "Follow-up"
                  : view === 3
                    ? "Date found"
                    : "Date applied"}
              </span>
              <span>Posting</span>
              <span />
            </div>
            {list.slice(start, start + 12).map((r) => (
              <div className="row" key={r.id}>
                {role(r)}
                <span>{r.Location || "—"}</span>
                {badge(r)}
                <span>
                  {date(
                    r[
                      view === 2
                        ? "Follow-up"
                        : view === 3
                          ? "Date Found"
                          : "Date Applied"
                    ],
                  )}
                </span>
                <span>
                  {r.Posting ? <Link url={r.Posting}>View</Link> : "—"}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={"Open " + r.Role}
                  onClick={() => navigate({ id: r.id })}
                >
                  <ChevronRight />
                </Button>
              </div>
            ))}
            <footer>
              {start + 1}–{Math.min(start + 12, list.length)} of {list.length}{" "}
              jobs{" "}
              <Button
                variant="outline"
                size="icon"
                disabled={!current}
                aria-label="Previous"
                onClick={() => navigate({ page: current - 1 })}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon"
                disabled={start + 12 >= list.length}
                aria-label="Next"
                onClick={() => navigate({ page: current + 1 })}
              >
                <ChevronRight />
              </Button>
            </footer>
          </>
        )}
      </section>
      {selected && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open)
              history.state?.fromList
                ? history.back()
                : navigate({ id: null }, { replace: true });
          }}
        >
          <DialogContent className="sm:max-w-xl">
            <DialogTitle>{selected.Role}</DialogTitle>
            <DialogDescription>{selected.Company}</DialogDescription>
            {badge(selected)}
            {error && <p role="alert">{error}</p>}
            <dl>
              {Object.entries(selected)
                .filter(
                  ([k]) =>
                    !["Role", "Company", "Status", "id", "url"].includes(k),
                )
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>
                      {/^https?:\/\//i.test(v) ? (
                        <Link url={v}>Open link</Link>
                      ) : (
                        v || "—"
                      )}
                    </dd>
                  </div>
                ))}
            </dl>
            <Link url={selected.url}>Open in Notion</Link>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
function Lines({ lines }) {
  return lines.map(({ code, text, links }, i) => (
    <div key={i} className="lines">
      {code ? (
        <pre>{text}</pre>
      ) : (
        links
          .reduce((line, url) => line.replace(url, ""), text)
          .replace(/LeetCode:\s*$/i, "")
          .trim()
      )}
      {links.map((url) => (
        <Link key={url} url={url}>
          {url.includes("leetcode.com/problems/")
            ? "Solve on LeetCode"
            : url.split("/")[2]}
        </Link>
      ))}
    </div>
  ));
}
function Practice({ rows, busy, save, navigation }) {
  const { route, navigate } = navigation;
  const { query, topic: requestedTopic, status: filter, sort, open } = route;
  const all = rows.flatMap((day) =>
    day.questions.map((q) => ({
      ...q,
      topic: q.topic || "Uncategorized",
      date: day.date,
    })),
  );
  const topics = [...new Set(all.map((q) => q.topic))].sort((a, b) =>
    a.localeCompare(b),
  );
  const topic = topics.includes(requestedTopic)
    ? requestedTopic
    : topics.find((t) => slug(t) === requestedTopic) || "";
  const term = query.trim().toLowerCase();
  const results = all
    .filter(
      (q) =>
        (!topic || q.topic === topic) &&
        (!filter || q.status === filter) &&
        (!term ||
          [
            q.title,
            q.topic,
            q.date,
            date(q.date),
            ...q.lines.map((l) => l.text),
          ]
            .join(" ")
            .toLowerCase()
            .includes(term)),
    )
    .sort((a, b) =>
      sort === "Question"
        ? a.title.localeCompare(b.title)
        : a.date.localeCompare(b.date) * (sort === "Newest" ? -1 : 1),
    );
  if (!rows.length)
    return <section className="empty">No practice sets found.</section>;
  return (
    <>
      <Metrics
        practice
        rows={all}
        active={filter}
        choose={(status) => navigate({ status })}
        items={[
          ["All questions", BookOpen, ""],
          ["Pending", CircleDashed, "Pending"],
          ["Needs revision", ListRestart, "Needs revision"],
          ["Done", CheckCircle2, "Done"],
        ]}
      />
      <section>
        <div className="toolbar">
          <SearchBar
            {...navigation}
            placeholder="Search questions, topics, dates…"
          />
          <Pick
            label="Filter topic"
            icon={Tags}
            value={topic || "All topics"}
            options={["All topics", ...topics]}
            change={(value) =>
              navigate({ topic: value === "All topics" ? "" : value })
            }
          />
          <Pick
            label="Filter questions"
            icon={ListFilter}
            value={filter || "All statuses"}
            options={["All statuses", ...practiceStatuses]}
            change={(v) => navigate({ status: v === "All statuses" ? "" : v })}
          />
          <Pick
            label="Sort questions"
            icon={ArrowDownUp}
            value={sort}
            options={practiceSorts}
            change={(sort) => navigate({ sort })}
          />
        </div>
        <div className="questionHead">
          <span>Question · {results.length}</span>
          <span>Topic</span>
          <span>Practice date</span>
          <span>Status</span>
        </div>
        <Accordion
          type="multiple"
          value={open}
          onValueChange={(open) => navigate({ open })}
        >
          {results.map((q) => (
            <AccordionItem value={q.id} key={q.id}>
              <div className="question">
                <AccordionTrigger>
                  <span>{q.title}</span>
                </AccordionTrigger>
                <span className="topic">{q.topic}</span>
                <time dateTime={q.date}>{date(q.date)}</time>
                <Pick
                  status
                  label={"Status for " + q.title + " on " + date(q.date)}
                  value={q.status}
                  options={practiceStatuses}
                  disabled={busy}
                  change={(status) =>
                    save({ id: q.id, status, previous: q.status })
                  }
                />
              </div>
              <AccordionContent>
                <Lines lines={q.lines} />
                {q.id.length === 36 && (
                  <Link
                    url={
                      "https://www.notion.so/433b7e8dd527810ca35aebb86689928b#" +
                      q.id.replaceAll("-", "")
                    }
                  >
                    Open in Notion
                  </Link>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        {!results.length && (
          <div className="empty">
            No matching questions
            <Button
              variant="outline"
              onClick={() => navigate({ topic: "", status: "", query: "" })}
            >
              Clear filters
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000, gcTime: Infinity } },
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
    enabled: !!user && !save.isPending,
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
              {user && (
                <Button
                  variant="outline"
                  size="lg"
                  disabled={busy}
                  onClick={refresh}
                >
                  <RefreshCw
                    className={query.isFetching ? "animate-spin" : ""}
                  />
                  {query.isFetching ? "Refreshing…" : "Refresh"}
                </Button>
              )}
            </div>
            {error && <p role="alert">{error}</p>}
            {rows ? (
              <Panel
                navigation={navigation}
                rows={rows}
                save={(change) => save.mutate({ section: tab, change })}
                busy={busy}
                error={error}
              />
            ) : query.isPending || query.isFetching ? (
              <LoadingPanel tab={tab} />
            ) : null}
          </TabsContent>
        </main>
      </Tabs>
    </>
  );
}
function App() {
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
  if (state.configured && !state.user)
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
  return <Workspace key={state.user || ""} user={state.user} session={set} />;
}
export default function Desk() {
  return (
    <QueryClientProvider client={client}>
      <App />
      <Toaster position="bottom-right" duration={3000} />
    </QueryClientProvider>
  );
}
