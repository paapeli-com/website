import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { usePutEscalationChainMutation, type EscalationActionType } from "@paapeli/api";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { Button } from "@/features/factory/components/ui/button";
import { Card, CardContent } from "@/features/factory/components/ui/card";
import { Input } from "@/features/factory/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/features/factory/components/ui/select";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/features/factory/components/ui/breadcrumb";
import { HomeCrumb } from "@/shell/HomeCrumb";
import { FieldLabel } from "@/features/factory/components/FieldLabel";
import { UniformPage } from "@/features/factory/components/UniformPage";
import { SmsRulesNote } from "@/features/factory/components/alerts/SmsRulesNote";
import { useEscalationChains, useEscalationMembers } from "@/features/factory/components/alerts/escalation";
import { useToast } from "@/features/factory/hooks/use-toast";
import { localizedPath } from "@/features/factory/lib/localizedPath";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { LoadFailed } from "@/shared/components/LoadFailed";
import { LoadingSpinner } from "@/shared/components/LoadingSpinner";

type Action = { actionType: EscalationActionType; userId: string };
/** One step: whom to tell, how, and how long to wait before telling them. */
type Step = {
  key: number;
  userId: string;
  channel: EscalationActionType;
  /** "" while the field is cleared mid-edit; saved as 0. */
  minutes: number | "";
  /** Others the saved step also tells; the form shows one and keeps the rest. */
  rest: Action[];
};

/* Phone calls are not offered: nothing places them, and the gateway refuses a
   new chain with one. A saved step that still says CALL opens as in-app. */
const offered = (type: EscalationActionType | undefined): EscalationActionType => (type === "SMS" ? "SMS" : "IN_APP");

/** The waiting time's ceiling: a day, so a slip of the hand cannot silence a step. */
const MAX_MINUTES = 1440;

let stepKey = 0;

/** Creates a rule's escalation, or edits one at /alarms/escalation/:alarmRuleId/edit. */
const EscalationForm = () => {
  const { t, language, formatNumber } = useLanguage();
  const tt = t as (k: string) => string;
  const { toast } = useToast();
  const navigate = useNavigate();
  const goBack = () => navigate(localizedPath("/alarms?tab=escalation", language));
  const { alarmRuleId: editId } = useParams<{ alarmRuleId?: string }>();
  const title = tt(editId ? "escalationEdit" : "alertCreateEscalation");

  const { workspaceId, productKey, rules, loading, failed, refetch } = useEscalationChains();
  const { me, members, nameOf } = useEscalationMembers(tt("you"));
  const putChain = usePutEscalationChainMutation();

  const newStep = (minutes: number): Step => ({ key: stepKey++, userId: me, channel: "IN_APP", minutes, rest: [] });
  const [ruleId, setRuleId] = useState(editId ?? "");
  const [steps, setSteps] = useState<Step[]>(() => [newStep(0)]);
  const editing = editId ? rules.find((r) => r.id === editId) : undefined;

  // Seeded once, so a later refetch does not overwrite what has been typed.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || !editing?.chain) return;
    seeded.current = true;
    setSteps(editing.chain.steps.map((s) => ({
      key: stepKey++,
      userId: s.actions[0]?.userId ?? me,
      channel: offered(s.actions[0]?.actionType),
      minutes: Math.round(s.delaySeconds / 60),
      rest: s.actions.slice(1).map((a) => ({ actionType: offered(a.actionType), userId: a.userId })),
    })));
  }, [editing, me]);

  const update = (key: number, change: Partial<Step>) =>
    setSteps((prev) => prev.map((s) => (s.key === key ? { ...s, ...change } : s)));

  // Saving replaces a chain whole, so a rule that already has one is edited, not offered again.
  const choices = editId ? rules.filter((r) => r.id === editId) : rules.filter((r) => !r.chain);
  const ready = !!ruleId && steps.length > 0 && steps.every((s) => s.userId) && !putChain.isPending;

  const save = () => {
    if (!workspaceId || !ready) return;
    putChain.mutate(
      {
        workspaceId, productKey, alarmRuleId: ruleId,
        // Editing a switched-off escalation leaves it off.
        enabled: editing?.chain?.enabled ?? true,
        steps: steps.map((s) => ({
          delaySeconds: (s.minutes || 0) * 60,
          actions: [{ actionType: s.channel, userId: s.userId }, ...s.rest],
        })),
      },
      {
        onSuccess: () => {
          toast({ title: tt("escalationUpdated"), description: rules.find((r) => r.id === ruleId)?.name });
          goBack();
        },
        onError: (e) => toast({ title: tt("error"), description: apiErrorMessage(e, tt("escalationSaveFailed")), variant: "destructive" }),
      },
    );
  };

  const missing = !!editId && !loading && !failed && !editing?.chain;

  return (
    <UniformPage>
      <Breadcrumb className="mb-3">
        <BreadcrumbList>
          <HomeCrumb />
          <BreadcrumbItem>
            <BreadcrumbLink onClick={() => navigate(localizedPath("/alarms", language))} className="cursor-pointer">{tt("alarms")}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink onClick={goBack} className="cursor-pointer">{tt("alertTabEscalation")}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{title}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mb-4">
        <h1 className="text-lg font-bold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{tt("escalationFormDesc")}</p>
      </div>

      {failed ? (
        <LoadFailed onRetry={refetch} />
      ) : loading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : missing ? (
        <p className="py-12 text-center text-sm text-muted-foreground">{tt("escalationNotFound")}</p>
      ) : (
        <>
          <Card>
            <CardContent className="space-y-5 pt-6">
              <div className="max-w-md">
                <FieldLabel required>{tt("alertRule")}</FieldLabel>
                <Select value={ruleId} onValueChange={setRuleId} disabled={!!editId || choices.length === 0}>
                  <SelectTrigger>
                    <SelectValue placeholder={tt(choices.length === 0 ? "escalationNoActiveRules" : "escalationSelectRule")} />
                  </SelectTrigger>
                  <SelectContent>
                    {choices.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-semibold text-foreground">{tt("alertEscalationSteps")}</div>
                {steps.map((s, i) => (
                  <div key={s.key} className="rounded-lg border p-3">
                    <div className="mb-2 flex h-8 items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">
                        {tt("escalationStepN").replace("{n}", formatNumber(i + 1))}
                      </span>
                      {steps.length > 1 && (
                        <Button
                          variant="ghost" size="icon" aria-label={tt("delete")}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => setSteps((prev) => prev.filter((x) => x.key !== s.key))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <FieldLabel required>{tt("escalationUserId")}</FieldLabel>
                        <Select value={s.userId} onValueChange={(userId) => update(s.key, { userId })}>
                          <SelectTrigger><SelectValue placeholder={tt("escalationSelectMember")} /></SelectTrigger>
                          <SelectContent>
                            {members.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                            {/* A saved step can name someone who has left; keep them visible until replaced. */}
                            {s.userId && !nameOf(s.userId) && (
                              <SelectItem value={s.userId}>{tt("escalationUnknownMember")}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <FieldLabel required>{tt("escalationChannel")}</FieldLabel>
                        <Select value={s.channel} onValueChange={(v) => update(s.key, { channel: v as EscalationActionType })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="IN_APP">{tt("escalationChannelInApp")}</SelectItem>
                            <SelectItem value="SMS">{tt("escalationChannelSms")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <FieldLabel>{tt("escalationWait")}</FieldLabel>
                        <Input
                          type="number" min={0} max={MAX_MINUTES} value={s.minutes}
                          onChange={(e) => update(s.key, {
                            minutes: e.target.value === "" ? "" : Math.min(MAX_MINUTES, Math.max(0, parseInt(e.target.value, 10) || 0)),
                          })}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <Button variant="outline" className="h-9 gap-2" onClick={() => setSteps((prev) => [...prev, newStep(15)])}>
                  <Plus className="h-4 w-4" /> {tt("escalationAddStep")}
                </Button>
              </div>

              {/* The rules a text is held to, shown as soon as a step uses one. */}
              {steps.some((s) => s.channel === "SMS") && <SmsRulesNote />}
            </CardContent>
          </Card>

          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" className="h-10 px-5" onClick={goBack}>{tt("cancel")}</Button>
            <Button className="h-10 px-5" onClick={save} disabled={!ready}>{tt("save")}</Button>
          </div>
        </>
      )}
    </UniformPage>
  );
};

export default EscalationForm;
