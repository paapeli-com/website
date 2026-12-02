import { useState } from "react";
import {
  useDeleteEscalationChainMutation,
  usePutEscalationChainMutation,
  type AlarmEscalationChain,
} from "@paapeli/api";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { Card, CardContent } from "@/features/factory/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/features/factory/components/ui/table";
import { AddFirst } from "@/features/factory/components/AddFirst";
import { Button } from "@/features/factory/components/ui/button";
import { Checkbox } from "@/features/factory/components/ui/checkbox";
import { Switch } from "@/features/factory/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/features/factory/components/ui/alert-dialog";
import { Download, Pencil, Power, PowerOff, Trash2, Users } from "lucide-react";
import { csvCell } from "@/shared/lib/csv";
import { ListToolbar, type ActionItem } from "@/features/factory/components/panel/ListToolbar";
import { TableRowsSkeleton } from "@/features/factory/components/panel/DetailPageSkeleton";
import { usePageLoad } from "@/shared/hooks/usePageLoad";
import { LoadFailed } from "@/shared/components/LoadFailed";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { useToast } from "@/features/factory/hooks/use-toast";
import { SmsRulesNote } from "@/features/factory/components/alerts/SmsRulesNote";
import { useEscalationChains, useEscalationMembers } from "@/features/factory/components/alerts/escalation";

type Row = { id: string; name: string; chain: AlarmEscalationChain };

interface EscalationPoliciesProps {
  onCreateClick: () => void;
  /** Opens the edit form for the chain of this alarm rule. */
  onEditClick: (alarmRuleId: string) => void;
}

/* Who is told when a rule raises an alarm, and after how long: one row per
   alarm rule that has an escalation, in the Devices page's table. */
export const EscalationPolicies = ({ onCreateClick, onEditClick }: EscalationPoliciesProps) => {
  const { t, isRTL, formatNumber } = useLanguage();
  const tt = t as (k: string) => string;
  const { toast } = useToast();
  const { workspaceId, productKey, rules, loading, failed, fetching, refetch } = useEscalationChains();
  const { nameOf } = useEscalationMembers(tt("you"));
  const pageLoad = usePageLoad({ loading, failed, onRetry: refetch });

  const [search, setSearch] = useState("");
  const rows = rules.filter((r): r is Row => !!r.chain);
  const shown = rows.filter((r) => r.name.toLowerCase().includes(search.trim().toLowerCase()));

  const putChain = usePutEscalationChainMutation();
  const deleteChain = useDeleteEscalationChainMutation();
  const [confirmDelete, setConfirmDelete] = useState<Row[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // Only what the search still shows, never a row ticked earlier and since hidden.
  const picked = shown.filter((r) => selected.includes(r.id));

  /* One request a rule, and one refusal does not stop the others. What failed
     stays ticked, ready to be tried again. */
  const runEach = async (targets: Row[], call: (row: Row) => Promise<unknown>, done: string, failure: string) => {
    if (!workspaceId || busy || targets.length === 0) return;
    setBusy(true);
    const results = await Promise.allSettled(targets.map(call));
    setBusy(false);
    const failedRows = targets.filter((_, i) => results[i].status === "rejected");
    const names = (list: Row[]) => (list.length === 1 ? list[0].name : `${formatNumber(list.length)} ${tt("alertRulesUnit")}`);
    setSelected((prev) => prev.filter((id) => !targets.some((r) => r.id === id) || failedRows.some((r) => r.id === id)));
    if (failedRows.length < targets.length) {
      toast({ title: tt(done), description: names(targets.filter((r) => !failedRows.includes(r))) });
    }
    if (failedRows.length > 0) {
      const reason = results.find((r): r is PromiseRejectedResult => r.status === "rejected")?.reason;
      toast({ title: `${tt("error")}: ${names(failedRows)}`, description: apiErrorMessage(reason, tt(failure)), variant: "destructive" });
    }
  };

  /* The API replaces a chain whole, so turning one off sends its steps back as they are. */
  const setEnabled = (targets: Row[], enabled: boolean) =>
    runEach(
      targets.filter((r) => r.chain.enabled !== enabled),
      (row) => putChain.mutateAsync({
        workspaceId: workspaceId!, productKey, alarmRuleId: row.id, enabled,
        steps: row.chain.steps.map((s) => ({
          delaySeconds: s.delaySeconds,
          actions: s.actions.map((a) => ({ actionType: a.actionType, userId: a.userId })),
        })),
      }),
      "escalationUpdated", "escalationSaveFailed",
    );

  const doDelete = () => {
    const targets = confirmDelete ?? [];
    setConfirmDelete(null);
    void runEach(targets, (row) => deleteChain.mutateAsync({ workspaceId: workspaceId!, productKey, alarmRuleId: row.id }), "escalationDeleted", "escalationDeleteFailed");
  };

  const exportCsv = () => {
    const lines = picked.map((r) => [
      r.name,
      r.chain.enabled,
      r.chain.steps.map((s) => `${Math.round(s.delaySeconds / 60)} min: ${s.actions.map((a) => `${nameOf(a.userId) ?? a.userId} ${a.actionType}`).join(" + ")}`).join(" > "),
    ].map(csvCell).join(","));
    const url = URL.createObjectURL(new Blob([["rule,enabled,steps", ...lines].join("\n")], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url; a.download = `escalations-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const actionItems: ActionItem[] = [
    { key: "export", label: tt("export"), icon: Download, onSelect: exportCsv },
    { key: "enable", label: tt("escalationEnable"), icon: Power, disabled: busy || picked.every((r) => r.chain.enabled), onSelect: () => void setEnabled(picked, true) },
    { key: "disable", label: tt("escalationDisable"), icon: PowerOff, disabled: busy || picked.every((r) => !r.chain.enabled), onSelect: () => void setEnabled(picked, false) },
    { key: "delete", label: tt("delete"), icon: Trash2, destructive: true, disabled: busy, onSelect: () => setConfirmDelete(picked) },
  ];

  const channel = (type: string) =>
    tt(type === "SMS" ? "escalationChannelSms" : type === "CALL" ? "escalationChannelCall" : "escalationChannelInApp");

  if (pageLoad.status === "failed") return <LoadFailed onRetry={pageLoad.retry} />;

  return (
    <div className="space-y-4" dir={isRTL ? "rtl" : "ltr"}>
      <p className="text-sm text-muted-foreground">{tt("alertEscalationCardDesc")}</p>

      <Card>
        <CardContent className="pt-6">
          <ListToolbar
            search={{ value: search, onChange: setSearch, placeholder: tt("escalationSearch") }}
            onRefresh={refetch}
            isRefreshing={fetching && !loading}
            actions={actionItems}
            selectionCount={picked.length}
          />
          <div className="rounded-lg border overflow-hidden text-sm [&_th]:text-xs [&_td]:text-sm [&_th]:h-10 [&_td]:p-3">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-[44px] text-center">
                    <div className="flex justify-center">
                      <Checkbox checked={shown.length > 0 && picked.length === shown.length} onCheckedChange={(c) => setSelected(c ? shown.map((r) => r.id) : [])} />
                    </div>
                  </TableHead>
                  <TableHead>{tt("alertRule")}</TableHead>
                  <TableHead>{tt("alertEscalationSteps")}</TableHead>
                  <TableHead>{tt("enabled")}</TableHead>
                  <TableHead className="text-end">{tt("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageLoad.status === "loading" && <TableRowsSkeleton rows={4} columns={5} />}
                {pageLoad.status === "ready" && shown.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5}>
                      {rows.length === 0
                        ? <AddFirst icon={Users} label={tt("addYourFirstEscalation")} onAction={onCreateClick} />
                        : <p className="py-12 text-center text-muted-foreground">{tt("noResults")}</p>}
                    </TableCell>
                  </TableRow>
                )}
                {pageLoad.status === "ready" && shown.map((row) => (
                  <TableRow key={row.id} className="hover:bg-muted/30">
                    <TableCell className="text-center">
                    <div className="flex justify-center">
                      <Checkbox checked={selected.includes(row.id)} onCheckedChange={(c) => setSelected((prev) => (c ? [...prev, row.id] : prev.filter((x) => x !== row.id)))} />
                    </div>
                    </TableCell>
                    <TableCell className="font-medium"><bdi>{row.name}</bdi></TableCell>
                    <TableCell>
                      <ol className="space-y-1">
                        {row.chain.steps.map((step, i) => (
                          <li key={step.id ?? i} className="flex flex-wrap items-center gap-x-1.5">
                            <span className="text-muted-foreground">{formatNumber(i + 1)}.</span>
                            <span>
                              {step.actions.map((a) => `${nameOf(a.userId) ?? tt("escalationUnknownMember")} · ${channel(a.actionType)}`).join(isRTL ? "، " : ", ")}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {step.delaySeconds > 0
                                ? tt("escalationAfter").replace("{n}", formatNumber(Math.round(step.delaySeconds / 60)))
                                : tt("escalationAtOnce")}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={row.chain.enabled}
                        onCheckedChange={(on) => void setEnabled([row], on)}
                        disabled={busy}
                        aria-label={`${tt("enabled")}: ${row.name}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => onEditClick(row.id)}>
                          <Pencil className="h-3.5 w-3.5" /> {tt("edit")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive"
                          onClick={() => setConfirmDelete([row])}
                          disabled={busy}
                          aria-label={tt("delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <SmsRulesNote />

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => { if (!o) setConfirmDelete(null); }}>
        <AlertDialogContent dir={isRTL ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{tt("escalationDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tt("escalationDeleteDesc")}{" "}
              <span className="font-medium text-foreground">{confirmDelete?.length === 1
                  ? confirmDelete[0].name
                  : confirmDelete ? `${formatNumber(confirmDelete.length)} ${tt("alertRulesUnit")}` : ""}</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tt("cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={doDelete}>
              {tt("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
