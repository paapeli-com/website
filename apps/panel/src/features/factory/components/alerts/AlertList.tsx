import { csvCell } from "@/shared/lib/csv";
import { useListWorkspaceMembersQuery } from "@paapeli/api";
import { alarmRuleName } from "@/features/factory/i18n/solutionText";
import { useEffect, useMemo, useState } from "react";
import { formatDateTime } from "@/shared/lib/formatDate";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { LocationCell } from "@/features/factory/components/panel/LocationCell";
import { Badge } from "@/features/factory/components/ui/badge";
import { Button } from "@/features/factory/components/ui/button";
import { Input } from "@/features/factory/components/ui/input";
import { Checkbox } from "@/features/factory/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/features/factory/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/features/factory/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/features/factory/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/features/factory/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/features/factory/components/ui/dropdown-menu";
import {
  Search, Bell, BellOff, AlertOctagon, Users, Zap, User, Clock,
  Bookmark, Archive, CheckCircle2, MoreHorizontal, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Eye,
  CircleDot, ListFilter, Download, Pencil, UserPlus, Trash2, ArrowRight,
  ClipboardList,
} from "lucide-react";
import { ListToolbar, type ActionItem, type FilterField, type SortOption } from "@/features/factory/components/panel/ListToolbar";
import { Card, CardContent } from "@/features/factory/components/ui/card";
import { AddFirst } from "@/features/factory/components/AddFirst";
import { useNavigate } from "react-router-dom";
import { localizedPath } from "@/features/factory/lib/localizedPath";
import {
  findWorkOrderOfAlarm,
  useAlarmWorkOrders,
  type WorkOrderPriority,
} from "@/features/factory/hooks/useWorkOrders";
import { SmartPagination } from "@/features/factory/components/SmartPagination";
import type { Alert, AlertSeverity, AlertStatus } from "@/features/factory/types/alerts";
import { cn } from "@/shared/lib/utils";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { queryLoad, usePageLoad } from "@/shared/hooks/usePageLoad";
import { LoadFailed } from "@/shared/components/LoadFailed";
import { LoadingOverlay } from "@/shared/components/LoadingOverlay";
import { KpiSection } from "@/features/factory/components/panel/KpiSection";
import { useGetWorkspaceAlarmsQuery, type WorkspaceAlarmItem } from "@paapeli/api";
import { alarmStateOf } from "@/shared/lib/alarmStatus";
import { useAlarmActions, type AlarmAction, type BulkAlarmAction } from "@/shared/hooks/useAlarmActions";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/features/factory/components/ui/alert-dialog";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { currentProductKey } from "@/features/factory/lib/product";
import { useToast } from "@/features/factory/hooks/use-toast";
import { TableRowsSkeleton } from "@/features/factory/components/panel/DetailPageSkeleton";
import { useAssetLocations } from "@/features/factory/hooks/useAssetLocations";
import { apiSeverityToUi } from "./alarmRuleMapping";

const severityBadge: Record<AlertSeverity, string> = {
  critical: "bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30",
  high: "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-400 dark:border-yellow-500/30",
  low: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30",
};

const severityBar: Record<AlertSeverity, string> = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-yellow-500",
  low: "bg-blue-500",
};

const severityDot: Record<AlertSeverity, string> = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-yellow-500",
  low: "bg-blue-500",
};

const statusDot: Record<AlertStatus, string> = {
  active: "bg-red-500",
  acknowledged: "bg-blue-500",
  resolved: "bg-emerald-500",
  suppressed: "bg-muted-foreground",
  escalated: "bg-purple-500",
  archived: "bg-muted-foreground",
};

const statusLabel = (s: AlertStatus, tt: (k: string) => string): string => {
  const map: Record<AlertStatus, string> = {
    active: tt("alertStatusActive"),
    acknowledged: tt("alertStatusAcknowledged"),
    resolved: tt("alertStatusCleared"),
    suppressed: tt("alertStatusSuppressed"),
    escalated: tt("alertStatusEscalated"),
    archived: tt("alertStatusArchived"),
  };
  return map[s];
};

/* The panel-wide alarm state, in this list's vocabulary, where a cleared
   alarm is "resolved". */
const toStatus = (raw: string): AlertStatus => {
  const state = alarmStateOf(raw);
  return state === "cleared" ? "resolved" : state;
};

/* "53 days 2 hours" in the reader's own words and digits. */
const ELAPSED_UNITS: Record<string, [string, string, string]> = {
  en: ["d", "h", "m"],
  fa: [" روز", " ساعت", " دقیقه"],
  ar: [" يوم", " ساعة", " دقيقة"],
};
const formatElapsed = (ms: number, language = "en") => {
  const totalMin = Math.max(0, Math.floor(ms / 60_000));
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  const [du, hu, mu] = ELAPSED_UNITS[language] ?? ELAPSED_UNITS.en;
  const n = (v: number) => v.toLocaleString(language === "fa" ? "fa-IR" : language === "ar" ? "ar-EG" : "en-US");
  return d ? `${n(d)}${du} ${n(h)}${hu}` : h ? `${n(h)}${hu} ${n(m)}${mu}` : `${n(m)}${mu}`;
};

/** How far back the time filter reaches, in milliseconds. */
const PERIODS: Record<string, number> = { "24h": 86_400_000, "7d": 7 * 86_400_000, "30d": 30 * 86_400_000 };

/* Each alarm carries its own device and asset. `locationPath` is the asset's
   full breadcrumb from the asset tree, when it has loaded; otherwise the bare
   asset name stands in. A cleared alarm lasted until its clear; one cleared
   without a recorded time has no duration. */
const toAlert = (a: WorkspaceAlarmItem, locationPath: string | undefined, language: string): Alert => {
  const status = toStatus(a.status);
  const created = new Date(a.createdAt).getTime();
  const cleared = a.clearedAt ? new Date(a.clearedAt).getTime() : null;
  return {
    id: a.id,
    ruleId: "",
    ruleName: alarmRuleName(a.alarmName),
    severity: apiSeverityToUi(a.severity),
    status,
    deviceId: a.deviceId,
    deviceName: a.deviceName ?? a.deviceId,
    locationId: a.assetId ?? "",
    locationName: locationPath ?? a.assetName ?? "",
    assignedTo: a.assignedTo?.displayName || a.assignedTo?.email || undefined,
    triggerCondition: "",
    startTime: new Date(created).toISOString(),
    duration: status !== "resolved"
      ? formatElapsed(Date.now() - created, language)
      : cleared !== null ? formatElapsed(cleared - created, language) : "",
    acknowledgedAt: a.acknowledgedAt ?? undefined,
    resolvedAt: a.clearedAt ?? undefined,
    notes: [],
  };
};

const PRIORITY_OF_SEVERITY: Record<Alert["severity"], WorkOrderPriority> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

type StatusChip = "active" | "unacknowledged" | "acknowledged" | "escalated" | "archived";

interface AlertListProps {
  /** How many rules stand watch, so an empty list can say why it is empty.
   *  Null while the count is still unknown. */
  ruleCount?: number | null;
  onViewRules?: () => void;
}

export const AlertList = ({ ruleCount = null, onViewRules }: AlertListProps = {}) => {
  const { t, isRTL, language, formatNumber } = useLanguage();
  const tt = t as (k: string) => string;
  const navigate = useNavigate();
  const lp = (path: string) => localizedPath(path, language);

  const { toast } = useToast();
  const workspaceId = useWorkspaceId();
  const { options: assetLocations } = useAssetLocations();

  /* An alarm and its work order: the newest order raised for the alarm, by a
     rule or by hand. Without one, the alarm offers to raise it. */
  const alarmWorkOrders = useAlarmWorkOrders();
  const workOrderOf = (alarmId: string) => alarmWorkOrders.get(alarmId);
  const [raising, setRaising] = useState(false);
  /* An alarm with an order opens it; one without opens the new-order form
     with what the alarm already says filled in, to be checked and saved. */
  const openWorkOrder = async (a: Alert) => {
    let existing = workOrderOf(a.id);
    if (!existing && workspaceId && !raising) {
      // An older alarm's order may not be among the ones already read.
      setRaising(true);
      try {
        existing = (await findWorkOrderOfAlarm(workspaceId, a.id))?.id;
      } catch {
        // The form says so itself if the alarm turns out to have an order.
      } finally {
        setRaising(false);
      }
    }
    if (existing) {
      navigate(lp(`/work-orders/${existing}`));
      return;
    }
    const prefill = new URLSearchParams({
      alarmId: a.id,
      title: a.ruleName,
      priority: PRIORITY_OF_SEVERITY[a.severity] ?? "Medium",
    });
    if (a.deviceId) prefill.set("deviceId", a.deviceId);
    if (a.deviceName) prefill.set("asset", a.deviceName);
    if (a.locationName) prefill.set("location", a.locationName);
    navigate(lp(`/work-orders/new?${prefill.toString()}`));
  };

  /* One workspace-product list covers every device's alarms. Every filter,
     KPI and export below works off this one array. Without a workspace the
     query is disabled, which still counts as loading. */
  const alarmsQuery = useGetWorkspaceAlarmsQuery(workspaceId ?? "", currentProductKey());
  const alarmsLoad = queryLoad(alarmsQuery);
  const pageLoad = usePageLoad({
    loading: alarmsLoad.loading || !workspaceId,
    failed: alarmsLoad.failed,
    onRetry: alarmsQuery.refetch,
  });
  // A failed load surfaces as a toast, once per failure, rather than as inline
  // text; the table just renders empty.
  useEffect(() => {
    if (!alarmsQuery.isError) return;
    toast({ title: tt("error"), description: apiErrorMessage(alarmsQuery.error, tt("alertsLoadFailed")), variant: "destructive" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alarmsQuery.isError]);
  const alerts: Alert[] = useMemo(() => {
    const pathById = new Map(assetLocations.map((o) => [o.id, o.path]));
    return (alarmsQuery.data ?? []).map((a) => toAlert(a, a.assetId ? pathById.get(a.assetId) : undefined, language));
  }, [alarmsQuery.data, assetLocations]);

  const alarmActions = useAlarmActions(workspaceId, currentProductKey());
  const runAlarmAction = async (kind: AlarmAction, alert: Alert) => {
    if (!workspaceId) {
      toast({ title: tt("error"), description: tt("noWorkspaceSelected"), variant: "destructive" });
      return;
    }
    try {
      await alarmActions.run(kind, alert.id, alert.deviceId);
      toast({ title: tt(kind === "ack" ? "alarmAcknowledged" : "alarmCleared"), description: alert.ruleName });
    } catch (error) {
      toast({ title: tt("error"), description: apiErrorMessage(error, tt("error")), variant: "destructive" });
    }
  };

  /* The KPI cards and the status filter both narrow by status, so only one
     leads at a time: picking a status lets go of the card, and picking a card
     resets the status. Null is no card, every alarm. */
  const [activeKpi, setActiveKpi] = useState<"active" | "unacknowledged" | "critical" | "escalated" | "acknowledged" | null>("active");
  const [statusChip, setStatusChip] = useState<StatusChip | "all">("all");
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [location, setLocation] = useState("all");
  const [device, setDevice] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [period, setPeriod] = useState("all");
  const [timeRange, setTimeRange] = useState("24h");
  const [listView, setListView] = useState<"table" | "grid" | "compact" | "board">("table");
  const [sortKey, setSortKey] = useState<string>("severity");
  /* Direction for the column headers' sorts (duration, assignee); the
     toolbar's own sorts carry their direction in their key. */
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const sortByColumn = (key: "duration" | "assignee") => {
    if (sortKey === key) setSortDir(d => (d === "desc" ? "asc" : "desc"));
    else { setSortKey(key); setSortDir(key === "duration" ? "desc" : "asc"); }
    setPage(1);
  };
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const handleRefresh = () => {
    setIsRefreshing(true);
    void alarmsQuery.refetch().finally(() => setIsRefreshing(false));
  };

  // Counts for KPIs and chips
  const counts = useMemo(() => {
    const all = alerts;
    return {
      active: all.filter(a => a.status === "active").length,
      unacknowledged: all.filter(a => a.status === "active" || a.status === "escalated").length,
      critical: all.filter(a => a.severity === "critical" && a.status !== "resolved" && a.status !== "archived").length,
      escalated: all.filter(a => a.status === "escalated").length,
      acknowledged: all.filter(a => a.status === "acknowledged").length,
      archived: all.filter(a => a.status === "archived").length,
    };
  }, [alerts]);

  const locations = useMemo(() => Array.from(new Set(alerts.map(a => a.locationId).filter(Boolean))), [alerts]);
  const devices = useMemo(() => Array.from(new Set(alerts.map(a => a.deviceId))), [alerts]);
  /* Every active member, so the filter can be set before anyone is assigned,
     and anyone named on an alarm who has since left. */
  const { data: memberPage } = useListWorkspaceMembersQuery(workspaceId ?? "", "", 1, 100);
  const assignees = useMemo(() => {
    const names = (memberPage?.data ?? [])
      .filter((m) => m.status === "ACTIVE")
      .map((m) => m.displayName || m.email || "")
      .filter(Boolean);
    return Array.from(new Set([...names, ...(alerts.map(a => a.assignedTo).filter(Boolean) as string[])]));
  }, [memberPage, alerts]);

  const filtered = useMemo(() => {
    const sevRank: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
    return alerts.filter(a => {
      if (activeKpi === "active" && a.status !== "active") return false;
      if (activeKpi === "unacknowledged" && a.status !== "active" && a.status !== "escalated") return false;
      if (activeKpi === "critical" && a.severity !== "critical") return false;
      if (activeKpi === "escalated" && a.status !== "escalated") return false;
      if (activeKpi === "acknowledged" && a.status !== "acknowledged") return false;

      if (statusChip !== "all") {
        if (statusChip === "unacknowledged" && a.status !== "active" && a.status !== "escalated") return false;
        if (statusChip !== "unacknowledged" && a.status !== statusChip) return false;
      }

      if (search) {
        const q = search.toLowerCase();
        if (!a.ruleName.toLowerCase().includes(q) &&
            !a.deviceName.toLowerCase().includes(q) &&
            !a.id.toLowerCase().includes(q)) return false;
      }
      if (severity !== "all" && a.severity !== severity) return false;
      if (location !== "all" && a.locationId !== location) return false;
      if (device !== "all" && a.deviceId !== device) return false;
      if (assignee === "none" ? !!a.assignedTo : assignee !== "all" && a.assignedTo !== assignee) return false;
      if (period !== "all" && Date.now() - new Date(a.startTime).getTime() > PERIODS[period]) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      return true;
    }).sort((a, b) => {
      const dA = new Date(a.startTime).getTime();
      const dB = new Date(b.startTime).getTime();
      switch (sortKey) {
        case "newest": return dB - dA;
        case "oldest": return dA - dB;
        // Longest-running first is the earliest start; a cleared alarm has no duration and sinks.
        case "duration": {
          if (!a.duration !== !b.duration) return a.duration ? -1 : 1;
          return sortDir === "desc" ? dA - dB : dB - dA;
        }
        // Unassigned alarms sink whichever way the names run.
        case "assignee": {
          if (!a.assignedTo !== !b.assignedTo) return a.assignedTo ? -1 : 1;
          const cmp = (a.assignedTo ?? "").localeCompare(b.assignedTo ?? "", language);
          return sortDir === "asc" ? cmp : -cmp;
        }
        case "severity":
        default: return (sevRank[b.severity] || 0) - (sevRank[a.severity] || 0);
      }
    });
  }, [alerts, activeKpi, statusChip, search, severity, location, device, assignee, statusFilter, period, sortKey, sortDir, language]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  /* An action reaches only what the list shows under its filters, never a row
     ticked earlier and since filtered away. Each action takes the alarms it
     applies to: an acknowledged one is not acknowledged again. */
  const selectedAlerts = useMemo(() => {
    const ids = new Set(selected);
    return filtered.filter(a => ids.has(a.id));
  }, [filtered, selected]);
  const ackable = selectedAlerts.filter(a => a.status === "active" || a.status === "escalated");
  const clearable = selectedAlerts.filter(a => a.status !== "resolved" && a.status !== "archived");
  const pageSelected = paged.length > 0 && paged.every(a => selected.includes(a.id));
  const [deleting, setDeleting] = useState<Alert[] | null>(null);
  const fill = (key: string, n: number) => tt(key).replace("{n}", formatNumber(n));

  const runBulk = async (kind: BulkAlarmAction, targets: Alert[]) => {
    if (!workspaceId || targets.length === 0) return;
    const { done, failedIds, firstError } = await alarmActions.runMany(kind, targets);
    // What failed stays ticked, ready to be tried again.
    setSelected(failedIds);
    if (done > 0) {
      toast({ title: fill(kind === "ack" ? "alarmsBulkAcked" : kind === "clear" ? "alarmsBulkCleared" : "alarmsBulkDeleted", done) });
    }
    if (failedIds.length > 0) {
      toast({ title: fill("alarmsBulkFailed", failedIds.length), description: apiErrorMessage(firstError, tt("error")), variant: "destructive" });
    }
  };

  const toggleAll = (checked: boolean) => {
    setSelected(checked ? paged.map(a => a.id) : []);
  };
  const toggleOne = (id: string, checked: boolean) => {
    setSelected(prev => checked ? [...prev, id] : prev.filter(x => x !== id));
  };

  const opened = openId ? alerts.find(a => a.id === openId) || null : null;

  const clearFilters = () => {
    setActiveKpi("active"); setStatusChip("all"); setSearch("");
    setSeverity("all"); setLocation("all"); setDevice("all"); setAssignee("all"); setStatusFilter("all"); setPeriod("all");
  };

  const kpis = [
    { key: "active" as const, label: tt("kpiActiveAlarms"), value: counts.active, icon: Zap, accent: "text-orange-500", bg: "from-orange-50 to-transparent dark:from-orange-500/10" },
    { key: "unacknowledged" as const, label: tt("kpiUnacknowledged"), value: counts.unacknowledged, icon: Bell, accent: "text-amber-500", bg: "from-amber-50 to-transparent dark:from-amber-500/10" },
    { key: "critical" as const, label: tt("kpiCritical"), value: counts.critical, icon: AlertOctagon, accent: "text-red-500", bg: "from-red-50 to-transparent dark:from-red-500/10" },
    { key: "acknowledged" as const, label: tt("kpiAcknowledged"), value: counts.acknowledged, icon: CheckCircle2, accent: "text-blue-500", bg: "from-blue-50 to-transparent dark:from-blue-500/10" },
  ];

  const chips: { key: StatusChip; label: string; count: number; color: string }[] = [
    { key: "active", label: tt("chipActive"), count: counts.active, color: "bg-orange-500" },
    { key: "unacknowledged", label: tt("chipUnacknowledged"), count: counts.unacknowledged, color: "bg-red-500" },
    { key: "acknowledged", label: tt("chipAcknowledged"), count: counts.acknowledged, color: "bg-blue-500" },
    { key: "escalated", label: tt("chipEscalated"), count: counts.escalated, color: "bg-purple-500" },
    { key: "archived", label: tt("chipArchived"), count: counts.archived, color: "bg-muted-foreground" },
  ];

  if (pageLoad.status === "failed") return <LoadFailed onRetry={pageLoad.retry} />;

  return (
    <div className="space-y-4" dir={isRTL ? "rtl" : "ltr"}>

      {/* KPI cards - compact */}
      <KpiSection storageKey="alerts">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(k => {
          const Icon = k.icon;
          const isActive = activeKpi === k.key;
          return (
            <button
              key={k.key}
              onClick={() => { setActiveKpi(isActive ? null : k.key); setStatusFilter("all"); setPage(1); }}
              className={cn(
                "relative text-start rounded-lg border bg-card px-3 py-2.5 transition-all hover:shadow-sm",
                "bg-gradient-to-br",
                k.bg,
                isActive ? "border-primary ring-2 ring-primary/20 shadow-sm" : "border-border"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground truncate">{k.label}</span>
                <Icon className={cn("h-3.5 w-3.5 shrink-0", k.accent)} />
              </div>
              {/* Number then unit, as the device and gateway cards read. */}
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-bold leading-none text-foreground">{formatNumber(k.value)}</span>
                <span className="text-[11px] text-muted-foreground">{tt("alertAlarmsUnit")}</span>
              </div>
            </button>
          );
        })}
      </div>
      </KpiSection>



      {/* Toolbar, table and pagination in one card, the shape every other
          list page on the panel uses. */}
      <Card>
        <CardContent className="pt-6">

      {(() => {
        const filterFields: FilterField[] = [
          {
            key: "period", label: tt("alertPeriod"), value: period,
            onChange: (v) => { setPeriod(v); setPage(1); },
            options: [
              { value: "all", label: tt("all") },
              { value: "24h", label: tt("periodLastDay") },
              { value: "7d", label: tt("periodLastWeek") },
              { value: "30d", label: tt("periodLastMonth") },
            ],
          },
          {
            key: "severity", label: tt("alertSeverity"), value: severity,
            onChange: (v) => { setSeverity(v); setPage(1); },
            options: [
              { value: "all", label: tt("all") },
              { value: "critical", label: tt("alertCritical") },
              { value: "high", label: tt("alertHigh") },
              { value: "medium", label: tt("alertMedium") },
              { value: "low", label: tt("alertLow") },
            ],
          },
          {
            key: "location", label: tt("location"), value: location,
            onChange: (v) => { setLocation(v); setPage(1); },
            options: [
              { value: "all", label: tt("all") },
              ...locations.map(l => ({ value: l, label: alerts.find(a => a.locationId === l)?.locationName || l })),
            ],
          },
          {
            key: "assignee", label: tt("alertAssignee"), value: assignee,
            onChange: (v) => { setAssignee(v); setPage(1); },
            options: [
              { value: "all", label: tt("all") },
              { value: "none", label: tt("alertUnassigned") },
              ...assignees.map(a => ({ value: a, label: a })),
            ],
          },
          {
            key: "status", label: tt("status"), value: statusFilter,
            onChange: (v) => { setStatusFilter(v); if (v !== "all") setActiveKpi(null); setPage(1); },
            options: [
              { value: "all", label: tt("all") },
              { value: "active", label: tt("alertStatusActive") },
              { value: "acknowledged", label: tt("alertStatusAcknowledged") },
              { value: "resolved", label: tt("alertStatusCleared") },
            ],
          },
        ];
        const sortOptions: SortOption[] = [
          { key: "severity", label: tt("sortSeverity") },
          { key: "newest", label: tt("sortNewest") },
          { key: "oldest", label: tt("sortOldest") },
        ];
        const activeFilterCount = [severity, location, assignee, statusFilter, period].filter(v => v !== "all").length;
        const handleExport = () => {
          const header = ["id", "ruleName", "severity", "status", "deviceName", "locationName", "assignedTo"];
          const csv = [header.join(","), ...filtered.map(a => header.map(h => csvCell((a as any)[h])).join(","))].join("\n");
          const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url; link.download = `alarms-${Date.now()}.csv`; link.click();
          URL.revokeObjectURL(url);
        };
        const actionItems: ActionItem[] = [
          { key: "export", label: tt("export"), icon: Download, onSelect: handleExport },
          { key: "ack", label: tt("alertAcknowledge"), icon: CheckCircle2, disabled: alarmActions.bulkBusy || ackable.length === 0, onSelect: () => void runBulk("ack", ackable) },
          { key: "clear", label: tt("clearAlarm"), icon: BellOff, disabled: alarmActions.bulkBusy || clearable.length === 0, onSelect: () => void runBulk("clear", clearable) },
          { key: "delete", label: tt("delete"), icon: Trash2, destructive: true, disabled: alarmActions.bulkBusy || selectedAlerts.length === 0, onSelect: () => setDeleting(selectedAlerts) },
        ];
        return (
          <ListToolbar
            search={{ value: search, onChange: (v) => { setSearch(v); setPage(1); }, placeholder: tt("alertSearchPlaceholder") }}
            view={{ value: listView, onChange: setListView, available: ["table"] }}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
            filter={{ fields: filterFields, activeCount: activeFilterCount, onClear: () => { setSeverity("all"); setLocation("all"); setAssignee("all"); setStatusFilter("all"); setPeriod("all"); setPage(1); } }}
            sort={{ options: sortOptions, value: sortKey, onChange: setSortKey }}
            actions={actionItems}
            selectionCount={selectedAlerts.length}
          />
        );
      })()}


      {/* The header box ticks one page. This offers the rest of the list. */}
      {pageSelected && filtered.length > paged.length && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
          <span className="text-muted-foreground">{fill("alarmsSelectedCount", selectedAlerts.length)}</span>
          <button
            type="button"
            className="font-medium text-primary hover:underline"
            onClick={() => setSelected(selectedAlerts.length === filtered.length ? [] : filtered.map(a => a.id))}
          >
            {selectedAlerts.length === filtered.length ? tt("alarmsClearSelection") : fill("alarmsSelectAll", filtered.length)}
          </button>
        </div>
      )}

      {/* Table */}
      <div className="relative rounded-lg border bg-card overflow-hidden text-sm [&_th]:text-xs [&_td]:text-sm [&_th]:h-10 [&_td]:p-3">
        {(pageLoad.status === "loading" || alarmActions.bulkBusy) && <LoadingOverlay className="items-center pt-0" />}
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-10 px-2">
                <div className="flex justify-center">
                  <Checkbox
                    checked={pageSelected}
                    onCheckedChange={(c) => toggleAll(!!c)}
                  />
                </div>
              </TableHead>
              <TableHead className="w-1"></TableHead>
              <TableHead>{tt("alertAlarm")}</TableHead>
              <TableHead>{tt("alertSeverity")}</TableHead>
              <TableHead>{tt("alertStatus")}</TableHead>
              <TableHead>{tt("device")}</TableHead>
              <TableHead>{tt("location")}</TableHead>
              {([["duration", "alertDuration"], ["assignee", "alertAssignedTo"]] as const).map(([key, label]) => (
                <TableHead key={key}>
                  {/* The same toggle the device list's Updated column has. */}
                  <button
                    onClick={() => sortByColumn(key)}
                    className={cn("inline-flex items-center gap-1 hover:text-foreground transition-colors", sortKey === key && "text-foreground")}
                  >
                    {tt(label)}
                    {sortKey === key && sortDir === "asc"
                      ? <ChevronUp className="h-3 w-3" />
                      : <ChevronDown className={cn("h-3 w-3", sortKey !== key && "opacity-50")} />}
                  </button>
                </TableHead>
              ))}
              <TableHead className="text-end">{tt("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageLoad.status === "loading" ? (
              <TableRowsSkeleton rows={5} columns={10} />
            ) : paged.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10}>
                  {/* Three different emptinesses, and they need different
                      answers. No rules at all: nothing can ever fire, so the
                      way out is to write one. Rules but no alarms: that is
                      the system working, so say so and point at the rules
                      standing watch. Filtered to nothing: offer to clear. */}
                  {alerts.length === 0 && ruleCount === 0 ? (
                    <AddFirst
                      icon={Bell}
                      label={tt("addYourFirstRule")}
                      onAction={() => navigate(lp("/alarms/rules/new"))}
                    />
                  ) : alerts.length === 0 ? (
                    <div className="py-12 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                        <BellOff className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <div className="font-medium text-foreground">{tt("alertNoActiveAlarms")}</div>
                      {ruleCount !== null && (
                        <div className="mt-1 text-sm text-muted-foreground">
                          {tt("alertActiveRulesNote").replace("{n}", formatNumber(ruleCount))}
                        </div>
                      )}
                      {onViewRules && (
                        <Button variant="outline" size="sm" className="mt-4 gap-2" onClick={onViewRules}>
                          {tt("alertViewRules")}
                          <ArrowRight className={cn("h-4 w-4", isRTL && "rotate-180")} />
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="py-12 text-center">
                      <div className="mx-auto h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                        <Bell className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <div className="font-medium text-foreground">{tt("alertNoAlarmsTitle")}</div>
                      <div className="text-sm text-muted-foreground mt-1">{tt("alertNoAlarmsDesc")}</div>
                      <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                        {tt("alertClearFilters")}
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ) : paged.map(a => {
              const isOpen = openId === a.id;
              const isAck = a.status === "acknowledged" || a.status === "resolved";
              return (
                <TableRow
                  key={a.id}
                  data-state={isOpen ? "selected" : undefined}
                  className={cn("cursor-pointer relative", isOpen && "bg-muted/50")}
                  onClick={() => setOpenId(a.id)}
                >
                  <TableCell className="px-2" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-center">
                      <Checkbox
                        checked={selected.includes(a.id)}
                        onCheckedChange={(c) => toggleOne(a.id, !!c)}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="p-0 w-1">
                    <div className={cn("w-1 h-12", severityBar[a.severity])} />
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{a.ruleName}</div>
                    <div className="text-xs text-muted-foreground" dir="ltr">{a.id}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn("font-medium", severityBadge[a.severity])}>
                      {tt(`alert${a.severity.charAt(0).toUpperCase() + a.severity.slice(1)}`)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="inline-flex items-center gap-1.5 text-sm">
                      <span className={cn("h-2 w-2 rounded-full", statusDot[a.status])} />
                      <span className="text-foreground">{statusLabel(a.status, tt)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-foreground">{a.deviceName}</div>
                    <div className="text-xs text-muted-foreground" dir="ltr">{a.deviceId}</div>
                  </TableCell>
                  <TableCell className="max-w-[200px]">
                    <LocationCell path={a.locationName} />
                  </TableCell>
                  <TableCell className="text-sm">{a.duration || <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell className="text-sm">
                    {a.assignedTo || <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-end" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      {/* View sits outside the menu, as on the device list. */}
                      <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => setOpenId(a.id)}>
                        <Eye className="h-3.5 w-3.5" />{tt("alertView")}
                      </Button>
                      {!isAck && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-3 text-orange-600 border-orange-200 hover:bg-orange-50 dark:text-orange-400 dark:border-orange-500/30 dark:hover:bg-orange-500/10"
                          onClick={() => runAlarmAction("ack", a)}
                          disabled={alarmActions.busyId === a.id}
                        >
                          {tt("alertAcknowledge")}
                        </Button>
                      )}
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-background z-[100] w-48">
                          {a.status !== "resolved" && (
                            <DropdownMenuItem onClick={() => runAlarmAction("clear", a)} disabled={alarmActions.busyId === a.id}>
                              <CheckCircle2 className="h-4 w-4 me-2" />{tt("clearAlarm")}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => openWorkOrder(a)} disabled={raising}>
                            <ClipboardList className="h-4 w-4 me-2" />
                            {tt(workOrderOf(a.id) ? "alertViewWorkOrder" : "alertCreateWorkOrder")}
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" disabled={alarmActions.bulkBusy} onClick={() => setDeleting([a])}>
                            <Trash2 className="h-4 w-4 me-2" />{tt("delete")}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {filtered.length > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm mt-4 pt-4">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{tt("alertRowsPerPage")}</span>
            <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(1); }}>
              <SelectTrigger className="h-8 w-[70px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[10, 25, 50, 100].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
            <span className="text-muted-foreground">
              {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, filtered.length)} {tt("alertOf")} {filtered.length}
            </span>
          </div>
          <SmartPagination currentPage={currentPage} totalPages={totalPages} onChange={setPage} />
        </div>
      )}

        </CardContent>
      </Card>

      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}>
        <AlertDialogContent dir={isRTL ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{fill("alarmsDeleteTitle", deleting?.length ?? 0)}</AlertDialogTitle>
            <AlertDialogDescription>{tt("alarmsDeleteDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tt("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleting) void runBulk("delete", deleting); }}
            >
              {tt("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Detail side panel */}
      <Sheet open={!!opened} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent side={isRTL ? "left" : "right"} className="w-full sm:max-w-md p-0 overflow-y-auto">
          {opened && (
            <AlertDetailPanel
              alert={opened}
              tt={tt}
              busy={alarmActions.busyId === opened.id}
              onAck={() => runAlarmAction("ack", opened)}
              onClear={() => runAlarmAction("clear", opened)}
              hasWorkOrder={!!workOrderOf(opened.id)}
              raising={raising}
              onWorkOrder={() => openWorkOrder(opened)}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

const AlertDetailPanel = ({ alert, tt, busy, onAck, onClear, hasWorkOrder, raising, onWorkOrder }: {
  alert: Alert;
  tt: (k: string) => string;
  busy: boolean;
  onAck: () => void;
  onClear: () => void;
  /** Whether a work order was already raised for this alarm. */
  hasWorkOrder: boolean;
  raising: boolean;
  onWorkOrder: () => void;
}) => {
  return (
    <div className="flex flex-col h-full">
      <SheetHeader className="px-6 pt-6 pb-4 border-b">
        <SheetTitle className="text-lg">{alert.ruleName}</SheetTitle>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Badge variant="outline" className="gap-1.5 border-red-200 text-red-600 bg-red-50 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30">
            <CircleDot className="h-3 w-3" />{statusLabel(alert.status, tt)}
          </Badge>
          <Badge variant="outline" className={cn("font-medium", severityBadge[alert.severity])}>
            {tt(`alert${alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}`)}
          </Badge>
          <span className="ms-auto text-xs font-mono text-muted-foreground">{alert.id}</span>
        </div>
      </SheetHeader>

      <Tabs defaultValue="details" className="flex-1 flex flex-col">
        <TabsList className="mx-6 mt-3 justify-start bg-transparent border-b rounded-none h-auto p-0 gap-4">
          <TabsTrigger value="details" className="data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none pb-2 px-0">
            {tt("alertDetailsTab")}
          </TabsTrigger>
          <TabsTrigger value="timeline" className="data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none pb-2 px-0">
            {tt("alertTimelineTab")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="px-6 py-4 space-y-4">
          <DetailRow label={tt("devices")} value={<>
            <div>{alert.deviceName}</div>
            <div className="text-xs font-mono text-muted-foreground">{alert.deviceId}</div>
          </>} />
          <DetailRow label={tt("locations")} value={alert.locationName || tt("noData")} />
          <DetailRow label={tt("alertStartTime")} value={formatDateTime(alert.startTime)} />
          <DetailRow label={tt("alertDuration")} value={alert.duration || "—"} />
          <DetailRow label={tt("alertAssignedTo")} value={alert.assignedTo || "—"} />
          <DetailRow label={tt("alertRule")} value={alert.ruleName} />
        </TabsContent>

        <TabsContent value="timeline" className="px-6 py-4">
          <TimelineItem time={alert.startTime} title={tt("alertTimelineTriggered")} user="System" />
          {alert.status === "escalated" && <TimelineItem time={alert.startTime} title={tt("alertTimelineEscalated")} user="System" />}
          {alert.assignedTo && <TimelineItem time={alert.startTime} title={tt("alertTimelineAssigned")} user={alert.assignedTo} />}
          {alert.acknowledgedAt && <TimelineItem time={alert.acknowledgedAt} title={tt("alertTimelineAcknowledged")} user={alert.acknowledgedBy || ""} />}
          {alert.resolvedAt && <TimelineItem time={alert.resolvedAt} title={tt("alertTimelineClosed")} user={alert.resolvedBy || ""} />}
        </TabsContent>
      </Tabs>

      <div className="border-t p-4 space-y-2 bg-background">
        {alert.status === "active" && (
          <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white" onClick={onAck} disabled={busy}>
            {tt("alertAcknowledgeAlarm")}
          </Button>
        )}
        {alert.status !== "resolved" && (
          <Button variant="outline" className="w-full" onClick={onClear} disabled={busy}>
            {tt("clearAlarm")}
          </Button>
        )}
        <Button variant="outline" className="w-full" onClick={onWorkOrder} disabled={raising}>
          {tt(hasWorkOrder ? "alertViewWorkOrder" : "alertCreateWorkOrder")}
        </Button>
      </div>
    </div>
  );
};

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="grid grid-cols-[120px_1fr] gap-3 text-sm">
    <div className="text-muted-foreground">{label}</div>
    <div className="text-foreground">{value}</div>
  </div>
);

const TimelineItem = ({ time, title, user }: { time: string; title: string; user: string }) => (
  <div className="flex gap-3 pb-4 relative">
    <div className="relative">
      <div className="h-2.5 w-2.5 rounded-full bg-primary mt-1.5" />
      <div className="absolute top-4 start-1 bottom-0 w-px bg-border" />
    </div>
    <div className="flex-1 -mt-0.5">
      <div className="font-medium text-sm text-foreground">{title}</div>
      <div className="text-xs text-muted-foreground"><span>{formatDateTime(time)}</span> {user && `· ${user}`}</div>
    </div>
  </div>
);
