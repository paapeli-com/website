import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { alarmService, useAckAlarmMutation, useClearAlarmMutation } from "@paapeli/api";

export type AlarmAction = "ack" | "clear";
export type BulkAlarmAction = AlarmAction | "delete";

/** How many alarms a bulk action works on at once. */
const BULK_CONCURRENCY = 5;

/* Acknowledge and clear, the same way from every page that offers them:
   POST /alarms/{ws}/{pk}/{ack|clear}/{alarmId}/device/{deviceId}. Both
   mutations invalidate the workspace and device alarm lists, so every reader
   updates from the server rather than being patched locally.
 *
 * `busyId` is the alarm with a request in flight, so only that row's buttons
 * wait. Errors are thrown back to the caller, which owns the toast and its
 * wording. */
export function useAlarmActions(workspaceId: string | null | undefined, productKey: string) {
  const ack = useAckAlarmMutation();
  const clear = useClearAlarmMutation();
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = async (action: AlarmAction, alarmId: string, deviceId: string) => {
    if (!workspaceId) throw new Error("No workspace selected");
    setBusyId(alarmId);
    try {
      await (action === "ack" ? ack : clear).mutateAsync({ workspaceId, productKey, alarmId, deviceId });
    } finally {
      setBusyId(null);
    }
  };

  const queryClient = useQueryClient();
  const [bulkBusy, setBulkBusy] = useState(false);

  /* The action on many alarms: a few requests at a time, then one refresh of
     the lists. One alarm's failure does not stop the others; the caller is
     told which failed and the first reason. */
  const runMany = async (action: BulkAlarmAction, alarms: { id: string; deviceId: string }[]) => {
    if (!workspaceId) throw new Error("No workspace selected");
    const failedIds: string[] = [];
    let firstError: unknown;
    const queue = [...alarms];
    const worker = async () => {
      for (let alarm = queue.shift(); alarm; alarm = queue.shift()) {
        try {
          if (action === "delete") await alarmService.deleteAlarm(workspaceId, productKey, alarm.id);
          else if (action === "ack") await alarmService.ackAlarm(workspaceId, productKey, alarm.id, alarm.deviceId);
          else await alarmService.clearAlarm(workspaceId, productKey, alarm.id, alarm.deviceId);
        } catch (error) {
          failedIds.push(alarm.id);
          firstError ??= error;
        }
      }
    };
    setBulkBusy(true);
    try {
      await Promise.all(Array.from({ length: BULK_CONCURRENCY }, worker));
      await Promise.all(["workspaceAlarms", "deviceAlarms", "alarmAnalytics"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key, workspaceId, productKey] })));
    } finally {
      setBulkBusy(false);
    }
    return { done: alarms.length - failedIds.length, failedIds, firstError };
  };

  return { run, busyId, runMany, bulkBusy };
}
