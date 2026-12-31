import { ArrowDownUp, ListFilter, Tags } from "lucide-react";
import { FilterSelect } from "@/components/shared/option-select";
import { SearchBar } from "@/components/shared/search-bar";
import type { Navigation } from "@/hooks/use-route";
import { practiceSorts, practiceStatuses } from "@/lib/constants";
import type { PracticeSort } from "@/types/desk";

const allTopics = "All topics";
const allStatuses = "All statuses";

export function PracticeToolbar({
  navigation,
  topic,
  topics,
}: {
  navigation: Navigation;
  topic: string;
  topics: string[];
}) {
  const { route, navigate } = navigation;
  return (
    <div className="toolbar">
      <SearchBar
        navigation={navigation}
        placeholder="Search questions, topics, dates…"
      />
      <FilterSelect
        label="Filter topic"
        icon={Tags}
        value={topic || allTopics}
        options={[allTopics, ...topics]}
        onChange={(value) =>
          navigate({ topic: value === allTopics ? "" : value })
        }
      />
      <FilterSelect<string>
        label="Filter questions"
        icon={ListFilter}
        value={route.status || allStatuses}
        options={[allStatuses, ...practiceStatuses]}
        onChange={(value) =>
          navigate({
            status: practiceStatuses.find((status) => status === value) ?? "",
          })
        }
      />
      <FilterSelect
        label="Sort questions"
        icon={ArrowDownUp}
        value={route.sort as PracticeSort}
        options={practiceSorts}
        onChange={(sort) => navigate({ sort })}
      />
    </div>
  );
}
