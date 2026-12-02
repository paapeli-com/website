import { useMutation, useQueryClient } from '@tanstack/react-query';
import { alarmService, AlarmEscalationChainRequest, AlarmRuleItem, CreateAlarmRuleRequest, NotificationChannelRequest } from './alarms';

type InProduct = { workspaceId: string; productKey: string };

export function useDeleteEscalationChainMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['deleteEscalationChain'],
        mutationFn: ({
            workspaceId,
            productKey,
            alarmRuleId,
        }: {
            workspaceId: string;
            productKey: string;
            alarmRuleId: string;
        }) => alarmService.deleteEscalationChain(workspaceId, productKey, alarmRuleId),
        onSuccess: (_data, { workspaceId, productKey, alarmRuleId }) => {
            queryClient.invalidateQueries({ queryKey: ['escalationChain', workspaceId, productKey, alarmRuleId] });
        },
    });
}

export function usePutEscalationChainMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['putEscalationChain'],
        mutationFn: ({
            workspaceId,
            productKey,
            alarmRuleId,
            ...req
        }: AlarmEscalationChainRequest & { workspaceId: string; productKey: string; alarmRuleId: string }) =>
            alarmService.putEscalationChain(workspaceId, productKey, alarmRuleId, req),
        onSuccess: (_data, { workspaceId, productKey, alarmRuleId }) => {
            queryClient.invalidateQueries({ queryKey: ['escalationChain', workspaceId, productKey, alarmRuleId] });
        },
    });
}

export function useCreateNotificationChannelMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['createNotificationChannel'],
        mutationFn: ({ workspaceId, productKey, ...req }: NotificationChannelRequest & InProduct) =>
            alarmService.createNotificationChannel(workspaceId, productKey, req),
        onSuccess: (_data, { workspaceId, productKey }) => {
            queryClient.invalidateQueries({ queryKey: ['notificationChannels', workspaceId, productKey] });
        },
    });
}

export function useUpdateNotificationChannelMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['updateNotificationChannel'],
        mutationFn: ({ workspaceId, productKey, channelId, ...req }: NotificationChannelRequest & InProduct & { channelId: string }) =>
            alarmService.updateNotificationChannel(workspaceId, productKey, channelId, req),
        onSuccess: (_data, { workspaceId, productKey }) => {
            queryClient.invalidateQueries({ queryKey: ['notificationChannels', workspaceId, productKey] });
        },
    });
}

export function useDeleteNotificationChannelMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['deleteNotificationChannel'],
        mutationFn: ({ workspaceId, productKey, channelId }: InProduct & { channelId: string }) =>
            alarmService.deleteNotificationChannel(workspaceId, productKey, channelId),
        onSuccess: (_data, { workspaceId, productKey }) => {
            queryClient.invalidateQueries({ queryKey: ['notificationChannels', workspaceId, productKey] });
        },
    });
}

export function useAckAlarmMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['ackAlarm'],
        mutationFn: ({
            workspaceId,
            productKey,
            alarmId,
            deviceId,
        }: {
            workspaceId: string;
            productKey: string;
            alarmId: string;
            deviceId: string;
        }) => alarmService.ackAlarm(workspaceId, productKey, alarmId, deviceId),
        onSuccess: (_data, { workspaceId, productKey, deviceId }) => {
            queryClient.invalidateQueries({ queryKey: ['deviceAlarms', workspaceId, productKey, deviceId] });
            queryClient.invalidateQueries({ queryKey: ['workspaceAlarms', workspaceId, productKey] });
            queryClient.invalidateQueries({ queryKey: ['alarmAnalytics', workspaceId, productKey] });
        },
    });
}

export function useClearAlarmMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['clearAlarm'],
        mutationFn: ({
            workspaceId,
            productKey,
            alarmId,
            deviceId,
        }: {
            workspaceId: string;
            productKey: string;
            alarmId: string;
            deviceId: string;
        }) => alarmService.clearAlarm(workspaceId, productKey, alarmId, deviceId),
        onSuccess: (_data, { workspaceId, productKey, deviceId }) => {
            queryClient.invalidateQueries({ queryKey: ['deviceAlarms', workspaceId, productKey, deviceId] });
            queryClient.invalidateQueries({ queryKey: ['workspaceAlarms', workspaceId, productKey] });
            queryClient.invalidateQueries({ queryKey: ['alarmAnalytics', workspaceId, productKey] });
        },
    });
}

/**
 * Creating and deleting a rule are accepted (202) before the list shows them:
 * a workflow does the work. Waits, for a few seconds at most, until the list
 * says what the caller expects, so the refresh that follows is not a moment
 * too early. Never fails: the rule was accepted either way.
 */
async function untilListed(
    workspaceId: string,
    productKey: string,
    deviceId: string,
    settled: (rules: AlarmRuleItem[]) => boolean,
) {
    for (let attempt = 0; attempt < 10; attempt++) {
        try {
            const page = await alarmService.getWorkspaceAlarmRules(workspaceId, productKey, 0, 100, deviceId);
            if (settled(page.data ?? [])) return;
        } catch {
            return;
        }
        await new Promise((resolve) => setTimeout(resolve, 700));
    }
}

export function useCreateAlarmRuleMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['createAlarmRule'],
        mutationFn: ({
            workspaceId,
            productKey,
            deviceId,
            ...req
        }: CreateAlarmRuleRequest & { workspaceId: string; productKey: string; deviceId: string }) =>
            alarmService.createAlarmRule(workspaceId, productKey, deviceId, req),
        onSuccess: async (created, { workspaceId, productKey, deviceId }) => {
            await untilListed(workspaceId, productKey, deviceId, (rules) => rules.some((r) => r.id === created.id));
            // Prefix match: refreshes both the per-device and the workspace lists.
            queryClient.invalidateQueries({ queryKey: ['alarmRules', workspaceId, productKey] });
        },
    });
}

export function useUpdateAlarmRuleMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['updateAlarmRule'],
        mutationFn: ({
            workspaceId,
            productKey,
            alarmRuleId,
            deviceId,
            ...req
        }: CreateAlarmRuleRequest & {
            workspaceId: string;
            productKey: string;
            alarmRuleId: string;
            deviceId: string;
        }) => alarmService.updateAlarmRule(workspaceId, productKey, alarmRuleId, deviceId, req),
        onSuccess: (_data, { workspaceId, productKey }) => {
            // Prefix match: refreshes both the per-device and the workspace lists.
            queryClient.invalidateQueries({ queryKey: ['alarmRules', workspaceId, productKey] });
        },
    });
}

export function useDeleteAlarmRuleMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ['deleteAlarmRule'],
        mutationFn: ({
            workspaceId,
            productKey,
            alarmRuleId,
            deviceId,
        }: {
            workspaceId: string;
            productKey: string;
            alarmRuleId: string;
            deviceId: string;
        }) => alarmService.deleteAlarmRule(workspaceId, productKey, alarmRuleId, deviceId),
        onSuccess: async (_data, { workspaceId, productKey, alarmRuleId, deviceId }) => {
            await untilListed(workspaceId, productKey, deviceId, (rules) =>
                !rules.some((r) => r.id === alarmRuleId && r.provisioningState !== 'DELETING'));
            // Prefix match: refreshes both the per-device and the workspace lists.
            queryClient.invalidateQueries({ queryKey: ['alarmRules', workspaceId, productKey] });
        },
    });
}
