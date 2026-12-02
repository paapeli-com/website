import { useMemo } from "react";
import {
  useGetEscalationChainsQueries,
  useGetWorkspaceAlarmRulesQuery,
  useListWorkspaceMembersQuery,
  type AlarmEscalationChain,
} from "@paapeli/api";
import { getCurrentUser, getCurrentUserId } from "@paapeli/brand/session";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { currentProductKey } from "@/features/factory/lib/product";
import { alarmRuleName } from "@/features/factory/i18n/solutionText";

/* Same page the Rules tab reads, so they share react-query's cache. */
const RULES_PAGE = 0;
const RULES_PAGE_SIZE = 100;
/** The members API's largest page, which covers a workspace's team. */
const MEMBERS_PAGE_SIZE = 100;

/** Each active alarm rule with its escalation chain, or null while it has
 *  none. Only an active rule accepts a chain. */
export const useEscalationChains = () => {
  const workspaceId = useWorkspaceId();
  const productKey = currentProductKey();
  const rulesQuery = useGetWorkspaceAlarmRulesQuery(workspaceId ?? "", productKey, RULES_PAGE, RULES_PAGE_SIZE);
  const activeRules = useMemo(
    () => (rulesQuery.data?.data ?? []).filter((r) => r.provisioningState === "ACTIVE"),
    [rulesQuery.data],
  );
  const chainQueries = useGetEscalationChainsQueries(workspaceId ?? "", productKey, activeRules.map((r) => r.id));
  const version = chainQueries.map((q) => q.dataUpdatedAt).join(",");
  const rules = useMemo(
    () => activeRules.map((rule, i) => ({
      id: rule.id,
      name: alarmRuleName(rule.name),
      chain: (chainQueries[i]?.data ?? null) as AlarmEscalationChain | null,
    })),
    // chainQueries is a new array every render; its data changes are what version tracks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeRules, version],
  );

  return {
    workspaceId,
    productKey,
    rules,
    loading: !workspaceId || rulesQuery.isPending || chainQueries.some((q) => q.isLoading),
    // A chain that failed to load would read as "none", and could then be overwritten.
    failed: rulesQuery.isError || chainQueries.some((q) => q.isError),
    fetching: rulesQuery.isFetching || chainQueries.some((q) => q.isFetching),
    refetch: () => {
      void rulesQuery.refetch();
      chainQueries.forEach((q) => void q.refetch());
    },
  };
};

/** The active members a step can tell, the signed-in user first. The user is
 *  listed even if the roster cannot be read. */
export const useEscalationMembers = (youLabel: string) => {
  const workspaceId = useWorkspaceId();
  const query = useListWorkspaceMembersQuery(workspaceId ?? "", "", 1, MEMBERS_PAGE_SIZE);
  const { data } = query;
  const roster = useMemo(() => {
    const me = getCurrentUserId() ?? "";
    const user = getCurrentUser();
    const own = user?.name || user?.email;
    const others = (data?.data ?? [])
      .filter((m) => m.status === "ACTIVE" && m.userId !== me)
      .map((m) => ({ id: m.userId, name: m.displayName || m.email || m.userId.slice(0, 8) }));
    const members = me ? [{ id: me, name: own ? `${own} (${youLabel})` : youLabel }, ...others] : others;
    const names = new Map(members.map((m) => [m.id, m.name]));
    return { me, members, nameOf: (id: string) => names.get(id) };
  }, [data, youLabel]);
  return {
    ...roster,
    /** Whether every member was read, so a name missing here is a member gone. */
    complete: !!data && (data.totalElements ?? 0) <= MEMBERS_PAGE_SIZE,
    loading: query.isPending,
    failed: query.isError,
    refetch: () => void query.refetch(),
  };
};
