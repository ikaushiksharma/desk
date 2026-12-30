import { useMemo } from "react";
import {
  BookOpen,
  ArrowDownUp,
  ListRestart,
  CheckCircle2,
  ListFilter,
  Tags,
  CircleDashed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { practiceStatuses } from "@/views.mjs";
import { slug, practiceSorts } from "@/routes.mjs";
import {
  Link,
  Pick,
  Metrics,
  SearchBar,
  date,
} from "@/components/desk-controls";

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
  const all = useMemo(
    () =>
      rows.flatMap((day) =>
        day.questions.map((q) => ({
          ...q,
          topic: q.topic || "Uncategorized",
          date: day.date,
          searchText: [
            q.title,
            q.topic || "Uncategorized",
            day.date,
            date(day.date),
            ...q.lines.map((l) => l.text),
          ]
            .join(" ")
            .toLowerCase(),
        })),
      ),
    [rows],
  );
  const topics = useMemo(
    () =>
      [...new Set(all.map((q) => q.topic))].sort((a, b) => a.localeCompare(b)),
    [all],
  );
  const topic = topics.includes(requestedTopic)
    ? requestedTopic
    : topics.find((t) => slug(t) === requestedTopic) || "";
  const term = query.trim().toLowerCase();
  const results = useMemo(
    () =>
      all
        .filter(
          (q) =>
            (!topic || q.topic === topic) &&
            (!filter || q.status === filter) &&
            q.searchText.includes(term),
        )
        .sort((a, b) =>
          sort === "Question"
            ? a.title.localeCompare(b.title)
            : a.date.localeCompare(b.date) * (sort === "Newest" ? -1 : 1),
        ),
    [all, topic, filter, term, sort],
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

export default function Panel({ fallback, ...props }) {
  return props.rows ? <Practice {...props} /> : fallback;
}
