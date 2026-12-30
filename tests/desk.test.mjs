import test from "node:test";
import assert from "node:assert/strict";
import { notion, parsePractice } from "../lib/server/notion.mjs";
import { filterJobs } from "../lib/views.mjs";
import { jobs } from "./fixtures/sample.js";

test("saved views and search", () => {
  const find = (v, s = "") => filterJobs(jobs, v, s);
  assert.equal(find(0, "linear")[0].Company, "Linear");
  assert.equal(find(4)[0].Company, "Visa");
  assert.equal(find(3).length, 5);
  assert.ok(find(2).every((j) => j["Follow-up"] && j.Status !== "Not Applied"));
});
test("check current status and update only Status", async (t) => {
  const page = {
    parent: { data_source_id: "42bb7e8d-d527-819e-b0be-000bec38a1e6" },
    properties: { Status: { type: "status", status: { name: "Applied" } } },
  };
  let writes = 0;
  t.mock.method(globalThis, "fetch", async (url, { method, body }) => {
    if (method === "PATCH") {
      assert.deepEqual(JSON.parse(body), {
        properties: { Status: { status: { name: "Pending" } } },
      });
      writes++;
      page.properties.Status.status.name = "Pending";
    }
    return Response.json(page);
  });
  const db = notion("mock");
  await assert.rejects(db.update("id", "Pending", "Closed"), /changed/);
  assert.equal(writes, 0);
  assert.equal((await db.update("id", "Pending", "Applied")).Status, "Pending");
  assert.equal(writes, 1);
});
test("practice progress survives refresh and reuses the same checkbox", async (t) => {
  function block(id, type, plain_text) {
    return { id, type, [type]: { rich_text: [{ plain_text }] } };
  }
  const blocks = [
    block("date", "heading_2", "2026-12-30"),
    block("one", "numbered_list_item", "Find Peak Element"),
    block("two", "paragraph", "System design · Reports"),
    block("three", "bulleted_list_item", "Describe retries."),
  ];
  t.mock.method(globalThis, "fetch", async (url, { method, body }) => {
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
      marker.to_do.checked = change.children[0].to_do.checked;
      marker.to_do.rich_text[0].href =
        change.children[0].to_do.rich_text[0].text.link.url;
      blocks.push(marker);
      return Response.json({ results: [marker] });
    }
    assert.ok(url.endsWith("/saved"));
    blocks.at(-1).to_do.checked = change.to_do.checked;
    blocks.at(-1).to_do.rich_text[0].plain_text =
      change.to_do.rich_text[0].text.content;
    return Response.json(blocks.at(-1));
  });
  const db = notion("mock");
  assert.equal((await db.practice())[0].questions.length, 2);
  let previous = "Pending";
  for (const status of [
    "Needs revision",
    "Done",
    "Pending",
    "Done",
    "Needs revision",
    "Pending",
  ]) {
    await notion("mock").mark("two", status, previous);
    assert.equal((await db.practice())[0].questions[1].status, status);
    previous = status;
  }
  assert.equal(blocks.length, 5);
  await assert.rejects(db.mark("two", "Done", "Needs revision"), /Refresh/);
  blocks.at(-1).to_do.checked = true;
  await assert.rejects(db.mark("two", "Needs revision", "Pending"), /Refresh/);
  assert.equal(parsePractice(blocks)[0].questions[1].status, "Done");
});

import { jobViews, readRoute, routeUrl } from "../lib/routes.mjs";
const parse = (path) => readRoute(new URL(path, "http://localhost"));
test("job links round-trip all views, query text, filters, page and details", () => {
  for (const [view, slug] of jobViews.entries()) {
    const state = {
      tab: "jobs",
      view,
      status: "In Progress",
      sort: "Company",
      query: "C++ & React #1 / 東京",
      page: view === 1 ? 0 : 2,
      id: "123-abcd",
      open: [],
    };
    const url = routeUrl(state);
    assert.ok(url.startsWith("/applications/" + slug + "?"));
    assert.deepEqual(parse(url), state);
  }
});
test("interview links restore multiple open questions and revision filter", () => {
  const url =
    "/interview-prep?q=arrays&status=needs-revision&sort=oldest&open=1-2&open=0-3";
  const route = parse(url);
  assert.deepEqual(route.open, ["1-2", "0-3"]);
  assert.equal(route.status, "Needs revision");
  assert.equal(route.sort, "Oldest");
  assert.equal(routeUrl(route), url);
});
test("URLs discard invalid and irrelevant options", () => {
  for (const [input, expected] of [
    ["/", "/applications/all"],
    [
      "/applications/unknown?sort=question&page=-1&status=done&job=%23",
      "/applications/all",
    ],
    ["/applications/pipeline?page=5&open=123", "/applications/pipeline"],
    [
      "/interview-prep?job=123&sort=newest&status=applied&page=4&open=abc&open=abc",
      "/interview-prep?open=abc",
    ],
  ])
    assert.equal(routeUrl(parse(input)), expected);
});

test("topic filters coexist with search and status and stay out of job links", () => {
  for (const topic of ["SQL & joins", "C++", "Web/API", "Data engineering"]) {
    const url = routeUrl({
      ...parse("/interview-prep?q=test&status=done"),
      topic,
    });
    assert.equal(parse(url).topic, topic);
    assert.equal(parse(url).query, "test");
    assert.equal(parse(url).status, "Done");
  }
  assert.equal(
    routeUrl(parse("/applications/all?topic=dsa")),
    "/applications/all",
  );
});
test("archive labels drive topics without a list of subjects", () => {
  const block = (type, plain_text) => ({
    type,
    [type]: { rich_text: [{ plain_text }] },
  });
  const [day] = parsePractice([
    block("heading_2", "2026-12-25"),
    block("numbered_list_item", "A new question"),
    block("paragraph", "SQL · Find duplicate transactions"),
    block("paragraph", "Distributed systems (20 min): Failover"),
    block("heading_3", "CSS · Layout"),
  ]);
  assert.deepEqual(
    day.questions.map((q) => q.topic),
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
  t.mock.method(globalThis, "fetch", async (url, { method, body }) => {
    if (method === "PATCH") {
      const { to_do } = JSON.parse(body);
      assert.deepEqual(Object.keys(to_do).sort(), ["checked", "color"]);
      Object.assign(block.to_do, to_do);
    }
    return Response.json(
      url.endsWith("/task") ? block : { results: [heading, block] },
    );
  });
  for (const [previous, status] of [
    ["Pending", "Needs revision"],
    ["Needs revision", "Done"],
    ["Done", "Pending"],
  ]) {
    await notion("mock").mark("task", status, previous);
    const [day] = await notion("mock").practice();
    assert.equal(day.questions[0].status, status);
    assert.equal(day.questions[0].title, "SQL · Joins");
  }
});
