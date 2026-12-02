import { useMemo } from "react";
import {
  useGetNotificationChannelsQuery,
  useGetWorkspaceAlarmRulesQuery,
  type NotificationChannel,
  type NotificationChannelRequest,
} from "@paapeli/api";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { currentProductKey } from "@/features/factory/lib/product";
import { alarmRuleName } from "@/features/factory/i18n/solutionText";
import { apiProblem } from "@/shared/lib/apiError";
import { useEscalationMembers } from "./escalation";

/* Same page the Rules tab reads, so they share react-query's cache. */
const RULES_PAGE = 0;
const RULES_PAGE_SIZE = 100;

/** The translation key of each way to tell a member, shared with escalations. */
export const METHOD_LABEL: Record<string, string> = {
  EMAIL: "channelEmail",
  SMS: "escalationChannelSms",
  IN_APP: "escalationChannelInApp",
};
export const methodLabel = (type: string) => METHOD_LABEL[type] ?? METHOD_LABEL.IN_APP;

/** The product's notification channels, with the members and rules they name. */
export const useNotificationChannels = (youLabel: string) => {
  const workspaceId = useWorkspaceId();
  const productKey = currentProductKey();
  const channelsQuery = useGetNotificationChannelsQuery(workspaceId ?? "", productKey);
  const rulesQuery = useGetWorkspaceAlarmRulesQuery(workspaceId ?? "", productKey, RULES_PAGE, RULES_PAGE_SIZE);
  const roster = useEscalationMembers(youLabel);

  const rules = useMemo(
    () => (rulesQuery.data?.data ?? []).map((r) => ({ id: r.id, name: alarmRuleName(r.name) })),
    [rulesQuery.data],
  );
  const queries = [channelsQuery, rulesQuery];

  /* The API refuses a channel that names a member who has left or a rule that
     was deleted, so those are left out when a channel is sent back. Only when
     the whole list was read: a name missing from one page is not a name gone. */
  const asRequest = (channel: NotificationChannel): NotificationChannelRequest => {
    const recipients = roster.complete
      ? channel.recipientUserIds.filter((id) => roster.nameOf(id))
      : channel.recipientUserIds;
    const allRules = !!rulesQuery.data && (rulesQuery.data.totalElements ?? rules.length) <= rules.length;
    const kept = allRules
      ? channel.alarmRuleIds.filter((id) => rules.some((r) => r.id === id))
      : channel.alarmRuleIds;
    return {
      name: channel.name,
      type: channel.type,
      enabled: channel.enabled,
      recipientUserIds: recipients.length > 0 ? recipients : channel.recipientUserIds,
      // No rule left is not "every rule": the API then says which one is missing.
      alarmRuleIds: kept.length > 0 ? kept : channel.alarmRuleIds,
      language: channel.language,
    };
  };

  return {
    workspaceId,
    productKey,
    channels: channelsQuery.data ?? [],
    rules,
    ...roster,
    asRequest,
    loading: !workspaceId || queries.some((q) => q.isPending) || roster.loading,
    failed: queries.some((q) => q.isError) || roster.failed,
    /** The server answers, but is a version without notification channels. */
    unavailable: apiProblem(channelsQuery.error).status === 404,
    fetching: queries.some((q) => q.isFetching),
    refetch: () => {
      queries.forEach((q) => void q.refetch());
      roster.refetch();
    },
  };
};
