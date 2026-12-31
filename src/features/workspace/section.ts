import { queryOptions } from "@tanstack/react-query";
import { workspaceKey } from "@/lib/query-client";
import type { SectionName, StatusChange } from "@/types/desk";

/** Notion data stays fresh this long. Refresh fetches sooner. */
export const staleTime = 5 * 60 * 60 * 1000;

/** How the workspace loads, saves and updates one kind of record. */
export interface Section<Row, Status extends string, Saved> {
  name: SectionName;
  load: () => Promise<Row[]>;
  save: (change: StatusChange<Status>) => Promise<Saved>;
  /** The record's status, or undefined if the record is not in the rows. */
  findStatus: (rows: Row[], id: string) => Status | undefined;
  withStatus: (rows: Row[], id: string, status: Status) => Row[];
  /** Merges a saved record into the rows. */
  withSaved: (rows: Row[], saved: Saved) => Row[];
}

export function sectionQuery<Row, Status extends string, Saved>(
  section: Section<Row, Status, Saved>,
  user: string,
) {
  return queryOptions({
    queryKey: workspaceKey(user, section.name),
    queryFn: section.load,
    staleTime,
  });
}
