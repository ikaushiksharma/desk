import type {
  jobSorts,
  jobStatuses,
  jobViews,
  practiceSorts,
  practiceStatuses,
} from "../lib/constants.ts";

export type SectionName = "jobs" | "practice";

export type JobStatus = (typeof jobStatuses)[number];
export type JobView = (typeof jobViews)[number];
export type JobSort = (typeof jobSorts)[number];
export type PracticeStatus = (typeof practiceStatuses)[number];
export type PracticeSort = (typeof practiceSorts)[number];

/** A Notion job page flattened to text. Column names match Notion exactly. */
export interface Job {
  id: string;
  url: string;
  Company: string;
  Role: string;
  Status: JobStatus | "";
  [column: string]: string;
}

export interface PracticeLine {
  text: string;
  links: string[];
  code?: boolean;
  /** Notion's language for a code block, such as "typescript". */
  language?: string;
  /** The text with Markdown formatting, when that differs from `text`. */
  markdown?: string;
}

export interface Question {
  id: string;
  title: string;
  topic: string;
  status: PracticeStatus;
  lines: PracticeLine[];
  /** Notion checkbox that stores the status, once one exists. */
  marker?: string | null;
  /** Last block belonging to the question. A new marker goes after it. */
  after?: string;
}

export interface PracticeDay {
  date: string;
  intro: PracticeLine[];
  questions: Question[];
}

export interface StatusChange<Status extends string = string> {
  id: string;
  status: Status;
  /** Status the change is based on. The server rejects it if Notion differs. */
  previous: Status;
}

export interface Session {
  configured: boolean;
  user?: string;
}

/** Everything the URL stores about the current screen. */
export interface Route {
  tab: SectionName;
  view: JobView;
  topic?: string;
  query: string;
  status: JobStatus | PracticeStatus | "";
  sort: JobSort | PracticeSort | "";
  page: number;
  id: string | null;
  open: string[];
}
