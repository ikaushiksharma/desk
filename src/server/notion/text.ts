import type { BlockContent, RichText } from "./types.ts";
import type { PracticeStatus } from "../../types/desk.ts";

/** Notion accepts IDs with or without dashes. Compare them without. */
export const compact = (id?: string) => id?.replaceAll("-", "");

export const plain = (parts: RichText[] = []) =>
  parts.map((part) => part.plain_text).join("");

/**
 * Reads a status from a checkbox. A native checkbox is the question itself, so
 * its color marks revision. Desk's own markers use their label instead.
 */
export function readStatus(todo: BlockContent, native = false): PracticeStatus {
  if (todo.checked) return "Done";
  const revision = native
    ? todo.color === "orange_background"
    : plain(todo.rich_text) === "Needs revision";
  return revision ? "Needs revision" : "Pending";
}
