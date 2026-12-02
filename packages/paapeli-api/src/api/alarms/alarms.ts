import napiHttpHandler from '../napiHttpHandler';
import { PageResponse, PaapeliMessage } from '../type';

export interface PaapeliAlarmListItem {
    id: string;
    name: string;
    severity: string;
    status: string;
    creationTime: number;
}

export interface AlarmAssignee {
    userId: string;
    displayName?: string;
    email?: string;
}

/** An alarm from the workspace-product list — carries its device and asset. */
export interface WorkspaceAlarmItem {
    id: string;
    alarmName: string;
    severity: string;
    status: string;
    deviceId: string;
    deviceName?: string;
    assetId?: string;
    assetName?: string;
    /** ISO date-time. */
    createdAt: string;
    /** ISO date-time of the first recorded acknowledgement, or null. */
    acknowledgedAt?: string | null;
    /** ISO date-time of the first recorded clear, or null. */
    clearedAt?: string | null;
    /** Always null until the server implements alarm assignment. */
    assignedTo: AlarmAssignee | null;
}

/** ThingsBoard's severities, as the analytics endpoint keys them. */
export type AlarmAnalyticsSeverity = 'CRITICAL' | 'MAJOR' | 'MINOR' | 'WARNING' | 'INDETERMINATE';

/**
 * GET /alarms/{ws}/{pk}/analytics: the alarms raised in [from, to), all
 * aggregated on the server. openAlarms ignores the window.
 */
export interface AlarmAnalytics {
    from: string;
    to: string;
    timeZone: string;
    bucket: 'HOUR' | 'DAY' | 'WEEK';
    summary: {
        total: number;
        critical: number;
        acknowledged: number;
        cleared: number;
        /** Null when no alarm in the window has a recorded acknowledgement. */
        mttaSeconds: number | null;
        /** Null when no alarm in the window has a recorded clear. */
        mttrSeconds: number | null;
    };
    openAlarms: {
        total: number;
        unacknowledged: number;
        underOneHour: number;
        oneHourToOneDay: number;
        oneDayToOneWeek: number;
        overOneWeek: number;
    };
    /** One point per bucket, empty buckets included. */
    timeline: { start: string; total: number; bySeverity: Record<string, number> }[];
    bySeverity: { severity: string; count: number }[];
    /** A null assetId gathers devices without an asset. */
    byLocation: { assetId: string | null; assetName: string | null; count: number }[];
    topDevices: { deviceId: string | null; deviceName: string | null; count: number; criticalCount: number }[];
    topRules: { alarmName: string; count: number; deviceCount: number }[];
}

export interface AlarmAnalyticsParams {
    /** ISO date-time; defaults to seven days before `to`. */
    from?: string;
    /** ISO date-time; defaults to now. */
    to?: string;
    /** IANA zone for bucket boundaries; defaults to UTC. */
    timeZone?: string;
    /** Rows per top list, 1-50; defaults to 10. */
    limit?: number;
}

export type RuleOperator = 'GT' | 'LT' | 'EQ' | 'NEQ' | 'GTE' | 'LTE';
export type RuleValueType = 'STRING_LITERAL' | 'NUMBER_LITERAL' | 'BOOLEAN_LITERAL' | 'NULL';
export type RuleCombinator = 'AND' | 'OR';
export type RuleTriggerType = 'SIMPLE' | 'DURATION' | 'REPEATING';
export type DurationUnit =
    | 'NANOSECONDS'
    | 'MICROSECONDS'
    | 'MILLISECONDS'
    | 'SECONDS'
    | 'MINUTES'
    | 'HOURS'
    | 'DAYS';

/** A single condition, e.g. `temperature GT 80`. */
export interface LeafRule {
    field: string;
    operator: RuleOperator;
    value?: unknown;
    valueType?: RuleValueType;
}

/** A group of rules combined with AND/OR — nests recursively with `LeafRule`. */
export interface RuleGroup {
    combinator: RuleCombinator;
    rules: RuleExpression[];
}

export type RuleExpression = LeafRule | RuleGroup;

/** Trigger condition for one severity level of an alarm rule. */
export interface CreateRule {
    expression: RuleExpression;
    type: RuleTriggerType;
    /** Only for type DURATION/REPEATING. */
    duration?: number;
    unit?: DurationUnit;
    /** Only for type REPEATING. */
    count?: number;
}

/** `CreateRule`, as stored — the expression is flattened to a string server-side. */
export interface SeverityRule {
    dashboardId?: string;
    triggerType: RuleTriggerType;
    triggerExpression: string;
    unit?: DurationUnit;
    value?: number;
    count?: number;
}

/** Where a rule is in its asynchronous provisioning lifecycle. */
export type AlarmRuleProvisioningState = 'PROVISIONING' | 'ACTIVE' | 'FAILED' | 'DELETING';

export interface AlarmRuleItem {
    /** Stable Paapeli alarm-rule id — the one the delete endpoint takes. */
    id: string;
    /** The device that owns the rule. */
    deviceId: string;
    name: string;
    description?: string;
    arguments: string[];
    /** Keyed by severity level, e.g. "CRITICAL" / "WARNING". */
    alarmRules: Record<string, SeverityRule>;
    provisioningState: AlarmRuleProvisioningState;
    workflowId?: string;
    /** Why provisioning failed, when it did. */
    lastError?: string;
    createdAt: string;
}

/**
 * IN_APP: a notification in the panel. SMS: a text to the member's verified
 * phone. EMAIL: an email to the member's address. A text or an email that
 * cannot go arrives in the panel instead.
 */
export type EscalationActionType = 'IN_APP' | 'SMS' | 'EMAIL';

/** The same three ways, for the members told as soon as an alarm is raised. */
export type NotificationChannelType = EscalationActionType;

/** Body of creating or replacing a notification channel. */
export interface NotificationChannelRequest {
    /** Up to 100 characters. */
    name: string;
    type: NotificationChannelType;
    enabled: boolean;
    /** 1 to 50 active members of the workspace. */
    recipientUserIds: string[];
    /** The rules it covers; left out or empty is every rule. */
    alarmRuleIds?: string[];
    /** fa, en or ar: the language of its emails and texts. */
    language?: string | null;
}

/** Who is told when an alarm is raised, and how. */
export interface NotificationChannel {
    id: string;
    name: string;
    type: NotificationChannelType;
    enabled: boolean;
    recipientUserIds: string[];
    alarmRuleIds: string[];
    language?: string | null;
    createdAt: string;
    updatedAt: string;
}

/** GET /sms/{ws}/{pk}/usage: the workspace's alarm texts and their limits. */
export interface SmsUsage {
    /** Whether alarm texts can be sent at all. */
    available: boolean;
    /** An sms.ir Sandbox key, which sends nothing. */
    sandbox: boolean;
    /** Since midnight Tehran, the whole workspace. */
    sentToday: number;
    sentLast30Days: number;
    dailyLimit: number;
    cooldownMinutes: number;
}

export interface EscalationAction {
    id?: string;
    position?: number;
    actionType: EscalationActionType;
    /** An active member of the same workspace. */
    userId: string;
}

export interface EscalationStep {
    id?: string;
    position?: number;
    /** Wait before executing this step. */
    delaySeconds: number;
    actions: EscalationAction[];
}

/** A rule's escalation chain; steps and actions are in execution order. */
export interface AlarmEscalationChain {
    id: string;
    alarmRuleId: string;
    enabled: boolean;
    steps: EscalationStep[];
    createdAt: string;
    updatedAt: string;
}

/** Body of the create-or-replace call; at least one step is required. */
export interface AlarmEscalationChainRequest {
    enabled: boolean;
    steps: {
        delaySeconds: number;
        actions: { actionType: EscalationActionType; userId: string }[];
    }[];
    /** fa, en or ar: the language of its emails. Left out, it stays as it was. */
    language?: string;
}

export interface CreateAlarmRuleRequest {
    name: string;
    /** Optional — leave it out entirely rather than sending an empty string,
        which the gateway rejects. */
    description?: string;
    /** Keyed by severity level, e.g. "CRITICAL" / "WARNING". At least one entry required. */
    createRules: Record<string, CreateRule>;
    clearRule?: RuleExpression;
}

/** Creation is asynchronous (202): the rule starts out PROVISIONING. */
export interface CreateAlarmRuleResponse {
    id: string;
    provisioningState: AlarmRuleProvisioningState;
    workflowId?: string;
    createdAt: string;
}

export const alarmService = {
    /** List the alarms of every device in the workspace product (one-based pages, size 1-100). */
    async getWorkspaceAlarms(
        workspaceId: string,
        productKey: string,
        page: number,
        size: number,
    ): Promise<PageResponse<WorkspaceAlarmItem>> {
        const { data } = await napiHttpHandler.get<PageResponse<WorkspaceAlarmItem>>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}`,
            { page, size },
        );
        return data;
    },
    /** The product's notification channels. All four channel calls need administer access. */
    async getNotificationChannels(workspaceId: string, productKey: string): Promise<NotificationChannel[]> {
        const { data } = await napiHttpHandler.get<NotificationChannel[]>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/channels`,
        );
        return data;
    },
    async createNotificationChannel(
        workspaceId: string,
        productKey: string,
        req: NotificationChannelRequest,
    ): Promise<NotificationChannel> {
        const { data } = await napiHttpHandler.post<NotificationChannel>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/channels`,
            req,
        );
        return data;
    },
    async updateNotificationChannel(
        workspaceId: string,
        productKey: string,
        channelId: string,
        req: NotificationChannelRequest,
    ): Promise<NotificationChannel> {
        const { data } = await napiHttpHandler.put<NotificationChannel>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/channels/${channelId}`,
            req,
        );
        return data;
    },
    async deleteNotificationChannel(workspaceId: string, productKey: string, channelId: string): Promise<void> {
        await napiHttpHandler.del(`/api/v1/aiot/alarms/${workspaceId}/${productKey}/channels/${channelId}`);
    },
    /** How many alarm texts the workspace has sent, and the limits. */
    async getSmsUsage(workspaceId: string, productKey: string): Promise<SmsUsage> {
        const { data } = await napiHttpHandler.get<SmsUsage>(
            `/api/v1/aiot/sms/${workspaceId}/${productKey}/usage`,
        );
        return data;
    },
    /** Totals, MTTA/MTTR, a timeline and top lists, aggregated on the server. */
    async getAlarmAnalytics(
        workspaceId: string,
        productKey: string,
        params: AlarmAnalyticsParams = {},
    ): Promise<AlarmAnalytics> {
        const { data } = await napiHttpHandler.get<AlarmAnalytics>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/analytics`,
            { ...params },
        );
        return data;
    },
    async getDeviceAlarms(
        workspaceId: string,
        productKey: string,
        deviceId: string,
        page: number,
        size: number,
    ): Promise<PageResponse<PaapeliAlarmListItem>> {
        const { data } = await napiHttpHandler.get<
            PageResponse<PaapeliAlarmListItem>
        >(`/api/v1/aiot/alarms/${workspaceId}/${productKey}/device/${deviceId}`, {
            page,
            size,
        });
        return data;
    },
    /** Acknowledge a triggered alarm. */
    async ackAlarm(
        workspaceId: string,
        productKey: string,
        alarmId: string,
        deviceId: string,
    ): Promise<PaapeliAlarmListItem> {
        const { data } = await napiHttpHandler.post<PaapeliAlarmListItem>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/ack/${alarmId}/device/${deviceId}`,
        );
        return data;
    },
    /** Delete an alarm. Needs administer access. Its activity history stays. */
    async deleteAlarm(workspaceId: string, productKey: string, alarmId: string): Promise<void> {
        await napiHttpHandler.del(`/api/v1/aiot/alarms/${workspaceId}/${productKey}/${alarmId}`);
    },
    /** Clear (resolve) an alarm. */
    async clearAlarm(
        workspaceId: string,
        productKey: string,
        alarmId: string,
        deviceId: string,
    ): Promise<PaapeliAlarmListItem> {
        const { data } = await napiHttpHandler.post<PaapeliAlarmListItem>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/clear/${alarmId}/device/${deviceId}`,
        );
        return data;
    },
    /**
     * List every alarm rule in the workspace product, including rules still
     * provisioning or failed. Optionally narrowed to one device.
     */
    async getWorkspaceAlarmRules(
        workspaceId: string,
        productKey: string,
        page: number,
        size: number,
        deviceId?: string,
    ): Promise<PageResponse<AlarmRuleItem>> {
        const { data } = await napiHttpHandler.get<PageResponse<AlarmRuleItem>>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/rule`,
            { page, size, ...(deviceId ? { deviceId } : {}) },
        );
        return data;
    },
    /** List the alarm (monitoring) rules configured for a device. */
    async getAlarmRules(
        workspaceId: string,
        productKey: string,
        deviceId: string,
        page: number,
        size: number,
    ): Promise<PageResponse<AlarmRuleItem>> {
        const { data } = await napiHttpHandler.get<PageResponse<AlarmRuleItem>>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/rule/device/${deviceId}`,
            { page, size },
        );
        return data;
    },
    /** Create a monitoring rule for a device. */
    async createAlarmRule(
        workspaceId: string,
        productKey: string,
        deviceId: string,
        req: CreateAlarmRuleRequest,
    ): Promise<CreateAlarmRuleResponse> {
        const { data } = await napiHttpHandler.post<CreateAlarmRuleResponse>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/rule/device/${deviceId}`,
            req,
        );
        return data;
    },
    /** Get an alarm rule's escalation chain. 404 when the rule has none. */
    async getEscalationChain(
        workspaceId: string,
        productKey: string,
        alarmRuleId: string,
    ): Promise<AlarmEscalationChain> {
        const { data } = await napiHttpHandler.get<AlarmEscalationChain>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/rule/${alarmRuleId}/escalation-chain`,
        );
        return data;
    },
    /** Create or replace an active alarm rule's escalation chain (atomic). */
    async putEscalationChain(
        workspaceId: string,
        productKey: string,
        alarmRuleId: string,
        req: AlarmEscalationChainRequest,
    ): Promise<AlarmEscalationChain> {
        const { data } = await napiHttpHandler.put<AlarmEscalationChain>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/rule/${alarmRuleId}/escalation-chain`,
            req,
        );
        return data;
    },
    /** Delete an alarm rule's escalation chain. Idempotent when the rule has none (204). */
    async deleteEscalationChain(
        workspaceId: string,
        productKey: string,
        alarmRuleId: string,
    ): Promise<void> {
        await napiHttpHandler.del(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/rule/${alarmRuleId}/escalation-chain`,
        );
    },
    /**
     * Replace an active rule's name, description and conditions in place; the
     * rule keeps its id. Same body as create. 409 ALARM_RULE_NOT_ACTIVE when
     * the rule is provisioning, failed or being deleted.
     */
    async updateAlarmRule(
        workspaceId: string,
        productKey: string,
        alarmRuleId: string,
        deviceId: string,
        req: CreateAlarmRuleRequest,
    ): Promise<AlarmRuleItem> {
        const { data } = await napiHttpHandler.put<AlarmRuleItem>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/rule/${alarmRuleId}/device/${deviceId}`,
            req,
        );
        return data;
    },
    async deleteAlarmRule(
        workspaceId: string,
        productKey: string,
        alarmRuleId: string,
        deviceId: string,
    ): Promise<PaapeliMessage> {
        const { data } = await napiHttpHandler.del<PaapeliMessage>(
            `/api/v1/aiot/alarms/${workspaceId}/${productKey}/rule/${alarmRuleId}/device/${deviceId}`,
        );
        return data;
    },
};
