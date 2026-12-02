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
import { Switch } from "@/features/factory/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/features/factory/components/ui/alert-dialog";
import { Pencil, Trash2, Users } from "lucide-react";
import { ListToolbar } from "@/features/factory/components/panel/ListToolbar";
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
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);

  const failedToast = (error: unknown, fallback: string) =>
    toast({ title: tt("error"), description: apiErrorMessage(error, tt(fallback)), variant: "destructive" });

  /* The API replaces a chain whole, so turning one off sends its steps back as they are. */
  const toggle = (row: Row, enabled: boolean) => {
    if (!workspaceId) return;
    putChain.mutate(
      {
        workspaceId, productKey, alarmRuleId: row.id, enabled,
        steps: row.chain.steps.map((s) => ({
          delaySeconds: s.delaySeconds,
          actions: s.actions.map((a) => ({ actionType: a.actionType, userId: a.userId })),
        })),
      },
      {
        onSuccess: () => toast({ title: tt("escalationUpdated"), description: row.name }),
        onError: (e) => failedToast(e, "escalationSaveFailed"),
      },
    );
  };

  const doDelete = () => {
    if (!confirmDelete || !workspaceId) return;
    const row = confirmDelete;
    setConfirmDelete(null);
    deleteChain.mutate(
      { workspaceId, productKey, alarmRuleId: row.id },
      {
        onSuccess: () => toast({ title: tt("escalationDeleted"), description: row.name }),
        onError: (e) => failedToast(e, "escalationDeleteFailed"),
      },
    );
  };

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
          />
          <div className="rounded-lg border overflow-hidden text-sm [&_th]:text-xs [&_td]:text-sm [&_th]:h-10 [&_td]:p-3">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>{tt("alertRule")}</TableHead>
                  <TableHead>{tt("alertEscalationSteps")}</TableHead>
                  <TableHead>{tt("enabled")}</TableHead>
                  <TableHead className="text-end">{tt("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageLoad.status === "loading" && <TableRowsSkeleton rows={4} columns={4} />}
                {pageLoad.status === "ready" && shown.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={4}>
                      {rows.length === 0
                        ? <AddFirst icon={Users} label={tt("addYourFirstEscalation")} onAction={onCreateClick} />
                        : <p className="py-12 text-center text-muted-foreground">{tt("noResults")}</p>}
                    </TableCell>
                  </TableRow>
                )}
                {pageLoad.status === "ready" && shown.map((row) => (
                  <TableRow key={row.id} className="hover:bg-muted/30">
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
                        onCheckedChange={(on) => toggle(row, on)}
                        disabled={putChain.isPending}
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
                          onClick={() => setConfirmDelete(row)}
                          disabled={deleteChain.isPending}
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
              <span className="font-medium text-foreground">{confirmDelete?.name ?? ""}</span>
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
