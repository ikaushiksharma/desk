import { setTimeout as wait } from "node:timers/promises";
const source = "42bb7e8d-d527-819e-b0be-000bec38a1e6";
const archive = "433b7e8d-d527-810c-a35a-ebb86689928b";
const compact = (id) => id?.replaceAll("-", "");
const plain = (parts) => parts.map((s) => s.plain_text).join("");
export function job(page) {
  const values = { id: page.id, url: page.url };
  for (const [name, prop] of Object.entries(page.properties)) {
    const v = prop[prop.type];
    values[name] = Array.isArray(v)
      ? plain(v)
      : (v?.name ?? v?.start ?? (typeof v === "string" ? v : ""));
  }
  return values;
}
function progress(value, native = false) {
  if (value.checked) return "Done";
  const revision = native
    ? value.color === "orange_background"
    : plain(value.rich_text) === "Needs revision";
  return revision ? "Needs revision" : "Pending";
}
// Notion uses "Topic · Prompt" and "Topic (25 min): Prompt" for standalone prompts.
function promptTopic(text) {
  if (/^\w{3,9} \d{1,2} ·|^today[’']s /i.test(text)) return "";
  return (
    text.match(/^([^·\n:]{1,60}?)\s*(?:·\s+|\(\d+ min\):\s*)/i)?.[1].trim() ||
    ""
  );
}
function sectionTopic(intro) {
  for (const { text } of intro.slice().reverse()) {
    const label = text
      .split("\n")[0]
      .replace(/^(?:\w+ \d{1,2} · |today[’']s )/i, "")
      .replace(/\s*(?:·|\()\s*~?\d+(?:[–-]\d+)? min\)?$/i, "")
      .trim();
    const acronym = label.match(/^(?:[A-Z][a-z]+ )?([A-Z]{2,})(?: in \w+)?$/);
    if (acronym) return acronym[1];
    const section = label.match(/^(.{1,40}?) (?:practice|warm-up)$/i);
    if (section) return section[1];
    if (label.length < 60 && /\(\d+ min\)$/.test(text)) return label;
    if (/^Topic:\s*./i.test(label)) return label.slice(6).trim();
  }
  return "Uncategorized";
}
export function parsePractice(blocks) {
  const days = [];
  let day, q;
  for (const b of blocks) {
    const value = b[b.type],
      parts = value?.rich_text || [],
      t = plain(parts).trim();
    if (!t) continue;
    if (b.type === "heading_2" && /^\d{4}-\d\d-\d\d/.test(t)) {
      day = { date: t.slice(0, 10), intro: [], questions: [] };
      days.push(day);
      q = null;
      continue;
    }
    if (!day) continue;
    if (
      b.type === "to_do" &&
      ["Practiced", "Needs revision"].includes(t) &&
      q &&
      parts[0]?.href?.endsWith("#" + compact(q.id))
    ) {
      q.marker = b.id;
      q.status = progress(value);
      continue;
    }
    const line = {
      text: t,
      links: [...new Set(parts.map((s) => s.href).filter(Boolean))],
      code: b.type === "code",
    };
    const topic = ["paragraph", "heading_3", "to_do"].includes(b.type)
      ? promptTopic(t)
      : "";
    if (
      b.type === "numbered_list_item" ||
      topic ||
      b.type === "to_do" ||
      b.type === "heading_3" ||
      (line.links.some((l) => l.includes("leetcode.com/problems")) &&
        b.type === "bulleted_list_item")
    ) {
      q = {
        id: b.id,
        topic: topic || sectionTopic(day.intro),
        title: (parts[0].annotations?.bold
          ? parts[0].plain_text
          : t.split("\n")[0]
        ).slice(0, 115),
        lines: [],
        status: b.type === "to_do" ? progress(value, true) : "Pending",
        marker: b.type === "to_do" ? b.id : null,
      };
      day.questions.push(q);
    }
    if (q) q.after = b.id;
    (q ? q.lines : day.intro).push(line);
  }
  return days;
}
export function notion(token) {
  async function api(path, method = "GET", body, retry = true) {
    const r = await fetch("https://api.notion.com/v1/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Notion-Version": "2025-09-03",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    if (r.status === 429 && retry) {
      await wait(1000 * Number(r.headers.get("retry-after") || 2));
      return api(path, method, body, false);
    }
    if (!r.ok)
      throw Error(
        "Notion returned " +
          r.status +
          ". Check your token, page access and integration permissions, then refresh.",
      );
    return r.json();
  }
  async function list(jobs) {
    let cursor,
      rows = [];
    do {
      const page = jobs
        ? await api("data_sources/" + source + "/query", "POST", {
            start_cursor: cursor,
            sorts: [{ property: "Date Found", direction: "descending" }],
          })
        : await api(
            "blocks/" +
              archive +
              "/children?page_size=100" +
              (cursor ? "&start_cursor=" + encodeURIComponent(cursor) : ""),
          );
      rows.push(...page.results);
      cursor = page.next_cursor;
      if (cursor) await wait(340);
    } while (cursor);
    return jobs ? rows.map(job) : parsePractice(rows);
  }
  let questions = new Map();
  return {
    async check() {
      await api("data_sources/" + source);
      await api("blocks/" + archive + "/children?page_size=1");
    },
    jobs: () => list(true),
    async practice() {
      const days = await list(false);
      questions = new Map(
        days.flatMap((d) => d.questions.map((q) => [q.id, q])),
      );
      return days;
    },
    async update(id, status, previous) {
      const page = await api("pages/" + id);
      if (
        compact(page.parent.data_source_id) !== compact(source) ||
        page.properties.Status?.status?.name !== previous
      )
        throw Error("This application changed. Refresh before saving.");
      const saved = job(
        await api("pages/" + id, "PATCH", {
          properties: { Status: { status: { name: status } } },
        }),
      );
      if (saved.Status !== status)
        throw Error("Status could not be verified. Refresh to check Notion.");
      return saved;
    },
    async mark(id, status, previous) {
      const q = questions.get(id);
      if (!q || q.status !== previous)
        throw Error("Refresh the practice list first.");
      if (q.status === status) return q;
      const native = q.marker === q.id;
      const revision = status === "Needs revision";
      const checked = status === "Done";
      // Never replace a question's rich text. Only Desk's linked markers own their labels.
      const to_do = native
        ? { checked, color: revision ? "orange_background" : "default" }
        : {
            checked,
            rich_text: [
              {
                type: "text",
                text: {
                  content: revision ? "Needs revision" : "Practiced",
                  link: {
                    url:
                      "https://www.notion.so/" +
                      compact(archive) +
                      "#" +
                      compact(id),
                  },
                },
              },
            ],
          };
      let saved;
      if (q.marker) {
        const current = await api("blocks/" + q.marker);
        if (
          !current.to_do ||
          progress(current.to_do, native) !== previous ||
          (!native &&
            (!current.to_do.rich_text[0]?.href?.endsWith("#" + compact(id)) ||
              !["Practiced", "Needs revision"].includes(
                plain(current.to_do.rich_text),
              )))
        )
          throw Error("Refresh the practice list first.");
        saved = await api("blocks/" + q.marker, "PATCH", { to_do });
      } else {
        const result = await api("blocks/" + archive + "/children", "PATCH", {
          after: q.after,
          children: [{ object: "block", type: "to_do", to_do }],
        });
        saved = result.results[0];
      }
      if (!saved?.to_do || progress(saved.to_do, native) !== status)
        throw Error("Progress could not be verified. Refresh to check Notion.");
      q.marker = saved.id;
      q.status = status;
      return q;
    },
  };
}
