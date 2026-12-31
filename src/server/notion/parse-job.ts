import type { Job } from "../../types/desk.ts";
import { plain } from "./text.ts";
import type { Page, PropertyValue } from "./types.ts";

function readText(value: PropertyValue) {
  if (Array.isArray(value)) return plain(value);
  if (typeof value === "string") return value;
  if (value && typeof value === "object")
    return value.name ?? value.start ?? "";
  return "";
}

/** Flattens a page from the job tracker into a row of text columns. */
export function parseJob(page: Page): Job {
  const columns = Object.entries(page.properties).map(([name, property]) => [
    name,
    readText(property[property.type] as PropertyValue),
  ]);
  return { id: page.id, url: page.url, ...Object.fromEntries(columns) };
}
