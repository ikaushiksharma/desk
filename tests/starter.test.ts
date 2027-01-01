import test from "node:test";
import assert from "node:assert/strict";
import { stripTypeScriptTypes } from "node:module";
import { buildStarter } from "../src/features/practice/starter/build-starter.ts";
import { kebab, starterKind } from "../src/features/practice/starter/names.ts";
import { parsePractice } from "../src/server/notion/parse-practice.ts";
import type { Block, RichText } from "../src/server/notion/types.ts";
import type { PracticeLine } from "../src/types/desk.ts";

const date = "2027-01-01";
const text = (text: string): PracticeLine => ({ text, links: [] });
const code = (text: string, language?: string): PracticeLine => ({
  text,
  links: [],
  code: true,
  language,
});
const build = (topic: string, title: string, ...lines: PracticeLine[]) => {
  const file = buildStarter({ topic, title, date, lines });
  assert.ok(file, topic);
  return file;
};

test("topics choose the download", () => {
  for (const [topic, kind] of [
    ["JavaScript/TypeScript", "jsts"],
    ["JS/TS coding", "jsts"],
    ["TypeScript", "jsts"],
    ["React", "react"],
    ["Nest.js", "nest"],
    ["NestJS", "nest"],
    ["SQL", "sql"],
    ["PostgreSQL", "sql"],
    ["Machine coding", "machine-coding"],
    ["Machine-coding round", "machine-coding"],
    ["Spring Boot", "spring-boot"],
    ["SpringBoot", "spring-boot"],
    ["Spring", "spring-boot"],
    ["DSA", null],
    ["System design", null],
    ["JSON", null],
    ["NoSQL", null],
    ["Reactive systems", null],
  ] as const)
    assert.equal(starterKind(topic), kind, topic);
});

test("JS and TS files are named after the function to implement", () => {
  const name = (...lines: PracticeLine[]) =>
    build(
      "JavaScript/TypeScript",
      "JavaScript/TypeScript · Mark items",
      ...lines,
    ).name;
  const expected = "jsts-2027-01-01-mark-valid.ts";
  for (const starter of [
    "function markValid(input: string) {}",
    "export async function markValid<T>(items: T[]) {}",
    "const markValid = (input: string): boolean => false;",
    "const helper = () => 1;\nexport const markValid = async (x) => x;",
    "class MarkValid {}",
  ])
    assert.equal(name(code(starter, "typescript")), expected, starter);
  assert.equal(
    name(
      text("Complete markValid(items)."),
      code("function check() {}\nfunction markValid() {}", "javascript"),
    ),
    expected,
  );
  assert.equal(name(code("function markValid() {}", "plain text")), expected);
  assert.equal(name(text("Implement markValid(input).")), expected);
  assert.equal(
    name({ ...text("Finish markValid."), markdown: "Finish `markValid`." }),
    expected,
  );
  assert.equal(
    name(text("Group the item(s) by key.")),
    "jsts-2027-01-01-mark-items.ts",
  );
  assert.equal(
    build("TypeScript", "TypeScript (25 min): Implement a debounce").name,
    "jsts-2027-01-01-debounce.ts",
  );
  assert.equal(kebab("LRUCache"), "lru-cache");
  assert.equal(kebab("parseJSON2"), "parse-json2");
});

test("JS and TS files are valid code with the prompt as a comment", () => {
  for (const lines of [
    [
      text("Strip /* and */ comments."),
      code("export function strip() {}", "typescript"),
    ],
    [text("Implement markValid(input).")],
    [text("Explain closures.")],
  ]) {
    const file = build("JavaScript", "JavaScript · Task", ...lines);
    assert.doesNotThrow(() => stripTypeScriptTypes(file.text), file.text);
    assert.match(file.text, /^\/\*\*\n \* 2027-01-01/);
  }
});

test("SQL files comment everything except the statements", () => {
  const schema = "CREATE TABLE t (id INT);\nINSERT INTO t VALUES (1);";
  const runnable = (file: { text: string }) =>
    file.text
      .split("\n")
      .filter((line) => line && !line.startsWith("--"))
      .join("\n");
  for (const output of [
    [text("Expected output:"), code("id | n\n1 | 2", "plain text")],
    [text("Expected output:\nid | n\n1 | 2")],
  ]) {
    const file = build(
      "SQL",
      "SQL · Find duplicates",
      text("Find them."),
      code(schema, "sql"),
      ...output,
    );
    assert.equal(file.name, "sql-2027-01-01-find-duplicates.sql");
    assert.equal(runnable(file), schema);
    assert.match(file.text, /-- Expected output:[\s\S]*-- id \| n\n-- 1 \| 2/);
  }
  const combined = build(
    "SQL",
    "SQL · Find duplicates",
    code(schema + "\n\nExpected output:\n1 | 2", "sql"),
  );
  assert.equal(runnable(combined), schema);
  assert.match(combined.text, /-- 1 \| 2/);
  assert.match(
    build("SQL", "SQL · Joins", code(schema, "sql")).text,
    /Expected output: not included/,
  );
});

test("React and NestJS prompts keep their Markdown in a named folder", () => {
  const part = (plain_text: string, more: Partial<RichText> = {}) => ({
    plain_text,
    ...more,
  });
  const block = (type: string, rich_text: RichText[], more = {}): Block => ({
    id: type,
    type,
    [type]: { rich_text, ...more },
  });
  const [day] = parsePractice([
    block("heading_2", [part(date)]),
    block("paragraph", [part("React · Dependent dropdowns")]),
    block("bulleted_list_item", [
      part("Type it as "),
      part("useState<string>", { annotations: { code: true } }),
      part(". See "),
      part("the docs", { href: "https://react.dev/" }),
    ]),
    block("code", [part("  <Select />\n")], { language: "typescript" }),
  ]);
  const question = day!.questions[0]!;
  const react = buildStarter({ ...question, date })!;
  assert.equal(react.folder, "react-2027-01-01-dependent-dropdowns");
  assert.equal(react.name, "react-dependent-dropdowns.md");
  assert.equal(
    react.text,
    "React · Dependent dropdowns\n\n" +
      "- Type it as `useState<string>`. See [the docs](https://react.dev/)\n\n" +
      "```typescript\n  <Select />\n```\n",
  );
  const nest = build("Nest.js", "Nest.js · Build a rate limit guard");
  assert.equal(nest.name, "nest-rate-limit-guard.md");
  assert.equal(nest.folder, "nest-2027-01-01-rate-limit-guard");
  for (const [topic, folder] of [
    ["Machine coding", "machine-coding-2027-01-01-parking-lot"],
    ["Spring Boot", "spring-boot-2027-01-01-parking-lot"],
  ] as const) {
    const title = topic + " (45 min): Build a parking lot";
    const file = build(topic, title, text("The prompt."));
    assert.equal(file.folder, folder);
    assert.equal(file.text, "The prompt.\n");
  }
  // Notion calls pasted Markdown "plain text". It must not be fenced again.
  const prompt = "# Dropdowns\n\n- Load cities\n\n```tsx\n<Select />\n```";
  assert.equal(
    build("React", "React · Dropdowns", code(prompt, "plain text")).text,
    prompt + "\n",
  );
});
