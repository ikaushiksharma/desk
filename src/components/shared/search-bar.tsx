import { Search } from "lucide-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import type { Navigation } from "@/hooks/use-route";

export function SearchBar({
  navigation: { route, navigate, endSearch },
  placeholder,
}: {
  navigation: Navigation;
  placeholder: string;
}) {
  return (
    <InputGroup className="mr-auto md:w-72 lg:w-92">
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput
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
    </InputGroup>
  );
}
