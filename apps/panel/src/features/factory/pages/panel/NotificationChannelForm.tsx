import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  useCreateNotificationChannelMutation,
  useUpdateNotificationChannelMutation,
  type NotificationChannelType,
} from "@paapeli/api";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { Button } from "@/features/factory/components/ui/button";
import { Card, CardContent } from "@/features/factory/components/ui/card";
import { Checkbox } from "@/features/factory/components/ui/checkbox";
import { Input } from "@/features/factory/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/features/factory/components/ui/select";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/features/factory/components/ui/breadcrumb";
import { HomeCrumb } from "@/shell/HomeCrumb";
import { FieldLabel } from "@/features/factory/components/FieldLabel";
import { UniformPage } from "@/features/factory/components/UniformPage";
import { SmsRulesNote } from "@/features/factory/components/alerts/SmsRulesNote";
import { methodLabel, useNotificationChannels } from "@/features/factory/components/alerts/channels";
import { useToast } from "@/features/factory/hooks/use-toast";
import { localizedPath } from "@/features/factory/lib/localizedPath";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { LoadFailed } from "@/shared/components/LoadFailed";
import { LoadingSpinner } from "@/shared/components/LoadingSpinner";

const TYPES: NotificationChannelType[] = ["EMAIL", "SMS", "IN_APP"];
const HINTS: Record<NotificationChannelType, string> = {
  EMAIL: "channelEmailHint",
  SMS: "channelSmsHint",
  IN_APP: "channelInAppHint",
};
/** The API's own limits. */
const MAX_NAME = 100;
const MAX_RECIPIENTS = 50;

const toggled = (list: string[], id: string, on: boolean) => (on ? [...list, id] : list.filter((x) => x !== id));

/** Creates a notification channel, or edits one at /alarms/channels/:channelId/edit. */
const NotificationChannelForm = () => {
  const { t, language } = useLanguage();
  const tt = t as (k: string) => string;
  const { toast } = useToast();
  const navigate = useNavigate();
  const goBack = () => navigate(localizedPath("/alarms?tab=channels", language));
  const { channelId } = useParams<{ channelId?: string }>();
  const title = tt(channelId ? "channelEdit" : "alertCreateChannel");

  const { workspaceId, productKey, channels, rules, me, members, nameOf, loading, failed, unavailable, refetch } =
    useNotificationChannels(tt("you"));
  const createChannel = useCreateNotificationChannelMutation();
  const updateChannel = useUpdateNotificationChannelMutation();
  const pending = createChannel.isPending || updateChannel.isPending;

  const [name, setName] = useState("");
  const [type, setType] = useState<NotificationChannelType>("EMAIL");
  const [recipients, setRecipients] = useState<string[]>(() => (me ? [me] : []));
  const [everyRule, setEveryRule] = useState(true);
  const [ruleIds, setRuleIds] = useState<string[]>([]);
  const editing = channelId ? channels.find((c) => c.id === channelId) : undefined;

  /* Seeded once, so a later refetch does not overwrite what has been typed. A
     member who has left or a rule that was deleted is not offered again: the
     API would refuse the channel over it. */
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || loading || !editing) return;
    seeded.current = true;
    setName(editing.name);
    setType(editing.type);
    setRecipients(editing.recipientUserIds.filter((id) => nameOf(id)));
    setEveryRule(editing.alarmRuleIds.length === 0);
    setRuleIds(editing.alarmRuleIds.filter((id) => rules.some((r) => r.id === id)));
  }, [editing, loading, nameOf, rules]);

  const ready =
    !!name.trim() && recipients.length > 0 && recipients.length <= MAX_RECIPIENTS && (everyRule || ruleIds.length > 0) && !pending;

  const save = () => {
    if (!workspaceId || !ready) return;
    const body = {
      workspaceId, productKey,
      name: name.trim(),
      type,
      // Editing a switched-off channel leaves it off.
      enabled: editing?.enabled ?? true,
      recipientUserIds: recipients,
      alarmRuleIds: everyRule ? [] : ruleIds,
      language,
    };
    const done = {
      onSuccess: () => {
        toast({ title: tt("channelSaved"), description: body.name });
        goBack();
      },
      onError: (e: unknown) =>
        toast({ title: tt("error"), description: apiErrorMessage(e, tt("channelSaveFailed")), variant: "destructive" }),
    };
    if (channelId) updateChannel.mutate({ ...body, channelId }, done);
    else createChannel.mutate(body, done);
  };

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
            <BreadcrumbLink onClick={goBack} className="cursor-pointer">{tt("alertTabChannels")}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{title}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mb-4">
        <h1 className="text-lg font-bold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{tt("channelFormDesc")}</p>
      </div>

      {unavailable ? (
        <p className="py-12 text-center text-sm text-muted-foreground">{tt("channelsUnavailable")}</p>
      ) : failed ? (
        <LoadFailed onRetry={refetch} />
      ) : loading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : channelId && !editing ? (
        <p className="py-12 text-center text-sm text-muted-foreground">{tt("channelNotFound")}</p>
      ) : (
        <>
          <Card>
            <CardContent className="space-y-5 pt-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <FieldLabel required>{tt("name")}</FieldLabel>
                  <Input className="text-sm" value={name} maxLength={MAX_NAME} placeholder={tt("channelNamePlaceholder")} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <FieldLabel required>{tt("escalationChannel")}</FieldLabel>
                  <Select value={type} onValueChange={(v) => setType(v as NotificationChannelType)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TYPES.map((x) => <SelectItem key={x} value={x}>{tt(methodLabel(x))}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <p className="mt-1.5 text-xs text-muted-foreground">{tt(HINTS[type])}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <FieldLabel required>{tt("channelRecipients")}</FieldLabel>
                  <PickList
                    items={members}
                    picked={recipients}
                    onToggle={(id, on) => setRecipients((prev) => toggled(prev, id, on))}
                  />
                </div>
                <div>
                  <FieldLabel required>{tt("channelRules")}</FieldLabel>
                  <Select value={everyRule ? "all" : "some"} onValueChange={(v) => setEveryRule(v === "all")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{tt("channelAllRules")}</SelectItem>
                      <SelectItem value="some" disabled={rules.length === 0}>{tt("channelSomeRules")}</SelectItem>
                    </SelectContent>
                  </Select>
                  {!everyRule && (
                    <div className="mt-2">
                      <PickList
                        items={rules}
                        picked={ruleIds}
                        onToggle={(id, on) => setRuleIds((prev) => toggled(prev, id, on))}
                      />
                    </div>
                  )}
                </div>
              </div>

              {type === "SMS" && <SmsRulesNote />}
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

/** A scrolling list to tick from, for members and for alarm rules. */
const PickList = ({ items, picked, onToggle }: {
  items: { id: string; name: string }[];
  picked: string[];
  onToggle: (id: string, on: boolean) => void;
}) => (
  <div className="max-h-56 divide-y overflow-y-auto rounded-md border">
    {items.map((item) => (
      <label key={item.id} className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/40">
        <Checkbox checked={picked.includes(item.id)} onCheckedChange={(on) => onToggle(item.id, on === true)} />
        <bdi className="min-w-0 truncate">{item.name}</bdi>
      </label>
    ))}
  </div>
);

export default NotificationChannelForm;
