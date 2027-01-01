import type { PracticeLine } from "../../../types/desk.ts";

export type StarterKind =
  "jsts" | "sql" | "react" | "nest" | "machine-coding" | "spring-boot";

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
  /** Names the zip and the folder inside it, when the file downloads in one. */
  folder?: string;
}
