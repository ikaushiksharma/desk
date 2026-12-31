import test from "node:test";
import assert from "node:assert/strict";
import { jobViews } from "../src/lib/constants.ts";
import { readRoute, routeUrl } from "../src/lib/routes.ts";
import type { Route } from "../src/types/desk.ts";

const parse = (path: string) => readRoute(new URL(path, "http://localhost"));
test("job links round-trip all views, query text, filters, page and details", () => {
  for (const view of jobViews) {
    const state: Route = {
      tab: "jobs",
      view,
      status: "In Progress",
      sort: "Company",
      query: "C++ & React #1 / 東京",
      page: view === "pipeline" ? 0 : 2,
      id: "123-abcd",
      open: [],
    };
    const url = routeUrl(state);
    assert.ok(url.startsWith("/applications/" + view + "?"));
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
  ] as const)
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
