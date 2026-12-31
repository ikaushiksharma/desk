import { useMemo } from "react";
import type { LucideIcon } from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { formatDate } from "@/lib/dates";

const barDays = 14;

export interface MetricRecord {
  status: string;
  date?: string;
}

export interface Metric<Status extends string> {
  label: string;
  icon: LucideIcon;
  /** The status to count, or "" for every record. */
  status: Status | "";
}

const increment = (counts: Map<string, number>, key: string) =>
  counts.set(key, (counts.get(key) || 0) + 1);

function countByDay(records: MetricRecord[]) {
  const totals = new Map<string, number>();
  const daily = new Map<string, Map<string, number>>();
  for (const { status, date } of records) {
    increment(totals, status);
    const day = date?.slice(0, 10);
    if (!day) continue;
    const counts = daily.get(day) ?? new Map<string, number>();
    daily.set(day, counts);
    increment(counts, "");
    if (status) increment(counts, status);
  }
  const days = [...daily].sort(([a], [b]) => a.localeCompare(b));
  return { totals, days: days.slice(-barDays) };
}

/** Summary cards that also filter the list below them. */
export function Metrics<Status extends string>({
  metrics,
  records,
  active,
  onChoose,
}: {
  metrics: Metric<Status>[];
  records: MetricRecord[];
  active: string | null;
  onChoose: (status: Status | "") => void;
}) {
  const { totals, days } = useMemo(() => countByDay(records), [records]);
  return (
    <div className="metrics">
      {metrics.map(({ label, icon: Icon, status }) => {
        const bars = days.map(([day, counts]) => ({
          day,
          count: counts.get(status) || 0,
        }));
        const max = Math.max(1, ...bars.map((bar) => bar.count));
        return (
          <SpotlightCard
            key={label}
            className="metric"
            spotlightColor="#a58aff"
            intensity={0.15}
            borderGlow={0.7}
            flare={false}
          >
            <button
              aria-pressed={active === status}
              onClick={() => onChoose(status)}
            >
              <span className="metricTitle">
                <Icon size={17} />
                {label}
              </span>
              <b>{status ? totals.get(status) || 0 : records.length}</b>
              <span className="bars" aria-hidden="true">
                {bars.map(({ day, count }) => (
                  <span
                    key={day}
                    title={formatDate(day) + " · " + count}
                    style={{
                      height: Math.max(3, Math.round((count / max) * 35)),
                      opacity: count ? 0.86 : 0.22,
                    }}
                  />
                ))}
              </span>
            </button>
          </SpotlightCard>
        );
      })}
    </div>
  );
}
