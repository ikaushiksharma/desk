import { slug } from "../../../lib/routes.ts";
import type { PracticeLine } from "../../../types/desk.ts";
import type { StarterKind, StarterQuestion } from "./types.ts";

/** Questions of these kinds download a file. Others show their text. */
export function starterKind(topic: string): StarterKind | null {
  const name = slug(topic).replaceAll(".", "");
  if (/^(js|jsts|ts|javascript|typescript)(-|$)/.test(name)) return "jsts";
  if (/^react(js)?(-|$)/.test(name)) return "react";
  if (/^nest(js)?(-|$)/.test(name)) return "nest";
  if (/^(\w+-)?(sql|mysql|postgresql)(-|$)/.test(name)) return "sql";
  if (/^machine-?coding(-|$)/.test(name)) return "machine-coding";
  if (/^((java-)?spring-?boot(-|$)|spring$)/.test(name)) return "spring-boot";
  return null;
}

/** Turns "markValid", "LRUCache" or "Mark valid!" into a file name part. */
export const kebab = (value: string) =>
  value
    .replace(/([a-z\d])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z\d]+/g, "-")
    .replace(/^-+|-+$/g, "");

const declaration =
  /^[ \t]*(export\s+)?(?:default\s+)?(?:declare\s+|abstract\s+)?(?:(?:async\s+)?function\s*\*?\s*|class\s+|(?:const|let|var)\s+(?=[\w$]+[^=\n]*=\s*(?:async\s*)?(?:function\b|<|\(|[\w$]+\s*=>)))([\w$]+)/gm;

const isScript = ({ language }: PracticeLine) =>
  /^(javascript|typescript|jsx|tsx)$/i.test(language ?? "");

/** Whether a code block holds JavaScript or TypeScript to start from. */
export const isStarterCode = (line: PracticeLine) =>
  !!line.code &&
  (isScript(line) || line.text.search(new RegExp(declaration, "m")) >= 0);

/** Functions named in prose, as `markValid` or markValid(input). */
function mentionedNames(lines: PracticeLine[]) {
  return lines
    .filter((line) => !line.code)
    .flatMap((line) => [
      ...(line.markdown ?? line.text).matchAll(
        /`([A-Za-z_$][\w$]*)(?:\([^`]*\))?`|\b([A-Za-z_$][\w$]*)\((?!s\))/g,
      ),
    ])
    .map((match) => match[1] ?? match[2] ?? "");
}

/**
 * Finds the function to implement. Starter code can also define helpers, so
 * prefer an exported function, then one the prompt mentions, then the first.
 */
export function functionName({ lines }: StarterQuestion) {
  const declared = lines
    .filter(isStarterCode)
    .flatMap((line) => [...line.text.matchAll(declaration)])
    .map((match) => ({ exported: !!match[1], name: match[2] ?? "" }));
  const mentioned = mentionedNames(lines);
  return (
    declared.find(({ exported }) => exported)?.name ??
    declared.find(({ name }) => mentioned.includes(name))?.name ??
    declared[0]?.name ??
    // Without code, a single word such as `string` is not reliably a function.
    mentioned.find((name) => /[a-z][A-Z]/.test(name)) ??
    lines
      .map((line) => line.text.match(/\b(?:implement|write)\s+([\w$]+)\(/i))
      .find((match) => !!match)?.[1] ??
    null
  );
}

/** A short name from the title, without its topic or "Implement a". */
export function titleName({ title, topic }: StarterQuestion) {
  const prompt = title
    .replace(topic, "")
    .replace(/^\s*(?:\(\d+ min\))?\s*[·:–-]?\s*/, "")
    .replace(
      /^(?:implement|write|build|create|design)\s+(?:(?:an?|the)\s+)?/i,
      "",
    );
  const words = kebab(prompt.split(/[.\n(]/)[0] ?? "").split("-");
  return words.slice(0, 6).join("-") || "question";
}
