import { ExternalLink } from "@/components/shared/external-link";
import type { PracticeLine } from "@/types/desk";

/** Drops addresses from the text because each one gets its own link below. */
const withoutLinks = ({ text, links }: PracticeLine) =>
  links
    .reduce((line, url) => line.replace(url, ""), text)
    .replace(/LeetCode:\s*$/i, "")
    .trim();

export function QuestionLines({ lines }: { lines: PracticeLine[] }) {
  return lines.map((line, index) => (
    <div key={index} className="lines">
      {line.code ? <pre>{line.text}</pre> : withoutLinks(line)}
      {line.links.map((url) => (
        <ExternalLink key={url} url={url}>
          {url.includes("leetcode.com/problems/")
            ? "Solve on LeetCode"
            : url.split("/")[2]}
        </ExternalLink>
      ))}
    </div>
  ));
}
