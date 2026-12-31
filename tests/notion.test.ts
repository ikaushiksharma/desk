import test from "node:test";
import assert from "node:assert/strict";
import { createNotion } from "../src/server/notion/client.ts";
import { parsePractice } from "../src/server/notion/parse-practice.ts";
import type { Block, BlockContent } from "../src/server/notion/types.ts";
import type { PracticeStatus } from "../src/types/desk.ts";

interface MockRequest {
  method: string;
  body: string;
}
const block = (id: string, type: string, plain_text: string): Block => ({
  id,
  type,
  [type]: { rich_text: [{ plain_text }] },
});
const todo = (block?: Block) => block?.to_do as BlockContent;

test("check current status and update only Status", async (t) => {
  const page = {
    parent: { data_source_id: "42bb7e8d-d527-819e-b0be-000bec38a1e6" },
    properties: { Status: { type: "status", status: { name: "Applied" } } },
  };
  let writes = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, { method, body }: MockRequest) => {
      if (method === "PATCH") {
        assert.deepEqual(JSON.parse(body), {
          properties: { Status: { status: { name: "Pending" } } },
        });
        writes++;
        page.properties.Status.status.name = "Pending";
      }
      return Response.json(page);
    },
  );
  const db = createNotion("mock");
  await assert.rejects(
    db.updateJob({
      id: "id",
      status: "Pending",
      previous: "Closed",
    }),
    /changed/,
  );
  assert.equal(writes, 0);
  assert.equal(
    (await db.updateJob({ id: "id", status: "Pending", previous: "Applied" }))
      .Status,
    "Pending",
  );
  assert.equal(writes, 1);
});
test("practice progress survives refresh and reuses the same checkbox", async (t) => {
  const blocks = [
    block("date", "heading_2", "2026-12-30"),
    block("one", "numbered_list_item", "Find Peak Element"),
    block("two", "paragraph", "System design · Reports"),
    block("three", "bulleted_list_item", "Describe retries."),
  ];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, { method, body }: MockRequest) => {
      if (method === "GET")
        return Response.json(
          url.endsWith("/saved") ? blocks.at(-1) : { results: blocks },
        );
      const change = JSON.parse(body);
      if (change.children) {
        assert.equal(change.after, "three");
        const marker = block(
          "saved",
          "to_do",
          change.children[0].to_do.rich_text[0].text.content,
        );
        todo(marker).checked = change.children[0].to_do.checked;
        todo(marker).rich_text[0]!.href =
          change.children[0].to_do.rich_text[0].text.link.url;
        blocks.push(marker);
        return Response.json({ results: [marker] });
      }
      assert.ok(url.endsWith("/saved"));
      todo(blocks.at(-1)).checked = change.to_do.checked;
      todo(blocks.at(-1)).rich_text[0]!.plain_text =
        change.to_do.rich_text[0].text.content;
      return Response.json(blocks.at(-1));
    },
  );
  const db = createNotion("mock");
  assert.equal((await db.practice())[0]?.questions.length, 2);
  let previous: PracticeStatus = "Pending";
  for (const status of [
    "Needs revision",
    "Done",
    "Pending",
    "Done",
    "Needs revision",
    "Pending",
  ] as const) {
    await createNotion("mock").markQuestion({ id: "two", status, previous });
    assert.equal((await db.practice())[0]?.questions[1]?.status, status);
    previous = status;
  }
  assert.equal(blocks.length, 5);
  await assert.rejects(
    db.markQuestion({ id: "two", status: "Done", previous: "Needs revision" }),
    /Refresh/,
  );
  todo(blocks.at(-1)).checked = true;
  await assert.rejects(
    db.markQuestion({
      id: "two",
      status: "Needs revision",
      previous: "Pending",
    }),
    /Refresh/,
  );
  assert.equal(parsePractice(blocks)[0]?.questions[1]?.status, "Done");
});

test("archive labels drive topics without a list of subjects", () => {
  const [day] = parsePractice([
    block("id", "heading_2", "2026-12-25"),
    block("id", "numbered_list_item", "A new question"),
    block("id", "paragraph", "SQL · Find duplicate transactions"),
    block("id", "paragraph", "Distributed systems (20 min): Failover"),
    block("id", "heading_3", "CSS · Layout"),
  ]);
  assert.deepEqual(
    day?.questions.map((q) => q.topic),
    ["Uncategorized", "SQL", "Distributed systems", "CSS"],
  );
});

test("native practice checkboxes keep the question text on revision and completion", async (t) => {
  const block = {
    id: "task",
    type: "to_do",
    to_do: {
      rich_text: [{ plain_text: "SQL · Joins" }],
      checked: false,
      color: "default",
    },
  };
  const heading = {
    type: "heading_2",
    heading_2: { rich_text: [{ plain_text: "2026-12-30" }] },
  };
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, { method, body }: MockRequest) => {
      if (method === "PATCH") {
        const { to_do } = JSON.parse(body);
        assert.deepEqual(Object.keys(to_do).sort(), ["checked", "color"]);
        Object.assign(block.to_do, to_do);
      }
      return Response.json(
        url.endsWith("/task") ? block : { results: [heading, block] },
      );
    },
  );
  for (const [previous, status] of [
    ["Pending", "Needs revision"],
    ["Needs revision", "Done"],
    ["Done", "Pending"],
  ] as const) {
    await createNotion("mock").markQuestion({ id: "task", status, previous });
    const [day] = await createNotion("mock").practice();
    assert.equal(day?.questions[0]?.status, status);
    assert.equal(day?.questions[0]?.title, "SQL · Joins");
  }
});
