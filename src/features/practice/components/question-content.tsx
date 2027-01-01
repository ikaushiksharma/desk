import { useMemo } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { ExternalLink } from "@/components/shared/external-link";
import { Button } from "@/components/ui/button";
import type { PracticeLine } from "@/types/desk";
import { buildStarter } from "../starter/build-starter";
import { downloadStarter } from "../starter/download-starter";
import type {
  StarterFile,
  StarterKind,
  StarterQuestion,
} from "../starter/types";

const downloadLabels: Record<StarterKind, string> = {
  jsts: "Download starter file",
  react: "Download prompt folder",
  nest: "Download prompt folder",
  "machine-coding": "Download prompt folder",
  "spring-boot": "Download prompt folder",
  sql: "Download SQL file",
};

const isLeetCode = (url: string) => url.includes("leetcode.com/problems/");

/** Drops addresses from the text because each one gets its own link below. */
const withoutLinks = ({ text, links }: PracticeLine) =>
  links
    .reduce((line, url) => line.replace(url, ""), text)
    .replace(/LeetCode:\s*$/i, "")
    .trim();

function QuestionLinks({ links }: { links: string[] }) {
  return links.map((url) => (
    <ExternalLink key={url} url={url}>
      {isLeetCode(url) ? "Solve on LeetCode" : url.split("/")[2]}
    </ExternalLink>
  ));
}

function StarterDownload({ file }: { file: StarterFile }) {
  async function download() {
    try {
      await downloadStarter(file);
    } catch {
      toast.error("The file could not be created. Try again.");
    }
  }
  return (
    <div className="starter">
      <Button variant="outline" size="lg" onClick={download}>
        <Download />
        {downloadLabels[file.kind]}
      </Button>
      <small>{file.folder ? file.folder + ".zip" : file.name}</small>
    </div>
  );
}

/** A download for coding questions, or the question's text for the rest. */
export function QuestionContent({
  title,
  topic,
  date,
  lines,
}: StarterQuestion) {
  const starter = useMemo(
    () => buildStarter({ title, topic, date, lines }),
    [title, topic, date, lines],
  );
  if (starter) {
    const links = lines.flatMap((line) => line.links).filter(isLeetCode);
    return (
      <div className="lines">
        <StarterDownload file={starter} />
        <QuestionLinks links={[...new Set(links)]} />
      </div>
    );
  }
  return lines.map((line, index) => (
    <div key={index} className="lines">
      {line.code ? <pre>{line.text}</pre> : withoutLinks(line)}
      <QuestionLinks links={line.links} />
    </div>
  ));
}
