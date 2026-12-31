import type { SectionName } from "@/types/desk";

const range = (length: number) => Array.from({ length }, (_, index) => index);
const titleWidths = ["29%", "36%", "24%", "33%"];

export function LoadingPanel({ tab }: { tab: SectionName }) {
  const jobs = tab === "jobs";
  return (
    <div
      role="status"
      aria-label={jobs ? "Loading applications" : "Loading questions"}
    >
      <div className="metrics" aria-hidden="true">
        {range(4).map((index) => (
          <div className="metric skeleton-card" key={index}>
            <span className="shimmer" />
            <span className="shimmer" />
          </div>
        ))}
      </div>
      <section aria-hidden="true">
        {jobs && (
          <div className="skeleton-tabs">
            {range(4).map((index) => (
              <span className="shimmer" key={index} />
            ))}
          </div>
        )}
        <div className="toolbar">
          {range(jobs ? 3 : 4).map((index) => (
            <span className="shimmer" key={index} />
          ))}
        </div>
        <div className="skeleton-heading" />
        {range(8).map((index) => (
          <div className="skeleton-row" key={index}>
            {jobs && <span className="shimmer skeleton-logo" />}
            <span
              className="shimmer"
              style={{ width: titleWidths[index % titleWidths.length] }}
            />
            <span className="shimmer" />
            <span className="shimmer" />
          </div>
        ))}
      </section>
    </div>
  );
}
