import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { Navigation } from "@/hooks/use-route";

export function SearchBar({
  navigation: { route, navigate, endSearch },
  placeholder,
}: {
  navigation: Navigation;
  placeholder: string;
}) {
  return (
    <div className="search">
      <Search size={17} />
      <Input
        type="search"
        value={route.query}
        onChange={(event) =>
          navigate({ query: event.target.value, page: 0 }, { search: true })
        }
        onBlur={endSearch}
        onKeyDown={(event) => {
          if (event.key === "Enter") endSearch();
        }}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}
