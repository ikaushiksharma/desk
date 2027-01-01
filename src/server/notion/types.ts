/** The parts of Notion's API responses that Desk reads. */
export interface RichText {
  plain_text: string;
  href?: string | null;
  annotations?: { bold?: boolean; code?: boolean };
}

export interface BlockContent {
  rich_text: RichText[];
  checked?: boolean;
  color?: string;
  /** Set on code blocks. */
  language?: string;
}

/** Notion stores a block's content under a key named after its type. */
export interface Block {
  id: string;
  type: string;
  [content: string]: unknown;
}

export interface TodoBlock {
  id: string;
  to_do?: BlockContent;
}

export type PropertyValue =
  | RichText[]
  | { name?: string; start?: string }
  | string
  | number
  | boolean
  | null
  | undefined;

export interface Property {
  type: string;
  [value: string]: unknown;
}

export interface Page {
  id: string;
  url: string;
  parent: { data_source_id?: string };
  properties: Record<string, Property>;
}

export interface ListResponse<T> {
  results: T[];
  next_cursor?: string | null;
}
