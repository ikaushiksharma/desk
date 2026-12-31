import test from "node:test";
import assert from "node:assert/strict";
import { filterJobs } from "../src/features/applications/filter-jobs.ts";
import {
  filterQuestions,
  findTopic,
  listQuestions,
  listTopics,
} from "../src/features/practice/list-questions.ts";
import { formatAge, isPast } from "../src/lib/dates.ts";
import type { JobView } from "../src/types/desk.ts";
import { jobs, practice } from "./fixtures/sample.ts";

test("saved views and search", () => {
  const find = (view: JobView, query = "") =>
    filterJobs(jobs, { view, query, status: "", sort: "" });
  assert.equal(find("all", "linear")[0]?.Company, "Linear");
  assert.equal(find("visa")[0]?.Company, "Visa");
  assert.equal(find("ready-to-apply").length, 5);
  assert.ok(
    find("follow-ups").every(
      (job) => job["Follow-up"] && job.Status !== "Not Applied",
    ),
  );
});
test("practice search, topic and status filters", () => {
  const all = listQuestions(practice);
  const find = (filters = {}) =>
    filterQuestions(all, {
      topic: "",
      query: "",
      status: "",
      sort: "Newest",
      ...filters,
    }).map((question) => question.id);
  assert.deepEqual(listTopics(all), ["DSA", "React", "System design"]);
  assert.equal(findTopic(listTopics(all), "system-design"), "System design");
  assert.deepEqual(find({ query: "worker crash" }), ["0-2"]);
  assert.deepEqual(find({ query: "dec 29" }), ["1-0", "1-1"]);
  assert.deepEqual(find({ topic: "DSA", status: "Done" }), ["0-0", "1-0"]);
  assert.equal(find({ sort: "Oldest" })[0], "1-0");
});
test("sync age and overdue dates", () => {
  const now = new Date(2027, 0, 1, 0, 30);
  assert.equal(isPast("2026-12-31", now), true);
  assert.equal(isPast("2027-01-01", now), false);
  assert.equal(formatAge(0, 59_000), "just now");
  assert.equal(formatAge(0, 5 * 60_000), "5 min ago");
  assert.equal(formatAge(0, 3 * 3_600_000), "3 hr ago");
});
