import { setTimeout as wait } from "node:timers/promises";
import type {
  Job,
  JobStatus,
  PracticeDay,
  PracticeStatus,
  Question,
  StatusChange,
} from "../../types/desk.ts";
import { UserError } from "../http.ts";
import { parseJob } from "./parse-job.ts";
import { parsePractice } from "./parse-practice.ts";
import { compact, plain, readStatus } from "./text.ts";
import type { Block, ListResponse, Page, TodoBlock } from "./types.ts";

const jobSource = "42bb7e8d-d527-819e-b0be-000bec38a1e6";
const practiceArchive = "433b7e8d-d527-810c-a35a-ebb86689928b";
// Notion allows about three requests a second.
const pageDelay = 340;

export type Notion = ReturnType<typeof createNotion>;

/** Builds the checkbox content that stores a question's status. */
function statusTodo(question: Question, status: PracticeStatus) {
  const checked = status === "Done";
  const revision = status === "Needs revision";
  // Never replace a question's own text. Only Desk's linked markers have labels to change.
  if (question.marker === question.id)
    return { checked, color: revision ? "orange_background" : "default" };
  const url = `https://www.notion.so/${compact(practiceArchive)}#${compact(question.id)}`;
  const content = revision ? "Needs revision" : "Practiced";
  return {
    checked,
    rich_text: [{ type: "text", text: { content, link: { url } } }],
  };
}

export function createNotion(token: string) {
  async function request<T>(
    path: string,
    method = "GET",
    body?: unknown,
    retry = true,
  ): Promise<T> {
    const response = await fetch("https://api.notion.com/v1/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Notion-Version": "2025-09-03",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 429 && retry) {
      await wait(1000 * Number(response.headers.get("retry-after") || 2));
      return request(path, method, body, false);
    }
    if (!response.ok)
      throw new UserError(
        `Notion returned ${response.status}. Check your token, page access and integration permissions, then refresh.`,
      );
    return response.json();
  }

  async function readAll<T>(
    readPage: (cursor?: string) => Promise<ListResponse<T>>,
  ) {
    const results: T[] = [];
    let cursor: string | undefined;
    do {
      if (cursor) await wait(pageDelay);
      const page = await readPage(cursor);
      results.push(...page.results);
      cursor = page.next_cursor ?? undefined;
    } while (cursor);
    return results;
  }

  async function jobs(): Promise<Job[]> {
    const pages = await readAll((start_cursor) =>
      request<ListResponse<Page>>(`data_sources/${jobSource}/query`, "POST", {
        start_cursor,
        sorts: [{ property: "Date Found", direction: "descending" }],
      }),
    );
    return pages.map(parseJob);
  }

  async function practice(): Promise<PracticeDay[]> {
    const blocks = await readAll((cursor) =>
      request<ListResponse<Block>>(
        `blocks/${practiceArchive}/children?page_size=100` +
          (cursor ? "&start_cursor=" + encodeURIComponent(cursor) : ""),
      ),
    );
    return parsePractice(blocks);
  }

  async function updateJob({ id, status, previous }: StatusChange<JobStatus>) {
    const page = await request<Page>("pages/" + id);
    if (
      compact(page.parent.data_source_id) !== compact(jobSource) ||
      parseJob(page).Status !== previous
    )
      throw new UserError("This application changed. Refresh before saving.");
    const saved = parseJob(
      await request<Page>("pages/" + id, "PATCH", {
        properties: { Status: { status: { name: status } } },
      }),
    );
    if (saved.Status !== status)
      throw new UserError(
        "Status could not be verified. Refresh to check Notion.",
      );
    return saved;
  }

  /** Updates the question's existing checkbox if it still says `previous`. */
  async function updateMarker(
    question: Question,
    marker: string,
    { status, previous }: StatusChange<PracticeStatus>,
  ) {
    const native = marker === question.id;
    const { to_do: current } = await request<TodoBlock>("blocks/" + marker);
    const ownsMarker =
      native ||
      (!!current?.rich_text[0]?.href?.endsWith("#" + compact(question.id)) &&
        ["Practiced", "Needs revision"].includes(plain(current.rich_text)));
    if (!current || !ownsMarker || readStatus(current, native) !== previous)
      throw new UserError("Refresh the practice list first.");
    return request<TodoBlock>("blocks/" + marker, "PATCH", {
      to_do: statusTodo(question, status),
    });
  }

  /** Adds a linked checkbox after a question that does not have one yet. */
  async function addMarker(question: Question, status: PracticeStatus) {
    const { results } = await request<ListResponse<TodoBlock>>(
      `blocks/${practiceArchive}/children`,
      "PATCH",
      {
        after: question.after,
        children: [
          {
            object: "block",
            type: "to_do",
            to_do: statusTodo(question, status),
          },
        ],
      },
    );
    return results[0];
  }

  async function markQuestion(
    change: StatusChange<PracticeStatus>,
  ): Promise<Question> {
    const { id, status, previous } = change;
    const question = (await practice())
      .flatMap((day) => day.questions)
      .find((candidate) => candidate.id === id);
    if (!question || question.status !== previous)
      throw new UserError("Refresh the practice list first.");
    if (question.status === status) return question;

    const native = question.marker === question.id;
    const saved = question.marker
      ? await updateMarker(question, question.marker, change)
      : await addMarker(question, status);
    if (!saved?.to_do || readStatus(saved.to_do, native) !== status)
      throw new UserError(
        "Progress could not be verified. Refresh to check Notion.",
      );
    return { ...question, marker: saved.id, status };
  }

  return { jobs, practice, updateJob, markQuestion };
}
