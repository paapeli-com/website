import { useState } from "react";
import {
  useDeleteNotificationChannelMutation,
  useUpdateNotificationChannelMutation,
  type NotificationChannel,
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
import { Bell, Download, Mail, MessageSquare, Pencil, Power, PowerOff, Send, Trash2 } from "lucide-react";
import { csvCell } from "@/shared/lib/csv";
import { ListToolbar, type ActionItem } from "@/features/factory/components/panel/ListToolbar";
import { TableRowsSkeleton } from "@/features/factory/components/panel/DetailPageSkeleton";
import { usePageLoad } from "@/shared/hooks/usePageLoad";
import { LoadFailed } from "@/shared/components/LoadFailed";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { useToast } from "@/features/factory/hooks/use-toast";
import { SmsRulesNote } from "@/features/factory/components/alerts/SmsRulesNote";
import { methodLabel, useNotificationChannels } from "@/features/factory/components/alerts/channels";

const ICONS = { EMAIL: Mail, SMS: MessageSquare, IN_APP: Bell };
/** Names listed in a cell before the rest become a count. */
const NAMES_SHOWN = 3;

interface NotificationChannelsProps {
  onCreateClick: () => void;
  onEditClick: (channelId: string) => void;
}

/* Who is told the moment an alarm is raised, and how: by email, by text or in
   the panel. One row per channel, in the Devices page's table. */
export const NotificationChannels = ({ onCreateClick, onEditClick }: NotificationChannelsProps) => {
  const { t, isRTL, formatNumber } = useLanguage();
  const tt = t as (k: string) => string;
  const { toast } = useToast();
  const { workspaceId, productKey, channels, rules, nameOf, asRequest, loading, failed, unavailable, fetching, refetch } =
    useNotificationChannels(tt("you"));
  const pageLoad = usePageLoad({ loading, failed, onRetry: refetch });

  const [search, setSearch] = useState("");
  const shown = channels.filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()));

  const updateChannel = useUpdateNotificationChannelMutation();
  const deleteChannel = useDeleteNotificationChannelMutation();
  const [confirmDelete, setConfirmDelete] = useState<NotificationChannel[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // Only what the search still shows, never a row ticked earlier and since hidden.
  const picked = shown.filter((c) => selected.includes(c.id));

  const namesOf = (list: NotificationChannel[]) =>
    list.length === 1 ? list[0].name : `${formatNumber(list.length)} ${tt("alertChannelsUnit")}`;

  /* One request a channel, and one refusal does not stop the others. What
     failed stays ticked, ready to be tried again. */
  const runEach = async (
    targets: NotificationChannel[], call: (c: NotificationChannel) => Promise<unknown>, done: string, failure: string,
  ) => {
    if (!workspaceId || busy || targets.length === 0) return;
    setBusy(true);
    const results = await Promise.allSettled(targets.map(call));
    setBusy(false);
    const failedRows = targets.filter((_, i) => results[i].status === "rejected");
    setSelected((prev) => prev.filter((id) => !targets.some((c) => c.id === id) || failedRows.some((c) => c.id === id)));
    if (failedRows.length < targets.length) {
      toast({ title: tt(done), description: namesOf(targets.filter((c) => !failedRows.includes(c))) });
    }
    if (failedRows.length > 0) {
      const reason = results.find((r): r is PromiseRejectedResult => r.status === "rejected")?.reason;
      toast({ title: `${tt("error")}: ${namesOf(failedRows)}`, description: apiErrorMessage(reason, tt(failure)), variant: "destructive" });
    }
  };

  const setEnabled = (targets: NotificationChannel[], enabled: boolean) =>
    runEach(
      targets.filter((c) => c.enabled !== enabled),
      (c) => updateChannel.mutateAsync({ workspaceId: workspaceId!, productKey, channelId: c.id, ...asRequest(c), enabled }),
      "channelSaved", "channelSaveFailed",
    );

  const doDelete = () => {
    const targets = confirmDelete ?? [];
    setConfirmDelete(null);
    void runEach(
      targets,
      (c) => deleteChannel.mutateAsync({ workspaceId: workspaceId!, productKey, channelId: c.id }),
      "channelDeleted", "channelDeleteFailed",
    );
  };

  const recipients = (c: NotificationChannel) => c.recipientUserIds.map((id) => nameOf(id) ?? tt("escalationUnknownMember"));
  const ruleNames = (c: NotificationChannel) =>
    c.alarmRuleIds.length === 0
      ? [tt("channelAllRules")]
      : c.alarmRuleIds.map((id) => rules.find((r) => r.id === id)?.name ?? tt("channelUnknownRule"));
  const short = (names: string[]) => {
    const first = names.slice(0, NAMES_SHOWN).join(isRTL ? "، " : ", ");
    return names.length > NAMES_SHOWN
      ? `${first} ${tt("channelAndMore").replace("{n}", formatNumber(names.length - NAMES_SHOWN))}`
      : first;
  };

  const exportCsv = () => {
    const lines = picked.map((c) =>
      [c.name, c.type, c.enabled, recipients(c).join(" + "), ruleNames(c).join(" + ")].map(csvCell).join(","));
    const url = URL.createObjectURL(new Blob([["name,method,enabled,recipients,rules", ...lines].join("\n")], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url; a.download = `notification-channels-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const actionItems: ActionItem[] = [
    { key: "export", label: tt("export"), icon: Download, onSelect: exportCsv },
    { key: "enable", label: tt("escalationEnable"), icon: Power, disabled: busy || picked.every((c) => c.enabled), onSelect: () => void setEnabled(picked, true) },
    { key: "disable", label: tt("escalationDisable"), icon: PowerOff, disabled: busy || picked.every((c) => !c.enabled), onSelect: () => void setEnabled(picked, false) },
    { key: "delete", label: tt("delete"), icon: Trash2, destructive: true, disabled: busy, onSelect: () => setConfirmDelete(picked) },
  ];

  if (unavailable) return <p className="py-16 text-center text-sm text-muted-foreground">{tt("channelsUnavailable")}</p>;
  if (pageLoad.status === "failed") return <LoadFailed onRetry={pageLoad.retry} />;

  return (
    <div className="space-y-4" dir={isRTL ? "rtl" : "ltr"}>
      <p className="text-sm text-muted-foreground">{tt("channelsCardDesc")}</p>

      <Card>
        <CardContent className="pt-6">
          <ListToolbar
            search={{ value: search, onChange: setSearch, placeholder: tt("channelSearch") }}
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
                      <Checkbox
                        checked={shown.length > 0 && picked.length === shown.length}
                        onCheckedChange={(c) => setSelected(c ? shown.map((x) => x.id) : [])}
                        aria-label={tt("selectAll")}
                      />
                    </div>
                  </TableHead>
                  <TableHead>{tt("name")}</TableHead>
                  <TableHead>{tt("escalationChannel")}</TableHead>
                  <TableHead>{tt("channelRecipients")}</TableHead>
                  <TableHead>{tt("channelRules")}</TableHead>
                  <TableHead>{tt("enabled")}</TableHead>
                  <TableHead className="text-end">{tt("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageLoad.status === "loading" && <TableRowsSkeleton rows={4} columns={7} />}
                {pageLoad.status === "ready" && shown.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7}>
                      {channels.length === 0
                        ? <AddFirst icon={Send} label={tt("addYourFirstChannel")} onAction={onCreateClick} />
                        : <p className="py-12 text-center text-muted-foreground">{tt("noResults")}</p>}
                    </TableCell>
                  </TableRow>
                )}
                {pageLoad.status === "ready" && shown.map((c) => {
                  const Icon = ICONS[c.type] ?? Bell;
                  return (
                    <TableRow key={c.id} className="hover:bg-muted/30">
                      <TableCell className="text-center">
                        <div className="flex justify-center">
                          <Checkbox
                            checked={selected.includes(c.id)}
                            onCheckedChange={(on) => setSelected((prev) => (on ? [...prev, c.id] : prev.filter((x) => x !== c.id)))}
                            aria-label={c.name}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="font-medium"><bdi>{c.name}</bdi></TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <Icon className="h-4 w-4 text-muted-foreground" />
                          {tt(methodLabel(c.type))}
                        </span>
                      </TableCell>
                      <TableCell>{short(recipients(c))}</TableCell>
                      <TableCell>{short(ruleNames(c))}</TableCell>
                      <TableCell>
                        <Switch
                          checked={c.enabled}
                          onCheckedChange={(on) => void setEnabled([c], on)}
                          disabled={busy}
                          aria-label={`${tt("enabled")}: ${c.name}`}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => onEditClick(c.id)}>
                            <Pencil className="h-3.5 w-3.5" /> {tt("edit")}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive"
                            onClick={() => setConfirmDelete([c])}
                            disabled={busy}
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
        </CardContent>
      </Card>

      {channels.some((c) => c.type === "SMS") && <SmsRulesNote />}

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => { if (!o) setConfirmDelete(null); }}>
        <AlertDialogContent dir={isRTL ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{tt("channelDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tt("channelDeleteDesc")}{" "}
              <span className="font-medium text-foreground">{confirmDelete ? namesOf(confirmDelete) : ""}</span>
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
