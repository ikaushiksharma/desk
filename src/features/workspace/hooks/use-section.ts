import { useCallback, useMemo } from "react";
import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import type { StatusChange } from "@/types/desk";
import { sectionQuery, type Section } from "../section";

type Change<Status extends string> = Omit<StatusChange<Status>, "previous">;

/**
 * Loads a section and saves status changes in the background.
 *
 * The query cache only ever holds rows confirmed by Notion. Unsaved changes are
 * layered on top while their request runs, so a failed save reverts by itself.
 */
export function useSection<Row, Status extends string, Saved>(
  section: Section<Row, Status, Saved>,
  user: string,
) {
  const client = useQueryClient();
  const options = sectionQuery(section, user);
  const { queryKey } = options;
  const query = useQuery(options);

  const refresh = useCallback(async () => {
    try {
      await client.fetchQuery({ ...sectionQuery(section, user), staleTime: 0 });
      toast.success("Refreshed from Notion", { id: "refresh" });
    } catch (error) {
      if (error instanceof Error) toast.error(error.message, { id: "refresh" });
    }
  }, [client, section, user]);

  const mutationKey = ["save", section.name];
  const { mutate: save } = useMutation({
    mutationKey,
    // One save at a time per section, in click order. This respects Notion's
    // rate limit and stops two changes to one record from racing.
    scope: { id: "save-" + section.name },
    mutationFn: ({ id, status }: Change<Status>) => {
      // Read this when the save starts, after any earlier save has settled.
      const rows = client.getQueryData<Row[]>(queryKey);
      const previous = rows && section.findStatus(rows, id);
      if (previous === undefined)
        throw Error("This item is no longer in the list.");
      return section.save({ id, status, previous });
    },
    onSuccess: (saved, { status }) => {
      // Keep the sync time: one saved record does not make the rest fresher.
      const updatedAt = client.getQueryState(queryKey)?.dataUpdatedAt;
      client.setQueryData<Row[]>(
        queryKey,
        (rows) => rows && section.withSaved(rows, saved),
        { updatedAt },
      );
      // A fetch that began before this save could bring the old status back.
      if (client.isFetching({ queryKey }))
        void client.invalidateQueries({ queryKey, refetchType: "all" });
      toast.success(status + " · Saved to Notion", { id: "saved" });
    },
    onError: (error, { id, status }) => {
      if (error instanceof ApiError && error.status === 401)
        toast.error(error.message, { id: "signed-out" });
      else
        toast.error(`“${status}” was not saved`, {
          id: "save-" + id,
          description: error.message,
          duration: Infinity,
          closeButton: true,
          action: { label: "Refresh", onClick: () => void refresh() },
        });
    },
  });

  const unsaved = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: (mutation) => mutation.state.variables as Change<Status>,
  });
  const rows = useMemo(
    () =>
      query.data &&
      unsaved.reduce(
        (rows, { id, status }) => section.withStatus(rows, id, status),
        query.data,
      ),
    [query.data, unsaved, section],
  );
  const savingIds = useMemo(
    () => new Set(unsaved.map((change) => change.id)),
    [unsaved],
  );

  return {
    rows,
    save,
    savingIds,
    refresh,
    isFetching: query.isFetching,
    error: query.error,
    updatedAt: query.dataUpdatedAt,
  };
}
