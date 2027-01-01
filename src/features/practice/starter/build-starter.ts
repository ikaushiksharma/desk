import type { PracticeLine } from "../../../types/desk.ts";
import {
  functionName,
  isStarterCode,
  kebab,
  starterKind,
  titleName,
} from "./names.ts";
import type { StarterFile, StarterQuestion } from "./types.ts";

const expectedOutput = /^\W*(?:expected|sample|example) (?:output|result)/i;
const sqlStatement =
  /^\s*(?:create|insert|select|with|update|delete|alter|drop|begin)\b/im;

const comment = (text: string) =>
  text
    .split("\n")
    .map((line) => (/^\s*--/.test(line) ? line : ("-- " + line).trimEnd()))
    .join("\n");

/** A TypeScript file with the prompt as a comment above the starter code. */
function buildScript(question: StarterQuestion, name: string | null) {
  const starter = question.lines.filter(isStarterCode);
  const prompt = question.lines
    .filter((line) => !isStarterCode(line))
    .map((line) => line.text)
    .join("\n\n")
    .replaceAll("*/", "*\\/")
    .split("\n")
    .map((line) => (" * " + line).trimEnd());
  const code = starter.length
    ? starter.map((line) => line.text).join("\n\n")
    : name
      ? `export function ${name}() {\n  // Write your solution here.\n}`
      : "// Write your solution here.";
  return ["/**", ` * ${question.date}`, " *", ...prompt, " */", "", code].join(
    "\n",
  );
}

/** Comments a result written under its label inside a SQL block. */
function commentResult(code: string) {
  const lines = code.split("\n");
  const label = lines.findIndex((line) => expectedOutput.test(line));
  if (label < 0) return code;
  const result = comment(lines.slice(label).join("\n"));
  return [...lines.slice(0, label), result].join("\n");
}

/** SQL to run, with the prompt and the expected output as comments. */
function buildSql({ date, lines }: StarterQuestion) {
  let hasOutput = false;
  const parts = lines.map((line) => {
    hasOutput ||= line.text
      .split("\n")
      .some((text) => expectedOutput.test(text));
    const runs = line.code && sqlStatement.test(line.text);
    return runs ? commentResult(line.text) : comment(line.text);
  });
  if (!hasOutput)
    parts.push("-- Expected output: not included in this question.");
  return [`-- ${date}`, ...parts].join("\n\n");
}

/** Notion labels prompts pasted as Markdown "plain text", so keep them as is. */
function toMarkdown({ code, language, text, markdown }: PracticeLine) {
  if (!code) return markdown ?? text;
  if (!language || /^(plain text|markdown)$/i.test(language)) return text;
  return "```" + language + "\n" + text + "\n```";
}

/** Builds the question's download, or returns null if its text is shown. */
export function buildStarter(question: StarterQuestion): StarterFile | null {
  const kind = starterKind(question.topic);
  if (!kind) return null;
  const { date } = question;
  const title = titleName(question);
  if (kind === "jsts") {
    const name = functionName(question);
    return {
      kind,
      name: `jsts-${date}-${(name && kebab(name)) || title}.ts`,
      text: buildScript(question, name) + "\n",
    };
  }
  if (kind === "sql")
    return {
      kind,
      name: `sql-${date}-${title}.sql`,
      text: buildSql(question) + "\n",
    };
  return {
    kind,
    name: `${kind}-${title}.md`,
    text: question.lines.map(toMarkdown).join("\n\n") + "\n",
    folder: `${kind}-${date}-${title}`,
  };
}
