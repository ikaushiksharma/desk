import type { PracticeLine } from "../../../types/desk.ts";

export type StarterKind = "jsts" | "react" | "nest" | "sql";

/** The parts of a question that its starter file is built from. */
export interface StarterQuestion {
  title: string;
  topic: string;
  date: string;
  lines: PracticeLine[];
}

export interface StarterFile {
  kind: StarterKind;
  /** The file to work in, such as "jsts-2027-01-01-mark-valid.ts". */
  name: string;
  text: string;
  /** Set when the file downloads inside a zipped folder of this name. */
  folder?: string;
}
