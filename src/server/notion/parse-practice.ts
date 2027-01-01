import type { PracticeDay, PracticeLine, Question } from "../../types/desk.ts";
import { compact, plain, readStatus } from "./text.ts";
import type { Block, BlockContent } from "./types.ts";

// Notion uses "Topic · Prompt" and "Topic (25 min): Prompt" for standalone prompts.
function promptTopic(text: string) {
  if (/^\w{3,9} \d{1,2} ·|^today[’']s /i.test(text)) return "";
  const match = text.match(/^([^·\n:]{1,60}?)\s*(?:·\s+|\(\d+ min\):\s*)/i);
  return match?.[1]?.trim() ?? "";
}

/** Names a numbered question's topic from the nearest introduction above it. */
function sectionTopic(intro: PracticeLine[]) {
  for (const { text } of intro.toReversed()) {
    const label = (text.split("\n")[0] ?? "")
      .replace(/^(?:\w+ \d{1,2} · |today[’']s )/i, "")
      .replace(/\s*(?:·|\()\s*~?\d+(?:[–-]\d+)? min\)?$/i, "")
      .trim();
    const acronym = label.match(/^(?:[A-Z][a-z]+ )?([A-Z]{2,})(?: in \w+)?$/);
    if (acronym?.[1]) return acronym[1];
    const section = label.match(/^(.{1,40}?) (?:practice|warm-up)$/i);
    if (section?.[1]) return section[1];
    if (label.length < 60 && /\(\d+ min\)$/.test(text)) return label;
    if (/^Topic:\s*./i.test(label)) return label.slice(6).trim();
  }
  return "Uncategorized";
}

/** Desk adds these checkboxes after a question and links them back to it. */
function isMarkerFor(question: Question, block: Block, content: BlockContent) {
  return (
    block.type === "to_do" &&
    ["Practiced", "Needs revision"].includes(plain(content.rich_text).trim()) &&
    !!content.rich_text[0]?.href?.endsWith("#" + compact(question.id))
  );
}

function startsQuestion(block: Block, line: PracticeLine, topic: string) {
  return (
    !!topic ||
    ["numbered_list_item", "to_do", "heading_3"].includes(block.type) ||
    (block.type === "bulleted_list_item" &&
      line.links.some((link) => link.includes("leetcode.com/problems")))
  );
}

/** Keeps inline code, named links and bullets for downloaded prompts. */
function toMarkdown(block: Block, content: BlockContent) {
  const text = content.rich_text
    .map(({ plain_text, href, annotations }) => {
      const part = annotations?.code ? "`" + plain_text + "`" : plain_text;
      return href && !plain_text.includes(href) ? `[${part}](${href})` : part;
    })
    .join("")
    .trim();
  return block.type === "bulleted_list_item" ? "- " + text : text;
}

function readLine(block: Block, content: BlockContent): PracticeLine {
  const links = content.rich_text.map((part) => part.href);
  const line: PracticeLine = {
    text: plain(content.rich_text).trim(),
    links: [...new Set(links.filter((link) => !!link))] as string[],
  };
  if (block.type === "code") {
    // Keep the first line's indentation.
    const code = plain(content.rich_text).replace(/^(?:[ \t]*\n)+/, "");
    return {
      ...line,
      text: code.trimEnd(),
      code: true,
      language: content.language,
    };
  }
  const markdown = toMarkdown(block, content);
  return markdown === line.text ? line : { ...line, markdown };
}

function readTitle(content: BlockContent, text: string) {
  const [first] = content.rich_text;
  const title = first?.annotations?.bold
    ? first.plain_text
    : (text.split("\n")[0] ?? "");
  return title.slice(0, 115);
}

/** Groups the archive's flat block list into dated sets of questions. */
export function parsePractice(blocks: Block[]) {
  const days: PracticeDay[] = [];
  let day: PracticeDay | undefined;
  let question: Question | undefined;

  for (const block of blocks) {
    const content = block[block.type] as BlockContent | undefined;
    const text = plain(content?.rich_text).trim();
    if (!content || !text) continue;

    if (block.type === "heading_2" && /^\d{4}-\d\d-\d\d/.test(text)) {
      day = { date: text.slice(0, 10), intro: [], questions: [] };
      days.push(day);
      question = undefined;
      continue;
    }
    if (!day) continue;

    if (question && isMarkerFor(question, block, content)) {
      question.marker = block.id;
      question.status = readStatus(content);
      continue;
    }

    const line = readLine(block, content);
    const topic = ["paragraph", "heading_3", "to_do"].includes(block.type)
      ? promptTopic(text)
      : "";
    if (startsQuestion(block, line, topic)) {
      const native = block.type === "to_do";
      question = {
        id: block.id,
        topic: topic || sectionTopic(day.intro),
        title: readTitle(content, text),
        lines: [],
        status: native ? readStatus(content, true) : "Pending",
        marker: native ? block.id : null,
      };
      day.questions.push(question);
    }
    if (question) question.after = block.id;
    (question ? question.lines : day.intro).push(line);
  }
  return days;
}
