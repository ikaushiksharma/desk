import {
  ArrowDownUp,
  Bookmark,
  CalendarDays,
  Columns3,
  LayoutGrid,
  ListFilter,
  type LucideIcon,
} from "lucide-react";
import { FilterSelect } from "@/components/shared/option-select";
import { SearchBar } from "@/components/shared/search-bar";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Navigation } from "@/hooks/use-route";
import { jobSorts, jobStatuses } from "@/lib/constants";
import type { JobView } from "@/types/desk";

// The Visa view stays reachable at /applications/visa.
const viewTabs: { view: JobView; label: string; icon: LucideIcon }[] = [
  { view: "all", label: "All jobs", icon: LayoutGrid },
  { view: "pipeline", label: "Application Pipeline", icon: Columns3 },
  { view: "follow-ups", label: "Follow-ups", icon: CalendarDays },
  { view: "ready-to-apply", label: "Ready to Apply", icon: Bookmark },
];
const allStatuses = "All statuses";
const viewOrder = "View order";

export function JobsToolbar({ navigation }: { navigation: Navigation }) {
  const { route, navigate } = navigation;
  return (
    <>
      <div className="views">
        <TabsList variant="line" aria-label="Job views">
          {viewTabs.map(({ view, label, icon: Icon }) => (
            <TabsTrigger key={view} value={view}>
              <Icon />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <div className="toolbar">
        <SearchBar
          navigation={navigation}
          placeholder="Search roles, companies, skills…"
        />
        <FilterSelect<string>
          label="Filter status"
          icon={ListFilter}
          value={route.status || allStatuses}
          options={[allStatuses, ...jobStatuses]}
          onChange={(value) =>
            navigate({
              status: jobStatuses.find((status) => status === value) ?? "",
              page: 0,
            })
          }
        />
        <FilterSelect<string>
          label="Sort jobs"
          icon={ArrowDownUp}
          value={route.sort || viewOrder}
          caption={route.sort || "Sort"}
          options={[viewOrder, ...jobSorts]}
          onChange={(value) =>
            navigate({
              sort: jobSorts.find((sort) => sort === value) ?? "",
              page: 0,
            })
          }
        />
      </div>
    </>
  );
}
