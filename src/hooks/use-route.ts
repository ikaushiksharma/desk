import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { readRoute, routeUrl } from "@/lib/routes";
import type { Route } from "@/types/desk";

interface NavigateOptions {
  /** Replace the current history entry instead of adding one. */
  replace?: boolean;
  /** Group a run of search edits into one history entry. */
  search?: boolean;
}

export interface Navigation {
  route: Route;
  navigate: (patch: Partial<Route>, options?: NavigateOptions) => void;
  endSearch: () => void;
}

/** Keeps the current screen in the URL and browser history. */
export function useRoute(): Navigation {
  const [route, setRoute] = useState(() => readRoute(location));
  const typing = useRef(false);

  useEffect(() => {
    function restore() {
      typing.current = false;
      const next = readRoute(location);
      const url = routeUrl(next);
      if (location.pathname + location.search !== url)
        history.replaceState(history.state, "", url);
      setRoute(next);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const navigate = useCallback<Navigation["navigate"]>(
    (patch, { replace = false, search = false } = {}) => {
      const current = readRoute(location);
      const switching = patch.tab && patch.tab !== current.tab;
      const next: Partial<Route> = switching
        ? history.state?.[patch.tab!] || { tab: patch.tab }
        : { ...current, ...patch };
      const url = routeUrl(next);
      if (url === location.pathname + location.search) return;
      // Keep the other tab's last view with this history entry. The active view always comes from its URL.
      const state = {
        ...history.state,
        [current.tab]: current,
        fromList: !!patch.id && !current.id,
      };
      if (replace || (search && typing.current))
        history.replaceState(state, "", url);
      else history.pushState(state, "", url);
      typing.current = search;
      setRoute(readRoute(location));
    },
    [],
  );
  const endSearch = useCallback(() => {
    typing.current = false;
  }, []);

  return useMemo(
    () => ({ route, navigate, endSearch }),
    [route, navigate, endSearch],
  );
}
