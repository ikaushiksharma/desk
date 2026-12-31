import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

export const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

/** Opens a web address in a new tab. Renders nothing for other values. */
export function ExternalLink({
  url,
  children,
}: {
  url: string;
  children: ReactNode;
}) {
  if (!isWebUrl(url)) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={15} />
    </a>
  );
}
