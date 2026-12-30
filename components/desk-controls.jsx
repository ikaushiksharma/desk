import { useMemo } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import SpotlightCard from "@/components/SpotlightCard";

const formatDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
export const date = (s) =>
  s ? formatDate.format(new Date(s.slice(0, 10) + "T12:00:00")) : "—";
export function Link({ url, children }) {
  return /^https?:\/\//i.test(url) ? (
    <a href={url} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={15} />
    </a>
  ) : null;
}
export function Pick({
  label,
  options,
  value,
  change,
  icon: Icon,
  caption,
  disabled,
  status = false,
}) {
  return (
    <Select value={value} onValueChange={change} disabled={disabled}>
      <SelectTrigger
        aria-label={label}
        className={status ? "status" : "pick"}
        data-tone={status ? value : undefined}
      >
        {Icon && <Icon />}
        {status && <i />}
        {caption || value || "Set status"}
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        <SelectGroup>
          {options.map((o) => (
            <SelectItem value={o} key={o}>
              {status && <i data-tone={o} />}
              {o}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
export function Metrics({ items, rows, active, choose, practice = false }) {
  const { dates, totals, daily } = useMemo(() => {
    const totals = new Map(),
      daily = new Map();
    for (const row of rows) {
      const status = practice ? row.status : row.Status;
      const day = (practice ? row.date : row["Date Found"])?.slice(0, 10);
      totals.set(status, (totals.get(status) || 0) + 1);
      if (!day) continue;
      if (!daily.has(day)) daily.set(day, new Map());
      const counts = daily.get(day);
      counts.set("", (counts.get("") || 0) + 1);
      if (status) counts.set(status, (counts.get(status) || 0) + 1);
    }
    return { dates: [...daily.keys()].sort().slice(-14), totals, daily };
  }, [rows, practice]);
  return (
    <div className="metrics">
      {items.map(([label, Icon, value]) => {
        const counts = dates.map((day) => daily.get(day).get(value) || 0);
        const max = Math.max(1, ...counts);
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
              aria-pressed={active === value}
              onClick={() => choose(value)}
            >
              <span className="metricTitle">
                <Icon size={17} />
                {label}
              </span>
              <b>{value ? totals.get(value) || 0 : rows.length}</b>
              <span className="bars" aria-hidden="true">
                {counts.map((n, i) => (
                  <span
                    key={dates[i]}
                    title={date(dates[i]) + " · " + n}
                    style={{
                      height: Math.max(3, Math.round((n / max) * 35)),
                      opacity: n ? 0.86 : 0.22,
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
export function SearchBar({ route, navigate, endSearch, placeholder }) {
  return (
    <div className="search">
      <Search size={17} />
      <Input
        type="search"
        value={route.query}
        onChange={(e) =>
          navigate({ query: e.target.value, page: 0 }, { search: true })
        }
        onBlur={endSearch}
        onKeyDown={(e) => {
          if (e.key === "Enter") endSearch();
        }}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}
