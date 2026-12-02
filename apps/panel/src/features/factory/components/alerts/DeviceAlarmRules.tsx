import { useEffect, useMemo, useState } from "react";
import { useDeleteAlarmRuleMutation, useGetAlarmRulesQuery } from "@paapeli/api";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { Button } from "@/features/factory/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/features/factory/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/features/factory/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/features/factory/components/ui/alert-dialog";
import { Plus, RefreshCw, Trash2, Zap } from "lucide-react";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { SelectAllHead, SelectCell, useRowSelection } from "@/features/factory/components/panel/RowSelect";
import { NoData } from "@/features/factory/components/NoData";
import { TableRowsSkeleton } from "@/features/factory/components/panel/DetailPageSkeleton";
import { LoadFailed } from "@/shared/components/LoadFailed";
import { useToast } from "@/features/factory/hooks/use-toast";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { currentProductKey } from "@/features/factory/lib/product";
import { AlertRuleWizard } from "./AlertRuleWizard";
import {
  severityDots, stateDots, stateLabelKeys, toRow, triggerIcons, triggerLabelKeys, type RuleRow,
} from "./AlertRulesList";

/* One page covers a device: the API clamps page size to 1–100 and counts
   pages from 1. */
const RULES_PAGE = 1;
const RULES_PAGE_SIZE = 100;

/**
 * The alarm rules of one device — GET/POST
 * /alarms/{ws}/{pk}/rule/device/{deviceId}, and the per-rule delete.
 * Creating reuses the Alerts wizard, opened on this device.
 */
export const DeviceAlarmRules = ({ deviceId }: { deviceId: string }) => {
  const { t, isRTL, formatNumber } = useLanguage();
  const tt = t as (k: string) => string;
  const { toast } = useToast();
  const workspaceId = useWorkspaceId();

  // Creating and deleting are asynchronous server-side, so poll while any
  // rule is still on its way in or out.
  const [inFlight, setInFlight] = useState(false);
  const rulesQuery = useGetAlarmRulesQuery(
    workspaceId ?? "", currentProductKey(), deviceId, RULES_PAGE, RULES_PAGE_SIZE, true, inFlight ? 5000 : false,
  );
  const { data, isLoading, isError, isFetching, refetch } = rulesQuery;
  const rules = useMemo(() => (data?.data ?? []).map(toRow), [data]);
  useEffect(() => {
    setInFlight(rules.some((r) => r.state === "PROVISIONING" || r.state === "DELETING"));
  }, [rules]);

  const [wizardOpen, setWizardOpen] = useState(false);
  const deleteRule = useDeleteAlarmRuleMutation();
  const [confirmDelete, setConfirmDelete] = useState<RuleRow[] | null>(null);
  // A rule on its way out cannot be deleted again.
  const selection = useRowSelection(rules.filter((r) => r.state !== "DELETING").map((r) => r.id));
  const namesOf = (list: RuleRow[]) =>
    list.length === 1 ? list[0].name : `${formatNumber(list.length)} ${tt("alertRulesUnit")}`;

  const doDelete = async () => {
    if (!confirmDelete || !workspaceId) return;
    const targets = confirmDelete;
    setConfirmDelete(null);
    // One request a rule. What failed stays ticked, ready to be tried again.
    const results = await Promise.allSettled(targets.map((rule) =>
      deleteRule.mutateAsync({ workspaceId, productKey: currentProductKey(), alarmRuleId: rule.id, deviceId })));
    const failed = targets.filter((_, i) => results[i].status === "rejected");
    const done = targets.filter((r) => !failed.includes(r));
    selection.set(failed.map((r) => r.id));
    if (done.length > 0) toast({ title: tt("alertRuleDeleted"), description: namesOf(done) });
    if (failed.length > 0) {
      const reason = results.find((r): r is PromiseRejectedResult => r.status === "rejected")?.reason;
      toast({ title: `${tt("error")}: ${namesOf(failed)}`, description: apiErrorMessage(reason, tt("error")), variant: "destructive" });
    }
  };

  const loading = isLoading || !workspaceId;

  return (
    <Card dir={isRTL ? "rtl" : "ltr"}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-semibold">
          {tt("rules")}
          {!loading && !isError && (
            <span className="ms-2 text-xs font-normal text-muted-foreground">
              {formatNumber(data?.totalElements ?? rules.length)} {tt("alertRulesUnit")}
            </span>
          )}
        </CardTitle>
        <div className="flex items-center gap-2">
          {selection.count > 0 && (
            <Button
              variant="outline" size="sm"
              className="h-9 gap-2 text-destructive hover:text-destructive"
              onClick={() => setConfirmDelete(rules.filter((r) => selection.ids.includes(r.id)))}
              disabled={deleteRule.isPending}
            >
              <Trash2 className="h-4 w-4" /> {tt("delete")} ({formatNumber(selection.count)})
            </Button>
          )}
          <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => { void refetch(); }} disabled={isFetching} aria-label={tt("refresh")}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
          <Button onClick={() => setWizardOpen(true)} className="bg-primary text-sm hover:bg-primary/90 text-primary-foreground h-9 gap-2">
            <Plus className="h-4 w-4" /> {tt("alertCreateRule")}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isError ? (
          <LoadFailed onRetry={() => { void refetch(); }} />
        ) : (
          <div className="rounded-lg border overflow-hidden text-sm [&_th]:text-xs [&_td]:text-sm [&_th]:h-10 [&_td]:p-3">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <SelectAllHead selection={selection} label={tt("selectAll")} />
                  <TableHead>{tt("alertRuleName")}</TableHead>
                  <TableHead>{tt("triggerType")}</TableHead>
                  <TableHead>{tt("alertSeverity")}</TableHead>
                  <TableHead>{tt("status")}</TableHead>
                  <TableHead className="w-[80px] text-end">{tt("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRowsSkeleton rows={3} columns={6} />
                ) : rules.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="p-0"><NoData /></TableCell>
                  </TableRow>
                ) : rules.map((rule) => {
                  const TypeIcon = rule.triggerType ? triggerIcons[rule.triggerType] : Zap;
                  return (
                    <TableRow key={rule.id}>
                      <SelectCell selection={selection} id={rule.id} label={rule.name} disabled={rule.state === "DELETING"} />
                      <TableCell>
                        <p className="font-medium">{rule.name}</p>
                        {rule.description && <p className="text-xs text-muted-foreground">{rule.description}</p>}
                        {rule.expression && <p className="text-xs text-muted-foreground font-mono mt-0.5" dir="ltr">{rule.expression}</p>}
                        {rule.state === "FAILED" && rule.lastError && (
                          <p className="text-xs text-destructive mt-0.5">{rule.lastError}</p>
                        )}
                      </TableCell>
                      <TableCell>
                        {rule.triggerType ? (
                          <div className="flex items-center gap-1.5">
                            <TypeIcon className="h-4 w-4 text-muted-foreground" />
                            <span>{tt(triggerLabelKeys[rule.triggerType])}</span>
                          </div>
                        ) : <span className="text-xs text-muted-foreground">{tt("noData")}</span>}
                      </TableCell>
                      <TableCell>
                        {rule.severity ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${severityDots[rule.severity]}`} />
                            {tt(`alert${rule.severity.charAt(0).toUpperCase() + rule.severity.slice(1)}`)}
                          </span>
                        ) : <span className="text-xs text-muted-foreground">{tt("noData")}</span>}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${stateDots[rule.state] ?? "bg-muted-foreground"}`} />
                          {stateLabelKeys[rule.state] ? tt(stateLabelKeys[rule.state]) : rule.state}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => setConfirmDelete([rule])}
                            disabled={rule.state === "DELETING"}
                            aria-label={tt("delete")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <AlertRuleWizard open={wizardOpen} onOpenChange={setWizardOpen} initialDeviceIds={[deviceId]} />

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => { if (!o) setConfirmDelete(null); }}>
        <AlertDialogContent dir={isRTL ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{tt("alertRuleDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tt("alertRuleDeleteDesc")}{" "}
              <span className="font-medium text-foreground">{confirmDelete ? namesOf(confirmDelete) : ""}</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tt("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={doDelete}
              disabled={deleteRule.isPending}
            >
              {tt("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
