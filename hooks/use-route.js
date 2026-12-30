import { useState, useEffect, useRef } from "react";
import { readRoute, routeUrl } from "@/lib/routes.mjs";

export function useRoute() {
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
  function navigate(patch, { replace = false, search = false } = {}) {
    const current = readRoute(location);
    const switching = patch.tab && patch.tab !== current.tab;
    const next = switching
      ? history.state?.[patch.tab] || { tab: patch.tab }
      : { ...current, ...patch };
    const url = routeUrl(next);
    if (url === location.pathname + location.search) return;
    // Keep the other tab's last view with this history entry. The active view always comes from its URL.
    const state = {
      ...history.state,
      [current.tab]: current,
      fromList: !!patch.id && !current.id,
    };
    history[
      replace || (search && typing.current) ? "replaceState" : "pushState"
    ](state, "", url);
    typing.current = search;
    setRoute(readRoute(location));
  }
  return {
    route,
    navigate,
    endSearch: () => {
      typing.current = false;
    },
  };
}
