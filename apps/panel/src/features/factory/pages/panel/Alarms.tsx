import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useGetWorkspaceAlarmRulesQuery, useGetWorkspaceAlarmsQuery } from "@paapeli/api";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/features/factory/components/ui/tabs";
import { Button } from "@/features/factory/components/ui/button";
import { AlertList } from "@/features/factory/components/alerts/AlertList";
import { AlertRulesList } from "@/features/factory/components/alerts/AlertRulesList";
import { AlertAnalytics } from "@/features/factory/components/alerts/AlertAnalytics";
import { EscalationPolicies } from "@/features/factory/components/alerts/EscalationPolicies";
import { NotificationChannels } from "@/features/factory/components/alerts/NotificationChannels";
import { PageHeader } from "@/features/factory/components/PageHeader";
import { UniformPage } from "@/features/factory/components/UniformPage";
import { BarChart3, Bell, Copy, Plus, Send, SlidersHorizontal, Users } from "lucide-react";
import { localizedPath } from "@/features/factory/lib/localizedPath";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { currentProductKey, currentSolution } from "@/features/factory/lib/product";
import { GreenhouseAlarmCenter } from "@/features/greenhouse/components/GreenhouseAlarmCenter";

/* Five tabs, each showing its own content at once. Channels say who is told the
 * moment an alarm is raised, escalation who is next if nobody responds.
 * Templates belong to the Rules tab.
 *
 * The old tab names still work as ?tab= values, so links that were sent or
 * bookmarked land where they should. */
const TABS = ["all", "rules", "analytics", "channels", "escalation"] as const;
type TabValue = (typeof TABS)[number];

/* Same query and page size the Rules tab uses, so the count on the tab and
   the list below it come from one request. */
const RULES_PAGE = 0;
const RULES_PAGE_SIZE = 100;

const tabTriggerClass =
  "gap-1.5 data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none data-[state=active]:bg-transparent rounded-none pb-2 px-0";

const Alarms = () => {
  const { t, language, formatNumber } = useLanguage();
  const tt = t as (k: string) => string;
  const navigate = useNavigate();
  const lp = (p: string) => localizedPath(p, language);
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<TabValue>("all");
  /* Whether the Rules tab is showing its templates, so a ?tab= link can open them. */
  const [rulesTemplates, setRulesTemplates] = useState(false);

  useEffect(() => {
    const param = searchParams.get("tab");
    if (!param) return;
    if (param === "settings") {
      setActiveTab("channels");
    } else if (param === "templates") {
      setActiveTab("rules");
      setRulesTemplates(true);
    } else if ((TABS as readonly string[]).includes(param)) {
      setActiveTab(param as TabValue);
    }
    const next = new URLSearchParams(searchParams);
    next.delete("tab");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const workspaceId = useWorkspaceId();
  const { data: rulesData } = useGetWorkspaceAlarmRulesQuery(
    workspaceId ?? "", currentProductKey(), RULES_PAGE, RULES_PAGE_SIZE,
  );
  const ruleCount = rulesData?.totalElements ?? rulesData?.data?.length ?? null;

  /* The title says how many of what the open tab lists, as the Devices page
     does. The same query the Alert Center reads, so it costs no request. */
  const { data: alarmsData } = useGetWorkspaceAlarmsQuery(workspaceId ?? "", currentProductKey());
  const header =
    activeTab === "all" ? { count: alarmsData?.length ?? null, unit: "alertAlarmsUnit" }
    : activeTab === "rules" ? { count: ruleCount, unit: "alertRulesUnit" }
    : { count: null, unit: "alertAlarmsUnit" };

  /* A template rides along as a query param so the rule form opens with the
     tag and comparison already set — picking one has to change something. */
  const goCreateRule = (templateId?: string) =>
    navigate(lp(`/alarms/rules/new${templateId ? `?template=${templateId}` : ""}`));
  const goCreateEscalation = () => navigate(lp("/alarms/escalation/new"));
  const goEditEscalation = (alarmRuleId: string) => navigate(lp(`/alarms/escalation/${alarmRuleId}/edit`));

  const goCreateChannel = () => navigate(lp("/alarms/channels/new"));
  const goEditChannel = (channelId: string) => navigate(lp(`/alarms/channels/${channelId}/edit`));

  /* Creating is the page's one primary action, so it sits in the header. */
  const showCreate = activeTab !== "analytics";
  const create =
    activeTab === "channels" ? { label: "alertCreateChannel", go: goCreateChannel }
    : activeTab === "escalation" ? { label: "alertCreateEscalation", go: goCreateEscalation }
    : { label: "alertCreateRule", go: () => goCreateRule() };

  return (
    <UniformPage>
      <PageHeader
        title={tt("alarms")}
        count={header.count}
        countLabel={tt(header.unit)}
        actions={
          showCreate ? (
            <>
              {activeTab === "rules" && !rulesTemplates && (
                <Button variant="outline" onClick={() => setRulesTemplates(true)} className="h-10 gap-2 rounded-md px-5">
                  <Copy className="h-4 w-4" />
                  {tt("alertTemplatesButton")}
                </Button>
              )}
              <Button onClick={create.go} className="h-10 gap-2 rounded-md bg-primary px-5 text-primary-foreground hover:bg-primary/90">
                <Plus className="h-4 w-4" />
                {tt(create.label)}
              </Button>
            </>
          ) : undefined
        }
      />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabValue)} className="space-y-4">
        <div className="overflow-x-auto">
          <TabsList className="inline-flex h-auto w-auto min-w-full gap-6 rounded-none border-b bg-transparent p-0 sm:min-w-0">
            <TabsTrigger value="all" className={tabTriggerClass}>
              <Bell className="h-3.5 w-3.5" />
              {tt("alertTabCenter")}
            </TabsTrigger>
            <TabsTrigger value="rules" className={tabTriggerClass}>
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {tt("alertTabRules")}
              {/* The count rides on the tab so the strip says how much is set
                  up without anyone having to open it. */}
              {ruleCount !== null && (
                <span className="ms-1 rounded-full bg-muted px-1.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                  {formatNumber(ruleCount)}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="analytics" className={tabTriggerClass}>
              <BarChart3 className="h-3.5 w-3.5" />
              {tt("alertTabAnalytics")}
            </TabsTrigger>
            <TabsTrigger value="channels" className={tabTriggerClass}>
              <Send className="h-3.5 w-3.5" />
              {tt("alertTabChannels")}
            </TabsTrigger>
            <TabsTrigger value="escalation" className={tabTriggerClass}>
              <Users className="h-3.5 w-3.5" />
              {tt("alertTabEscalation")}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="all">
          {currentSolution() === "SmartGreenhouse" ? (
            <GreenhouseAlarmCenter />
          ) : (
            <AlertList ruleCount={ruleCount} onViewRules={() => setActiveTab("rules")} />
          )}
        </TabsContent>

        <TabsContent value="rules">
          <AlertRulesList
            onCreateRule={goCreateRule}
            showTemplates={rulesTemplates}
            onShowTemplatesChange={setRulesTemplates}
          />
        </TabsContent>

        <TabsContent value="analytics"><AlertAnalytics /></TabsContent>

        <TabsContent value="channels">
          <NotificationChannels onCreateClick={goCreateChannel} onEditClick={goEditChannel} />
        </TabsContent>

        <TabsContent value="escalation">
          <EscalationPolicies onCreateClick={goCreateEscalation} onEditClick={goEditEscalation} />
        </TabsContent>
      </Tabs>
    </UniformPage>
  );
};

export default Alarms;
