import { useListDashboardsQuery } from "@paapeli/api";
import { isAutoDashboard, showsDevice, VIEW_ON_DASHBOARD } from "@/features/factory/lib/autoDashboard";
import { useState, useMemo, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { useDevices, UserDevice } from "@/features/factory/hooks/useDevices";
import { useGateways } from "@/features/factory/hooks/useGateways";
import { useToast } from "@/features/factory/hooks/use-toast";
import { LocationCell } from "@/features/factory/components/panel/LocationCell";
import { formatDate, formatDateTime } from "@/shared/lib/formatDate";
import { Card, CardContent, CardHeader, CardTitle } from "@/features/factory/components/ui/card";
import { Button } from "@/features/factory/components/ui/button";
import { Input } from "@/features/factory/components/ui/input";
import { Label } from "@/features/factory/components/ui/label";
import { Textarea } from "@/features/factory/components/ui/textarea";
import { Badge } from "@/features/factory/components/ui/badge";
import { Progress } from "@/features/factory/components/ui/progress";
import { Separator } from "@/features/factory/components/ui/separator";
import { Switch } from "@/features/factory/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/features/factory/components/ui/tabs";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from "@/features/factory/components/ui/breadcrumb";
import { HomeCrumb } from "@/shell/HomeCrumb";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/features/factory/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/features/factory/components/ui/alert-dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/features/factory/components/ui/sheet";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/features/factory/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/features/factory/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/features/factory/components/ui/table";
import {
  DetailPageSkeleton,
  TableRowsSkeleton,
} from "@/features/factory/components/panel/DetailPageSkeleton";
import { queryLoad, usePageLoad } from "@/shared/hooks/usePageLoad";
import { LoadFailed } from "@/shared/components/LoadFailed";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/features/factory/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/features/factory/components/ui/tooltip";
import { LineChart, Line, Area, AreaChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Legend } from "recharts";
import {
  ArrowLeft, Edit, Play, MoreHorizontal, Eye, RefreshCw, Upload, MapPin,
  Trash2, Wifi, WifiOff, Clock, Network, Bell, Activity, Thermometer, Gauge,
  Droplet, Zap, Waves, Wind, ChevronDown, ChevronRight, ChevronLeft, Copy, CheckCheck,
  Search, Download, Plus, AlertTriangle, ShieldCheck, Sparkles, Cpu,
  Brain, X as XIcon, Calendar, Settings as SettingsIcon, FileText,
  Lock, KeyRound, ChevronsUpDown, ChevronsLeft, ChevronsRight, LayoutGrid, ArrowUp, ArrowDown,
} from "lucide-react";
import { Checkbox } from "@/features/factory/components/ui/checkbox";
import { useDashboards } from "@/features/factory/hooks/useDashboards";
import { SmartPagination } from "@/features/factory/components/SmartPagination";
import {
  PROFILE_CHANNELS, guessProfile, profileLabel, generateSeries, lastValue,
  type Channel, type DeviceProfileKey,
} from "@/features/factory/lib/deviceProfiles";
import { SecurityConfig, type SecurityValue } from "@/features/factory/components/panel/SecurityConfig";
import { MembersWithAccess } from "@/features/factory/components/panel/MembersWithAccess";
import { SelectAllHead, SelectCell, useRowSelection } from "@/features/factory/components/panel/RowSelect";
import { UniformPage } from "@/features/factory/components/UniformPage";
import { activityActor, activityText } from "@/shared/lib/deviceActivity";
import { downloadCsv } from "@/shared/lib/downloadCsv";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { getLocationOptions } from "@/features/factory/lib/locations";

const hasPersian = (v: string) => /[\u0600-\u06FF]/.test(v || "");
const fa = (v: string) => (hasPersian(v) ? "font-vazirmatn" : "");

import { formatRelativeTime } from "@/features/factory/lib/relativeTime";
import {
  useGetDeviceActivitiesQuery,
  useGetDeviceByIdQuery,
  useGetDeviceCredentialsQuery,
  useUpdateDeviceCredentialsMutation,
  useEditDeviceMutation,
  useSendDeviceCommandMutation,
  useGetProductDeviceCommandsQuery,
  useGetDeviceAlarmsQuery,
  useGetDeviceTimeSeriesQuery,
  useCreateProductDeviceCommandMutation,
  useEditProductDeviceCommandMutation,
  useDeleteProductDeviceCommandMutation,
  type PaapeliProductDeviceCommand,
  type EntityFieldItem,
  type PaapeliAlarmListItem,
  type DeviceActivityResponse,
  type PaapeliCredentials,
  type UpdateDeviceCredentialsRequest,
} from "@paapeli/api";
import { alarmStateOf, type AlarmState } from "@/shared/lib/alarmStatus";
import { useAlarmActions, type AlarmAction } from "@/shared/hooks/useAlarmActions";
import { DeviceAlarmRules } from "@/features/factory/components/alerts/DeviceAlarmRules";
import { useAssetLocations } from "@/features/factory/hooks/useAssetLocations";
import { currentProductKey } from "@/features/factory/lib/product";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { toNumber } from "@/features/factory/components/dashboard/DeviceTelemetrySource";
import { localizedPath } from "@/features/factory/lib/localizedPath";

/** One page of a device's activity is all either table on this page shows. */
const ACTIVITY_PAGE_SIZE = 50;

/** The panel's standard table box, the Devices page's sizes. */
const TABLE_BOX = "overflow-hidden rounded-lg border text-sm [&_th]:h-10 [&_th]:text-xs [&_td]:p-3 [&_td]:text-sm";

const channelIcon = (key: string) => {
  switch (key) {
    case "temperature": return Thermometer;
    case "humidity": return Droplet;
    case "pressure": return Gauge;
    case "voltage": case "current": case "power": case "energy": return Zap;
    case "rms": case "peak": case "frequency": return Waves;
    case "flow_rate": case "total_volume": return Wind;
    default: return Activity;
  }
};

// Translate telemetry channel labels and device-profile (type) labels.
const CHANNEL_LABEL_KEY: Record<string, string> = {
  value: "chValue", temperature: "chTemperature", humidity: "chHumidity",
  voltage: "chVoltage", current: "chCurrent", power: "chPower", energy: "chEnergy",
  pressure: "chPressure", rms: "chRms", peak: "chPeak", frequency: "chFrequency",
  flow_rate: "chFlowRate", total_volume: "chTotalVolume",
};
const chLabel = (ch: Channel, t: (k: any) => string) =>
  CHANNEL_LABEL_KEY[ch.key] ? t(CHANNEL_LABEL_KEY[ch.key]) : ch.label;

const PROFILE_LABEL_KEY: Record<string, string> = {
  temperature: "profileTemperature", temperature_humidity: "profileTempHumidity",
  energy_meter: "profileEnergyMeter", pressure: "profilePressure", vibration: "profileVibration",
  flow_meter: "profileFlowMeter", humidity: "profileHumidity", voltage: "profileVoltage", generic: "profileGeneric",
};
const profileLabelT = (p: string, t: (k: any) => string) =>
  PROFILE_LABEL_KEY[p] ? t(PROFILE_LABEL_KEY[p]) : p;

// The API reports connectivity as a boolean; there is no third "error" state
// behind it, so a device is either online or it is not.
const deviceStatus = (d: UserDevice): "online" | "offline" =>
  d.active ? "online" : "offline";

const StatCard = ({
  icon: Icon, label, value, tone = "primary", trailing, onClick,
}: any) => {
  return (
  <Card
    className={onClick ? "cursor-pointer hover:shadow-md transition-shadow" : ""}
    onClick={onClick}
  >
    {/* No flex-row-reverse in RTL: a row already runs right to left there, so
        reversing it flipped the card back and put the icon on the far left,
        away from the title it belongs to. Plain `row` gives the icon beside
        the title on the right and leaves the chevron out on the left. */}
    <CardContent className="p-4 flex items-center gap-3">
      <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
        tone === "primary" ? "bg-primary/10 text-primary"
          : tone === "blue" ? "bg-sky-500/10 text-sky-500"
          : tone === "violet" ? "bg-violet-500/10 text-violet-500"
          : tone === "rose" ? "bg-rose-500/10 text-rose-500"
          : tone === "emerald" ? "bg-emerald-500/10 text-emerald-500"
          : "bg-muted text-muted-foreground"
      }`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm font-semibold truncate">{value}</div>
      </div>
      {trailing}
    </CardContent>
  </Card>
  );
};

/** One page of alarms is all this page shows. */
const ALARM_PAGE_SIZE = 50;

/* `severity` and `status` come back as free strings — the spec documents no
   enum for either — so these map the values the backend actually emits onto
   the four levels the panel shows, and pass anything unrecognised through
   rather than silently mislabelling it. */
const normalizeSeverity = (raw: string): string => {
  switch (raw?.toUpperCase()) {
    case "CRITICAL":
      return "Critical";
    case "MAJOR":
    case "HIGH":
      return "High";
    case "MINOR":
    case "MEDIUM":
      return "Medium";
    case "WARNING":
    case "INDETERMINATE":
    case "LOW":
      return "Low";
    default:
      return raw;
  }
};

const ALARM_STATUS_LABEL: Record<AlarmState, string> = {
  active: "Active",
  acknowledged: "Acknowledged",
  cleared: "Cleared",
};
const normalizeAlarmStatus = (raw: string): string => ALARM_STATUS_LABEL[alarmStateOf(raw)];

/** The row shape the alarm tables render, mapped from PaapeliAlarmListItem. */
interface AlarmRow {
  id: string;
  name: string;
  /** creationTime is epoch millis; the table formatter wants an ISO string. */
  time: string;
  severity: string;
  status: string;
}

const toAlarmRow = (a: PaapeliAlarmListItem): AlarmRow => ({
  id: a.id,
  name: a.name,
  time: new Date(a.creationTime).toISOString(),
  severity: normalizeSeverity(a.severity),
  status: normalizeAlarmStatus(a.status),
});

/** Alarms for one device, shared by the overview card and the alarms tab. */
const useDeviceAlarmRows = (deviceId: string | undefined, enabled = true) => {
  const workspaceId = useWorkspaceId();
  const { data, isLoading, isError, refetch } = useGetDeviceAlarmsQuery(
    workspaceId ?? "", currentProductKey(), deviceId ?? "", 0, ALARM_PAGE_SIZE, enabled,
  );
  const rows = useMemo(() => (data?.data ?? []).map(toAlarmRow), [data]);
  return { rows, isLoading, isError, refetch };
};

const DeviceDetails = () => {
  const { deviceId } = useParams<{ deviceId: string }>();
  const navigate = useNavigate();
  const { language, isRTL, t, formatNumber } = useLanguage();
  const { toast } = useToast();
  const { items: devices, remove: removeDevice } = useDevices();
  const { items: gateways } = useGateways();
  const workspaceId = useWorkspaceId();
  const { options: locationOptions } = useAssetLocations();
  // The device's own audit trail.
  const { data: activityPage, isLoading: activitiesLoading } = useGetDeviceActivitiesQuery(
    workspaceId ?? "", currentProductKey(), deviceId ?? "", 0, ACTIVITY_PAGE_SIZE,
  );
  const events = activityPage?.data ?? [];
  const { rows: alarms, isError: alarmsFailed } = useDeviceAlarmRows(deviceId);

  const { data: credentials, isError: credentialsFailed } = useGetDeviceCredentialsQuery(
    workspaceId ?? "", currentProductKey(), deviceId ?? "",
  );
  const lp = (p: string) => localizedPath(p, language);

  // Prefer the row already in the cached list; otherwise fetch this one device,
  // which is what a deep link or a page reload hits.
  const listed = devices.find((d) => d.id === deviceId || d.deviceId === deviceId);
  const deviceQuery = useGetDeviceByIdQuery(
    workspaceId ?? "",
    currentProductKey(),
    deviceId ?? "",
    !listed,
  );
  const fetched = deviceQuery.data;
  /* A 4xx means the server looked and there is no such device for us, which a
     retry won't change — that is "not found". Anything else (5xx, network,
     timeout) is a load failure worth retrying. 408/429 are transient. */
  const fetchStatus = (deviceQuery.error as { response?: { status?: number } } | null)?.response?.status;
  const fetchNotFound = !!fetchStatus && fetchStatus >= 400 && fetchStatus < 500 && fetchStatus !== 408 && fetchStatus !== 429;
  const deviceLoad = queryLoad(deviceQuery);
  // Without a workspace the query is disabled — that is still loading, not missing.
  const pageLoad = usePageLoad({
    loading: !listed && (deviceLoad.loading || !workspaceId),
    failed: !listed && deviceLoad.failed && !fetchNotFound,
    onRetry: deviceQuery.refetch,
  });

  const device = useMemo<UserDevice | null>(() => {
    if (listed) return listed;
    if (!fetched) return null;
    return {
      id: fetched.id,
      deviceId: fetched.id,
      name: fetched.name,
      label: fetched.label,
      tags: fetched.label || undefined,
      description: fetched.description || undefined,
      type: fetched.type,
      protocol: fetched.protocol,
      active: fetched.active,
      assetId: fetched.assetId,
      location: locationOptions.find((l) => l.id === fetched.assetId)?.path,
      createdAt: fetched.createdAt,
      lastActivity: fetched.updatedAt,
    };
  }, [listed, fetched, locationOptions]);

  const { rows: latestTelemetry, isLoading: telemetryLoading } = useLatestTelemetryRows(
    device?.id, OVERVIEW_RANGE_H,
  );

  const [activeTab, setActiveTab] = useState("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [firmwareOpen, setFirmwareOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [rawOpen, setRawOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);
  // The Devices overview, when it has charts for this device.
  const { data: dashboardPage } = useListDashboardsQuery(workspaceId ?? "", currentProductKey(), 1, 100);
  const overview = (dashboardPage?.data ?? []).find((d) => isAutoDashboard(d) && !!device && showsDevice(d, device.id));
  /* Restarting is the device type's own command (restart, reboot or reset in
     its catalog); a type without one has nothing to restart with. */
  const { data: commandCatalog } = useGetProductDeviceCommandsQuery(currentProductKey(), device?.type ?? "", !!device?.type);
  const restartCommand = (commandCatalog ?? []).find((c) => c.enabled && /^(restart|reboot|reset)$/i.test(c.commandKey));
  const sendRestart = useSendDeviceCommandMutation();
  const [copied, setCopied] = useState<string | null>(null);
  const [eventSearch, setEventSearch] = useState("");

  if (!device) {
    // Don't call it missing until the fetch has actually come back.
    if (pageLoad.status === "loading") {
      return <DetailPageSkeleton />;
    }
    if (pageLoad.status === "failed") {
      return <LoadFailed onRetry={pageLoad.retry} />;
    }
    return (
      <>
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <p className="text-muted-foreground">{t("deviceNotFound")}</p>
          <Button onClick={() => navigate(lp("/devices"))}>
            <ArrowLeft className="h-4 w-4 me-2 rtl:rotate-180" /> {t("backToDevices")}
          </Button>
        </div>
      </>
    );
  }

  // Tags are stored in the API's `label`, comma-separated.
  const deviceTags: string[] = (device.tags ?? "").split(",").map((tg) => tg.trim()).filter(Boolean);
  const profile: DeviceProfileKey = guessProfile(device.name, "");
  const channels: Channel[] = PROFILE_CHANNELS[profile];
  const status = deviceStatus(device);
  const statusLabel = status === "online" ? t("online") : status === "offline" ? t("offline") : t("error");
  const statusDot = status === "online" ? "bg-emerald-500" : status === "offline" ? "bg-muted-foreground/50" : "bg-rose-500";
  const seed = (device.id?.charCodeAt(0) || 1) * 7;


  // The newest of the last reading and the last change to the device's record.
  const lastReading = Math.max(0, ...latestTelemetry.flatMap((r) => r.points.map((p) => Number(p.ts) || 0)));
  const lastUpdate = new Date(Math.max(lastReading, Date.parse(device.lastActivity || device.createdAt) || 0)).toISOString();

  const shownEvents = events.filter((e) =>
    `${activityText(e, language)} ${activityActor(e, language)}`.toLowerCase().includes(eventSearch.trim().toLowerCase()));
  const exportEvents = () =>
    downloadCsv("device-events", ["time", "activity", "triggered_by"],
      shownEvents.map((e) => [e.occurredAt, activityText(e, language), activityActor(e, language)]));

  const token = credentials?.credentialType === "ACCESS_TOKEN" ? credentials.credentialsId ?? undefined : undefined;

  const copy = async (val: string, key: string) => {
    try { await navigator.clipboard.writeText(val); setCopied(key); setTimeout(() => setCopied(null), 1500); } catch {}
  };

  // remove() is an HTTP call — await it, or a failed delete still reports
  // success and navigates away while the device is still there.
  const onDelete = async () => {
    try {
      await removeDevice(device.id);
      toast({ title: t("deleted") || "Device deleted", description: device.name });
      navigate(lp("/devices"));
    } catch (error) {
      toast({
        title: t("error"),
        description: error instanceof Error ? error.message : t("failedToDeleteDevices"),
        variant: "destructive",
      });
    }
  };

  return (
    <UniformPage>
      <TooltipProvider>
        {/* Breadcrumb */}
        <Breadcrumb className="mb-4">
          <BreadcrumbList>
            <HomeCrumb />
            <BreadcrumbItem>
              <BreadcrumbLink onClick={() => navigate(lp("/devices"))} className="cursor-pointer">{t("assets")}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink onClick={() => navigate(lp("/devices"))} className="cursor-pointer">{t("devices")}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className={fa(device.name)}>{device.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Header card */}
        <Card className="mb-4">
          <CardContent className="p-5 flex flex-wrap items-start gap-4">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center shrink-0">
              <Thermometer className="h-7 w-7 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h1 className={`text-lg font-bold truncate ${fa(device.name)}`}>{device.name}</h1>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditOpen(true)}>
                  <Edit className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <Badge className={`gap-1.5 ${status === "online" ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10" : status === "offline" ? "bg-muted text-muted-foreground hover:bg-muted" : "bg-rose-500/10 text-rose-600 hover:bg-rose-500/10"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
                  {statusLabel}
                </Badge>
                <span className="text-muted-foreground inline-flex items-center gap-1 text-sm">
                  <MapPin className="h-3.5 w-3.5" />
                  <LocationCell path={device.location} />
                </span>
                {deviceTags.map((tg: string) => (
                  <Badge key={tg} variant="outline" className="text-xs font-normal">{tg}</Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={() => setCommandOpen(true)}>
                <Play className="h-4 w-4 me-2" /> {t("sendCommand")}
              </Button>
              {overview && (
                <Button variant="outline" onClick={() => navigate(lp(`/dashboard/${overview.id}`))}>
                  <LayoutGrid className="h-4 w-4 me-2" /> {VIEW_ON_DASHBOARD[language === "fa" || language === "ar" ? language : "en"]}
                </Button>
              )}
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Edit className="h-4 w-4 me-2" /> {t("edit")}
              </Button>
              <Button
                variant="outline"
                onClick={() => setRestartOpen(true)}
                disabled={!restartCommand || sendRestart.isPending}
                title={restartCommand ? undefined : t("restartNotSupported" as any)}
              >
                <RefreshCw className="h-4 w-4 me-2" /> {t("restart")}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline"><ChevronDown className="h-4 w-4 me-1" /> {t("more")} <MoreHorizontal className="h-4 w-4 ms-2" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>{t("actions")}</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => navigate(lp("/firmware?tab=devices"))}><Upload className="h-4 w-4 me-2" /> {t("firmwareUpdate")}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => setDeleteOpen(true)}>
                    <Trash2 className="h-4 w-4 me-2" /> {t("deleteDevice")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardContent>
        </Card>


        {/* Stat strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <StatCard icon={Wifi} label={t("status")} value={statusLabel} tone={status === "online" ? "emerald" : "rose"} />
          <StatCard icon={Clock} label={t("lastUpdate")} value={formatRelativeTime(lastUpdate, t, formatNumber)} tone="blue" />
          <StatCard icon={Network} label={t("gateway")} value={device.gateway || t("noData")} tone="violet" />
          <StatCard
            icon={Bell}
            label={t("activeAlarms")}
            value={alarmsFailed ? t("noData") : formatNumber(alarms.filter((a) => a.status === "Active").length)}
            tone="rose"
            trailing={isRTL ? <ChevronLeft className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
            onClick={() => setActiveTab("alarms")}
          />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-transparent border-b border-border rounded-none w-full justify-start h-auto p-0 gap-2">
            {[
              { v: "overview", label: t("overview"), icon: Activity },
              { v: "telemetry", label: language === "fa" ? "آخرین داده" : language === "ar" ? "أحدث البيانات" : "Latest Data", icon: Waves },
              { v: "alarms", label: t("alarms"), icon: Bell, badge: alarms.filter((a) => a.status === "Active").length },
              { v: "rules", label: t("rules"), icon: ShieldCheck },
              
              { v: "events", label: t("events"), icon: Calendar },
              { v: "settings", label: t("settings"), icon: SettingsIcon },
            ].map(({ v, label, icon: I, badge }) => (
              <TabsTrigger key={v} value={v}
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary data-[state=active]:border-primary border-b-2 border-transparent rounded-none px-4 py-2.5 gap-2">
                <I className="h-4 w-4" />
                {label}
                {badge ? <Badge className="h-5 px-1.5 bg-rose-500/10 text-rose-600 hover:bg-rose-500/10">{badge}</Badge> : null}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* OVERVIEW */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Device Information */}
              <Card dir={isRTL ? "rtl" : "ltr"}>
                <CardHeader><CardTitle className="text-sm font-semibold">{t("deviceInformation")}</CardTitle></CardHeader>
                <CardContent className="space-y-2.5 text-sm">
                  <InfoRow label={t("deviceId")} value={device.deviceId} />
                  <InfoRow label={t("type")} value={profileLabelT(profile, t)} />
                  <InfoRow label={t("protocol")} value={device.protocol} />
                  <InfoRow label={t("gateway")} value={device.gateway || "—"} />
                  <InfoRow label={t("location")} value={<LocationCell path={device.location} />} />
                  <InfoRow label={t("created")} value={formatDate(device.createdAt, language)} />
                  {/* Through InfoRow like every other row, rather than a
                      hand-rolled copy of it that missed the RTL handling and
                      left this one line running the wrong way. */}
                  <InfoRow
                    label={t("tags")}
                    value={
                      <span className="flex flex-wrap gap-1">
                        {deviceTags.length === 0
                          ? <span className="text-muted-foreground">—</span>
                          : deviceTags.map((tg) => (
                            <Badge key={tg} variant="secondary" className={fa(tg)}>{tg}</Badge>
                          ))}
                      </span>
                    }
                  />
                  <InfoRow label={t("description")} value={device.description || "—"} className={fa(device.description || "")} />
                </CardContent>
              </Card>


              {/* Latest Values — last 5 telemetry keys (same data as the Latest Data tab) */}
              <Card>
                <CardHeader><CardTitle className="text-sm font-semibold">{t("latestValues")}</CardTitle></CardHeader>
                <CardContent>
                  {status === "offline" ? <OfflineNotice /> : (
                    <>
                      <div className="divide-y divide-border">
                        {telemetryLoading ? (
                          <div className="py-6 text-center text-sm text-muted-foreground">…</div>
                        ) : latestTelemetry.length === 0 ? (
                          <div className="py-6 text-center text-sm text-muted-foreground">{t("noData")}</div>
                        ) : latestTelemetry
                          // The five newest readings, whichever keys they came
                          // from, so a device reporting one key still fills the card.
                          .flatMap((r) => r.points.map((p, i) => ({ id: `${r.key}|${p.ts}|${i}`, key: r.key, value: p.value, at: Number(p.ts) })))
                          .sort((a, b) => b.at - a.at)
                          .slice(0, 5)
                          .map((r) => (
                            <div key={r.id} className={`flex items-center justify-between gap-3 py-2.5 ${isRTL ? "flex-row-reverse" : ""}`}>
                              <span className="min-w-0">
                                <span className="block text-sm text-muted-foreground truncate">{r.key}</span>
                                <span className="block text-xs text-muted-foreground/70">{fmtDateTime(r.at, language)}</span>
                              </span>
                              <span className="text-sm font-semibold text-foreground shrink-0 tabular-nums">{r.value}</span>
                            </div>
                          ))}
                      </div>
                      <Button variant="link" className="text-primary w-full mt-2" onClick={() => setActiveTab("telemetry")}>{t("viewAllData")}</Button>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Data reporting: what the device's own readings say about it.
                  It replaces a health score that was invented from the
                  device id and had nothing behind it. */}
              <DataReportingCard rows={latestTelemetry} loading={telemetryLoading} language={language} />
            </div>


            {/* Recent rows */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* dir spelled out: in an LTR paragraph the leading digit of
                  "6 hours ago" lands to the left of the words after it, so
                  the time column read back to front. */}
              <Card dir={isRTL ? "rtl" : "ltr"}>
                <CardHeader><CardTitle className="text-sm font-semibold">{t("recentActivity")}</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("time")}</TableHead><TableHead>{t("event")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {events.slice(0, 5).map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="text-muted-foreground">{formatRelativeTime(e.occurredAt, t, formatNumber)}</TableCell>
                          <TableCell>{activityText(e, language)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <Button variant="link" className="text-primary w-full mt-2" onClick={() => setActiveTab("events")}>{t("viewAllActivity")}</Button>
                </CardContent>
              </Card>

              {/* dir spelled out, as on the Latest Data card: the tab's
                  contents render left to right inside a right-to-left page,
                  which left the title on the wrong side and the table in
                  English column order. No-op in English. */}
              <Card dir={isRTL ? "rtl" : "ltr"}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-sm font-semibold">{t("recentAlarms")}</CardTitle>
                  <Button variant="link" className="text-primary h-auto p-0" onClick={() => setActiveTab("alarms")}>{t("viewAll")}</Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("time")}</TableHead><TableHead>{t("severity")}</TableHead><TableHead>{t("rule")}</TableHead><TableHead>{t("status")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alarms.length === 0 ? (
                        <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">{t((alarmsFailed ? "alarmsLoadFailed" : "noAlarms") as any)}</TableCell></TableRow>
                      ) : alarms.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="text-muted-foreground">{formatRelativeTime(a.time, t, formatNumber)}</TableCell>
                          <TableCell><SeverityBadge severity={a.severity} /></TableCell>
                          <TableCell>{a.name}</TableCell>
                          <TableCell><StatusBadge status={a.status} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

            </div>

            <div className="text-xs text-muted-foreground px-1">
              {t("created")}: {formatDateTime(device.createdAt, language)} &nbsp;·&nbsp;
              {t("lastUpdate")}: {formatRelativeTime(lastUpdate, t, formatNumber)}
            </div>
          </TabsContent>


          {/* TELEMETRY */}
          <TabsContent value="telemetry" className="space-y-4 mt-4">
            <TelemetryTab deviceId={device.id} />
          </TabsContent>

          {/* ALARMS */}
          <TabsContent value="alarms" className="space-y-4 mt-4">
            <DeviceAlarms device={device} />
          </TabsContent>


          {/* RULES */}
          <TabsContent value="rules" className="space-y-4 mt-4">
            <DeviceAlarmRules deviceId={device.id} />
          </TabsContent>

          {/* EVENTS */}
          <TabsContent value="events" className="space-y-4 mt-4">
            {/* Same dir treatment as the Alarms and Latest Data cards. The
                Settings tab below deliberately doesn't get it: its rows are
                InfoRows, which already flip themselves by hand, and turning
                the card would flip them back. */}
            <Card dir={isRTL ? "rtl" : "ltr"}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-sm font-semibold">{t("activityHistory")}</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="relative" dir={isRTL ? "rtl" : "ltr"}>
                    <Search className={`h-4 w-4 absolute ${isRTL ? "right-2.5" : "start-2.5"} top-1/2 -translate-y-1/2 text-muted-foreground`} />
                    <Input value={eventSearch} onChange={(e) => setEventSearch(e.target.value)} placeholder={t("searchEvents")} className={`${isRTL ? "pr-8 w-56 h-9 text-sm text-right placeholder:text-right" : "ps-8 w-56 h-9 text-sm text-left placeholder:text-left"}`} />
                  </div>
                  <Button variant="outline" size="sm" className="h-9" disabled={shownEvents.length === 0} onClick={exportEvents}><Download className="h-4 w-4 me-2" /> {t("export")}</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className={TABLE_BOX}>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>{t("time")}</TableHead><TableHead>{t("activity")}</TableHead><TableHead>{t("triggeredBy")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activitiesLoading ? (
                      <TableRowsSkeleton rows={4} columns={3} />
                    ) : shownEvents.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground">{t(events.length === 0 ? "noActivityYet" : "noResults")}</TableCell>
                      </TableRow>
                    ) : shownEvents.map((e) => (
                      <TableRow key={e.id}>
                        <TableCell className="text-muted-foreground">{formatRelativeTime(e.occurredAt, t, formatNumber)}</TableCell>
                        <TableCell>{activityText(e, language)}</TableCell>
                        <TableCell className="text-muted-foreground"><bdi>{activityActor(e, language)}</bdi></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* SETTINGS */}
          <TabsContent value="settings" className="space-y-4 mt-4">
            {/* dir spelled out, as on the Overview cards: the tab renders
                left to right inside a right-to-left page, which left the
                title, the tag row and the buttons on the wrong side. */}
            <Card dir={isRTL ? "rtl" : "ltr"}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-sm font-semibold">{t("basicSettings")}</CardTitle>
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  <Edit className="h-4 w-4 me-2" /> {t("edit")}
                </Button>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <InfoRow label={t("name")} value={device.name} />
                <InfoRow label={t("description")} value={device.description || t("noData")} />
                <InfoRow label={t("tags")} value={
                  <div className="flex flex-wrap gap-1">
                    {(deviceTags.length ? deviceTags : [t("noData")]).map((tg, i) =>
                      tg === t("noData") ? <span key={i} className="text-muted-foreground">{tg}</span> :
                      <Badge key={i} variant="secondary" className={fa(tg)}>{tg.trim()}</Badge>
                    )}
                  </div>
                } />
                <InfoRow label={t("location")} value={<LocationCell path={device.location} />} />
                <InfoRow label={t("gateway")} value={device.gateway || t("noData")} />
                <div className="flex gap-2 pt-2">
                  {/* No endpoint moves a device between locations yet. */}
                  <Button variant="outline" size="sm" disabled><MapPin className="h-4 w-4 me-2" /> {t("moveLocation")}</Button>
                </div>
              </CardContent>
            </Card>

            {/* What a person copies into the device. An access-token device signs
                in to the broker with the token as its username and no password.
                Other credential types keep their own login, below. */}
            <Card dir={isRTL ? "rtl" : "ltr"}>
              <CardHeader>
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><Network className="h-4 w-4" /> {t("deviceConnection" as any)}</CardTitle>
                <p className="text-xs text-muted-foreground">{t("deviceConnectionDesc" as any)}</p>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <CredentialRow label={t("deviceId")} value={device.deviceId} onCopy={() => copy(device.deviceId, "did")} copied={copied === "did"} />
                {token && <CredentialRow label={t("accessToken")} value={token} mask onCopy={() => copy(token, "tok")} copied={copied === "tok"} />}
                <CredentialRow label={t("mqttHost")} value="mqtt.paapeli.com" onCopy={() => copy("mqtt.paapeli.com", "host")} copied={copied === "host"} />
                <CredentialRow label={t("mqttPort")} value={credentials?.credentialType === "X509_CERTIFICATE" ? "8883 (TLS)" : "8883 (TLS), 1883"} />
                <CredentialRow label={t("mqttTopic" as any)} value="v1/devices/me/telemetry" onCopy={() => copy("v1/devices/me/telemetry", "topic")} copied={copied === "topic"} />
                {token && <CredentialRow label={t("mqttUsername")} value={t("mqttUsernameIsToken" as any)} plain />}
                {credentialsFailed && <p className="text-xs text-destructive md:col-span-2">{t("credentialsLoadFailed" as any)}</p>}
              </CardContent>
            </Card>

            <DeviceCredentialsCard deviceId={device.id} credentials={credentials} />

            <Card dir={isRTL ? "rtl" : "ltr"}>
              <CardHeader><CardTitle className="text-sm font-semibold">{t("shareWithUsers")}</CardTitle></CardHeader>
              <CardContent>
                <MembersWithAccess />
              </CardContent>
            </Card>

          </TabsContent>
        </Tabs>

        {/* === DIALOGS === */}
        <EditDeviceDialog open={editOpen} onOpenChange={setEditOpen} device={device} />
        <SendCommandDialog open={commandOpen} onOpenChange={setCommandOpen} device={device} />
        <FirmwareDialog open={firmwareOpen} onOpenChange={setFirmwareOpen} />
        <MoveLocationDialog open={moveOpen} onOpenChange={setMoveOpen} device={device} />
        <RawDataDialog open={rawOpen} onOpenChange={setRawOpen} channels={channels} seed={seed} />
        <AlertDialog open={restartOpen} onOpenChange={setRestartOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("restartThisDevice")}</AlertDialogTitle>
              <AlertDialogDescription>{t("restartDescription")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={async () => {
                if (!workspaceId || !restartCommand) return;
                try {
                  const result = await sendRestart.mutateAsync({
                    workspaceId, productKey: currentProductKey(), deviceId: device.id, command: restartCommand.commandKey, params: {},
                  });
                  if (!result.success) throw new Error(t("commandFailed"));
                  toast({ title: t("restartCommandSent"), description: device.name });
                } catch (error) {
                  toast({ title: t("error"), description: apiErrorMessage(error, t("commandFailed")), variant: "destructive" });
                }
              }}>
                {t("restart")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("deleteDeviceQuestion")}</AlertDialogTitle>
              <AlertDialogDescription>
                "<span className={fa(device.name)}>{device.name}</span>" {t("deleteDevicePermanent")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onDelete}>
                {t("delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

      </TooltipProvider>
    </UniformPage>
  );
};

// ============ Sub-components ============

const OfflineNotice = ({ compact = false }: { compact?: boolean }) => {
  const { t } = useLanguage();
  return (
    <div className={`flex flex-col items-center justify-center text-center gap-2 ${compact ? "py-6" : "py-10"}`}>
      <WifiOff className="h-8 w-8 text-muted-foreground/40" />
      <p className="text-sm font-medium">{t("offlineMetricsTitle")}</p>
      <p className="text-xs text-muted-foreground max-w-[16rem]">{t("offlineMetricsDesc")}</p>
    </div>
  );
};

const InfoRow = ({ label, value, className = "" }: { label: string; value: React.ReactNode; className?: string }) => {
  /* No hand-flipping here: the row inherits its direction from its card,
     and text-start keeps the value against the label either way. A card
     holding InfoRows has to spell its dir out — see the ones below. */
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className="text-muted-foreground w-24 shrink-0">{label}</span>
      <span className={`flex-1 text-start ${className}`}>{value}</span>
    </div>
  );
};

/* A dot and a word, as on the alarm rules and the Devices list. */
const DotLabel = ({ dot, label }: { dot: string; label: string }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
    <span className={`h-2 w-2 rounded-full ${dot}`} />
    {label}
  </span>
);

const SEVERITY_DOT: Record<string, string> = {
  Critical: "bg-destructive", High: "bg-orange-500", Medium: "bg-yellow-500", Low: "bg-blue-500",
};
const SeverityBadge = ({ severity }: { severity: string }) => {
  const { t } = useLanguage();
  const known = severity in SEVERITY_DOT;
  return <DotLabel dot={SEVERITY_DOT[severity] ?? "bg-muted-foreground"} label={known ? t(`alert${severity}` as any) : severity} />;
};

const StatusBadge = ({ status }: { status: string }) => {
  const { t } = useLanguage();
  return (
    <DotLabel
      dot={status === "Active" ? "bg-destructive" : status === "Acknowledged" ? "bg-sky-500" : "bg-emerald-500"}
      label={status === "Active" ? t("active") : status === "Acknowledged" ? t("acknowledged") : t("cleared")}
    />
  );
};

/* When the device last sent data, how many keys it reports, and how often it
   sends, all from the last 24 hours of its own telemetry. The interval is the
   median gap between its newest readings, so a capped page of points still
   gives the right answer. */
const REPORTING_L = {
  en: { title: "Data reporting", last: "Last data received", keys: "Keys reporting", every: "Sends about every", none: "No data in the last 24 hours", recent: "Sending", quiet: "Quiet for over an hour", unknown: "Not enough readings yet" },
  fa: { title: "ارسال داده", last: "آخرین داده دریافتی", keys: "کلیدهای ارسالی", every: "بازهٔ ارسال حدوداً", none: "در ۲۴ ساعت گذشته داده‌ای دریافت نشده است", recent: "در حال ارسال", quiet: "بیش از یک ساعت بدون داده", unknown: "هنوز دادهٔ کافی نیست" },
  ar: { title: "إرسال البيانات", last: "آخر بيانات مستلمة", keys: "المفاتيح المرسلة", every: "يرسل تقريبًا كل", none: "لم تصل بيانات خلال آخر ٢٤ ساعة", recent: "يرسل الآن", quiet: "بلا بيانات منذ أكثر من ساعة", unknown: "لا توجد قراءات كافية بعد" },
} as const;

const relativeTime = (ms: number, language: string) => {
  const rtf = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  const minutes = Math.round((Date.now() - ms) / 60_000);
  if (minutes < 60) return rtf.format(-Math.max(0, minutes), "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  return rtf.format(-Math.round(hours / 24), "day");
};

const intervalText = (ms: number, language: string) => {
  const unit = (value: number, u: "second" | "minute" | "hour") =>
    new Intl.NumberFormat(language, { style: "unit", unit: u, unitDisplay: "long", maximumFractionDigits: 0 }).format(value);
  if (ms < 90_000) return unit(Math.max(1, ms / 1000), "second");
  if (ms < 90 * 60_000) return unit(ms / 60_000, "minute");
  return unit(ms / 3_600_000, "hour");
};

function DataReportingCard({ rows, loading, language }: { rows: TelemetryRow[]; loading: boolean; language: string }) {
  const L = REPORTING_L[(language as keyof typeof REPORTING_L)] ?? REPORTING_L.en;
  const times = rows.flatMap((r) => r.points.map((pt) => Number(pt.ts))).filter((n) => n > 0);
  const last = times.length ? Math.max(...times) : 0;
  // Gaps between consecutive readings of each key, newest first; their median.
  const gaps = rows.flatMap((r) => {
    const ts = r.points.map((pt) => Number(pt.ts)).filter((n) => n > 0).sort((a, b) => b - a).slice(0, 50);
    return ts.slice(1).map((v, i) => ts[i] - v).filter((g) => g > 0);
  }).sort((a, b) => a - b);
  const median = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
  const fresh = last && Date.now() - last < 3_600_000;

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm font-semibold">{L.title}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <div className="py-6 text-center text-sm text-muted-foreground">…</div>
        ) : !last ? (
          <div className="py-6 text-center text-sm text-muted-foreground">{L.none}</div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <span className={`size-2.5 rounded-full ${fresh ? "bg-emerald-500" : "bg-amber-500"}`} />
              <span className="text-sm font-medium text-foreground">{fresh ? L.recent : L.quiet}</span>
            </div>
            <div className="divide-y divide-border">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-sm text-muted-foreground">{L.last}</span>
                <span className="text-sm font-semibold text-foreground" title={fmtDateTime(last, language)}>{relativeTime(last, language)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-sm text-muted-foreground">{L.keys}</span>
                <span className="text-sm font-semibold text-foreground tabular-nums">{rows.length.toLocaleString(language)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-sm text-muted-foreground">{L.every}</span>
                <span className="text-sm font-semibold text-foreground">{median ? intervalText(median, language) : L.unknown}</span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* The credential block's three cards are the API's credential types:
   accessToken → ACCESS_TOKEN, basic → MQTT_BASIC, ssl → X509_CERTIFICATE.
   MQTT_BASIC carries its clientId/userName/password as a JSON string in
   credentialsValue, and the server never returns the password. */
const securityFromCredentials = (c?: PaapeliCredentials): SecurityValue => {
  let basic: { clientId?: string; userName?: string } | null = null;
  if (c?.credentialType === "MQTT_BASIC" && c.credentialsValue) {
    try { basic = JSON.parse(c.credentialsValue); } catch { basic = null; }
  }
  return {
    method:
      c?.credentialType === "X509_CERTIFICATE" ? "ssl" : c?.credentialType === "MQTT_BASIC" ? "basic" : "accessToken",
    accessToken: c?.credentialType === "ACCESS_TOKEN" ? c.credentialsId ?? "" : "",
    clientId: basic?.clientId ?? "",
    username: basic?.userName ?? "",
    // Write-only on the server: never returned, so it starts blank.
    password: "",
    sslCert: c?.credentialType === "X509_CERTIFICATE" ? c.credentialsValue ?? "" : "",
  };
};

const credentialsRequestFor = (s: SecurityValue): UpdateDeviceCredentialsRequest => {
  switch (s.method) {
    case "basic":
      return {
        credentialType: "MQTT_BASIC",
        credentialsValue: JSON.stringify({ clientId: s.clientId.trim(), userName: s.username.trim(), password: s.password }),
      };
    case "ssl":
      return { credentialType: "X509_CERTIFICATE", credentialsValue: s.sslCert.trim() };
    default:
      // The token itself is the identifier for ACCESS_TOKEN.
      return { credentialType: "ACCESS_TOKEN", credentialsId: s.accessToken.trim() };
  }
};

/** Whether the chosen method has everything the PUT needs. */
const credentialsComplete = (s: SecurityValue) => {
  if (s.method === "basic") return !!(s.clientId.trim() && s.username.trim() && s.password);
  if (s.method === "ssl") return !!s.sslCert.trim();
  return !!s.accessToken.trim();
};

/* Settings-tab credentials: read only until Edit, then saved with
   PUT /credentials/{ws}/{pk}/{deviceId}. Replacing credentials cuts off
   anything connected with the old ones, so saving asks first. */
const DeviceCredentialsCard = ({ deviceId, credentials }: { deviceId: string; credentials?: PaapeliCredentials }) => {
  const { t, isRTL } = useLanguage();
  const { toast } = useToast();
  const workspaceId = useWorkspaceId();
  const updateCredentials = useUpdateDeviceCredentialsMutation();
  const seeded = useMemo(() => securityFromCredentials(credentials), [credentials]);
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [security, setSecurity] = useState<SecurityValue>(seeded);
  // Follow the server's values while not editing, so a refetch can't clobber edits.
  useEffect(() => { if (!editing) setSecurity(seeded); }, [seeded, editing]);
  const changed = JSON.stringify(security) !== JSON.stringify(seeded);

  const cancel = () => { setSecurity(seeded); setEditing(false); };

  const requestSave = () => {
    if (!credentialsComplete(security)) {
      toast({ title: t("error"), description: t("fillAllRequiredFields"), variant: "destructive" });
      return;
    }
    setConfirmOpen(true);
  };

  const save = async () => {
    setConfirmOpen(false);
    if (!workspaceId) {
      toast({ title: t("error"), description: t("noWorkspaceSelected"), variant: "destructive" });
      return;
    }
    try {
      await updateCredentials.mutateAsync({
        workspaceId,
        productKey: currentProductKey(),
        deviceId,
        ...credentialsRequestFor(security),
      });
      toast({ title: t("credentialsUpdated") });
      setEditing(false);
    } catch (error) {
      toast({
        title: t("error"),
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Card dir={isRTL ? "rtl" : "ltr"}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-semibold flex items-center gap-2"><Lock className="h-4 w-4" /> {t("credentialsSecurity")}</CardTitle>
        {!editing && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)} disabled={!credentials}>
            <Edit className="h-4 w-4 me-2" /> {t("editCredentials")}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <SecurityConfig value={security} onChange={setSecurity} readOnly={!editing} />
        {editing && (
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={cancel} disabled={updateCredentials.isPending}>{t("cancel")}</Button>
            <Button size="sm" onClick={requestSave} disabled={!changed || updateCredentials.isPending}>
              {t("saveChanges")}
            </Button>
          </div>
        )}
      </CardContent>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent dir={isRTL ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("editCredentials")}</AlertDialogTitle>
            <AlertDialogDescription>{t("credentialsReplaceWarning")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { void save(); }}>{t("saveChanges")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

const CredentialRow = ({ label, value, mask, plain, onCopy, copied }: { label: string; value?: string; mask?: boolean; /** Words rather than a value to copy. */ plain?: boolean; onCopy?: () => void; copied?: boolean }) => {
  const [show, setShow] = useState(false);
  // A credential the API never returns (e.g. the access token after creation)
  // arrives undefined; showing a dash beats crashing on its length.
  const text = value ?? "";
  const display = !text ? "—" : mask && !show ? "•".repeat(Math.min(text.length, 20)) : text;
  return (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-2 mt-1">
        <Input value={display} readOnly className={`h-9 ${plain ? "text-xs" : "font-mono text-xs"}`} dir={plain ? undefined : "ltr"} />
        {mask && !!text && <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" aria-label={label} onClick={() => setShow(!show)}><KeyRound className="h-4 w-4" /></Button>}
        {onCopy && !!text && <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" aria-label={label} onClick={onCopy}>{copied ? <CheckCheck className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}</Button>}
      </div>
    </div>
  );
};

/* Latest-telemetry tab (ThingsBoard-style): key/value table with select,
   pagination, delete strategy, and "show on widget → add to dashboard".
   Rows come from the device's time-series history endpoint. */

/* Telemetry timestamps, down to the second, in the reader's own calendar —
   this used to assemble a Gregorian YYYY-MM-DD by hand. */
const fmtDateTime = (ms: number, language: string) => formatDateTime(ms, language, { seconds: true });

/* The export keeps that Gregorian YYYY-MM-DD. A CSV is read by a spreadsheet
   as often as by a person, and a Jalali date in a date column parses as
   nothing at all — the calendar belongs on screen, not in the file. */
const fmtDateTimeIso = (ms: number) => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

/* Lookback windows offered on the Latest Data tab, in minutes. The history
   endpoint only takes whole hours (it clamps to 1–24), so the hour is fetched
   and the shorter windows are trimmed from it here. */
const TELEMETRY_RANGES_MIN = [1, 15, 60] as const;
const DEFAULT_TELEMETRY_RANGE_MIN = 60;
/** Hours to ask the API for, to cover a window given in minutes. */
const rangeHours = (minutes: number) => Math.max(1, Math.ceil(minutes / 60));
/* The Overview card looks a full day back, so a device that has been quiet for
   a few hours still shows its last readings. */
const OVERVIEW_RANGE_H = 24;

export interface TelemetryRow {
  key: string;
  value: string;
  updatedAt: number;
  /** Every point for this key in the lookback window, newest first. */
  points: EntityFieldItem[];
}

/* Latest telemetry rows (key/value/updatedAt) — shared by the Latest Data
   tab and the Overview "Latest Values" card so both show the same data.
   The history endpoint returns each key's points in ascending ts order, so
   the last point of every series is that key's latest value. */
const useLatestTelemetryRows = (deviceId: string | undefined, hours: number) => {
  const workspaceId = useWorkspaceId();
  const { data, isLoading, isError } = useGetDeviceTimeSeriesQuery(
    workspaceId ?? "", currentProductKey(), deviceId ?? "", hours,
  );
  const rows = useMemo<TelemetryRow[]>(
    () => Object.entries(data ?? {}).flatMap(([key, points]) => {
      const last = points[points.length - 1];
      return last ? [{ key, value: last.value, updatedAt: last.ts, points: [...points].reverse() }] : [];
    }),
    [data],
  );
  return { rows, isLoading, isError };
};

const TELE_WIDGETS = ["Tables", "Charts", "Cards", "Analogue gauges"] as const;

const TELE_L = {
  en: { actions: "Actions", addToWidget: "Add to Widget", title: "Latest Data", lastUpdate: "Last update time", key: "Key", value: "Value", selected: "telemetry units selected", showOnWidget: "Show on widget", del: "Delete", deleteStrategy: "Delete strategy", strategy: "Strategy", delAll: "Delete all data", delExcept: "Delete all data except latest value", delLatest: "Delete latest value", delPeriod: "Delete all data for time period", cancel: "Cancel", itemsPerPage: "Items per page:", of: "of", timeSeriesTable: "Time series table", realtime: "Realtime - last 1 hour", timestamp: "Timestamp", addToDashboard: "Add to dashboard", addWidget: "Add widget to dashboard", selectExisting: "Select existing dashboard", createNew: "Create new dashboard", dashboard: "Dashboard", newTitle: "New dashboard title", openDashboard: "Open dashboard", add: "Add", deleted: "Telemetry deleted", added: "Widget added to dashboard", empty: "No telemetry", search: "Search keys", export: "Export", widget: "Widget", noDashboards: "No dashboards available", deleteOneTitle: "Delete telemetry?", deleteOneDesc: "This telemetry key will be permanently removed:", exported: "Data exported", range1m: "Last 1 minute", range15m: "Last 15 minutes", range60m: "Last 1 hour" },
  fa: { actions: "عملیات", addToWidget: "افزودن به ویجت", title: "آخرین داده", lastUpdate: "زمان آخرین به‌روزرسانی", key: "کلید", value: "مقدار", selected: "تله‌متری انتخاب شد", showOnWidget: "نمایش در ویجت", del: "حذف", deleteStrategy: "راهبرد حذف", strategy: "راهبرد", delAll: "حذف همه‌ی داده‌ها", delExcept: "حذف همه‌ی داده‌ها به‌جز آخرین مقدار", delLatest: "حذف آخرین مقدار", delPeriod: "حذف داده‌ها برای یک بازه‌ی زمانی", cancel: "انصراف", itemsPerPage: "تعداد در هر صفحه:", of: "از", timeSeriesTable: "جدول سری‌زمانی", realtime: "زنده - یک ساعت اخیر", timestamp: "زمان", addToDashboard: "افزودن به داشبورد", addWidget: "افزودن ویجت به داشبورد", selectExisting: "انتخاب داشبورد موجود", createNew: "ایجاد داشبورد جدید", dashboard: "داشبورد", newTitle: "عنوان داشبورد جدید", openDashboard: "باز کردن داشبورد", add: "افزودن", deleted: "تله‌متری حذف شد", added: "ویجت به داشبورد اضافه شد", empty: "تله‌متری وجود ندارد", search: "جستجوی کلید", export: "خروجی", widget: "ویجت", noDashboards: "داشبوردی وجود ندارد", deleteOneTitle: "این داده حذف شود؟", deleteOneDesc: "این کلید تله‌متری برای همیشه حذف می‌شود:", exported: "خروجی داده‌ها گرفته شد", range1m: "۱ دقیقه اخیر", range15m: "۱۵ دقیقه اخیر", range60m: "۱ ساعت اخیر" },
  ar: { actions: "إجراءات", addToWidget: "إضافة إلى وِدجت", title: "أحدث البيانات", lastUpdate: "وقت آخر تحديث", key: "المفتاح", value: "القيمة", selected: "وحدة قياس محددة", showOnWidget: "عرض في وِدجت", del: "حذف", deleteStrategy: "استراتيجية الحذف", strategy: "الاستراتيجية", delAll: "حذف كل البيانات", delExcept: "حذف كل البيانات عدا آخر قيمة", delLatest: "حذف آخر قيمة", delPeriod: "حذف البيانات لفترة زمنية", cancel: "إلغاء", itemsPerPage: "عناصر لكل صفحة:", of: "من", timeSeriesTable: "جدول السلاسل الزمنية", realtime: "مباشر - آخر ساعة", timestamp: "الطابع الزمني", addToDashboard: "إضافة إلى اللوحة", addWidget: "إضافة وِدجت إلى اللوحة", selectExisting: "اختر لوحة موجودة", createNew: "إنشاء لوحة جديدة", dashboard: "اللوحة", newTitle: "عنوان اللوحة الجديدة", openDashboard: "فتح اللوحة", add: "إضافة", deleted: "تم حذف القياس", added: "تمت إضافة الوِدجت", empty: "لا توجد قياسات", search: "بحث المفاتيح", export: "تصدير", widget: "وِدجت", noDashboards: "لا توجد لوحات", deleteOneTitle: "حذف هذا القياس؟", deleteOneDesc: "سيتم حذف مفتاح القياس هذا نهائيًا:", exported: "تم تصدير البيانات", range1m: "آخر دقيقة", range15m: "آخر ١٥ دقيقة", range60m: "آخر ساعة" },
} as const;

const WIDGET_COLORS = ["hsl(28 100% 50%)", "hsl(197 100% 40%)", "hsl(160 84% 39%)", "hsl(280 70% 55%)", "hsl(340 80% 55%)"];
/** One telemetry point as the Latest Data tab lists it. */
type PreviewRow = { key: string; value: string; updatedAt: number };

/** The newest point for a key. */
const latestRow = (rows: PreviewRow[], k: string) =>
  rows.reduce<PreviewRow | undefined>((best, r) => (r.key === k && (!best || r.updatedAt > best.updatedAt) ? r : best), undefined);

const numVal = (rows: PreviewRow[], k: string) => toNumber(latestRow(rows, k)?.value);

function TeleGauge({ label, pct, value }: { label: string; pct: number; value: string }) {
  const C = Math.PI * 40;
  const [on, setOn] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(id); }, []);
  return (
    <div className="flex flex-col items-center rounded-xl border border-border p-3">
      <svg viewBox="0 0 100 58" className="w-full max-w-[130px]">
        <path d="M10 54 A40 40 0 0 1 90 54" fill="none" stroke="hsl(var(--muted))" strokeWidth="9" strokeLinecap="round" />
        <path d="M10 54 A40 40 0 0 1 90 54" fill="none" stroke="hsl(28 100% 50%)" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={on ? C * (1 - pct / 100) : C} style={{ transition: "stroke-dashoffset 1s ease" }} />
      </svg>
      <p className="-mt-1 text-lg font-bold text-primary">{value}</p>
      <p className="w-full truncate text-center text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/* Preview shown in the "Add to Widget" dialog — switches on the chosen
   widget bundle (Tables / Charts / Cards / Analogue gauges). */
function TeleWidgetPreview({ type, keys, rows, timestampLabel }: { type: string; keys: string[]; rows: PreviewRow[]; timestampLabel: string }) {
  const { language } = useLanguage();
  const numericKeys = keys.filter((k) => rows.some((r) => r.key === k && toNumber(r.value) !== null));
  // The real points of the selected keys, merged on timestamp, oldest first.
  const series = useMemo(() => {
    const byTs = new Map<number, Record<string, number>>();
    rows.forEach((r) => {
      if (!numericKeys.includes(r.key)) return;
      const y = toNumber(r.value);
      if (y === null) return;
      const point = byTs.get(r.updatedAt) ?? { t: r.updatedAt };
      point[r.key] = y;
      byTs.set(r.updatedAt, point);
    });
    return [...byTs.values()].sort((a, b) => a.t - b.t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, keys.join(",")]);
  // Distinct timestamps of the selected keys, newest first, for the table preview.
  const tableTimes = [...new Set(rows.filter((r) => keys.includes(r.key)).map((r) => r.updatedAt))]
    .sort((a, b) => b - a)
    .slice(0, 50);

  if (type === "Charts") {
    return (
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series}>
            <defs>
              {numericKeys.map((k, i) => (
                <linearGradient key={k} id={`tg-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={WIDGET_COLORS[i % WIDGET_COLORS.length]} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={WIDGET_COLORS[i % WIDGET_COLORS.length]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis dataKey="t" hide />
            <YAxis width={32} tick={{ fontSize: 11 }} />
            <RTooltip labelFormatter={(ts) => fmtDateTime(Number(ts), language)} />
            {numericKeys.map((k, i) => (
              <Area key={k} type="monotone" dataKey={k} connectNulls stroke={WIDGET_COLORS[i % WIDGET_COLORS.length]} strokeWidth={2} fill={`url(#tg-${i})`} isAnimationActive animationDuration={900} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "Cards") {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {keys.map((k, i) => (
          <div key={k} className="rounded-xl border border-border p-4">
            <p className="truncate text-xs text-muted-foreground">{k}</p>
            <p className="mt-1 text-2xl font-bold text-primary">{latestRow(rows, k)?.value ?? "—"}</p>
            <div className="mt-2 h-8">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series}>
                  <Area type="monotone" dataKey={numericKeys.includes(k) ? k : numericKeys[0]} stroke={WIDGET_COLORS[i % WIDGET_COLORS.length]} strokeWidth={1.5} fill={WIDGET_COLORS[i % WIDGET_COLORS.length]} fillOpacity={0.15} isAnimationActive />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (type === "Analogue gauges") {
    const gk = (numericKeys.length ? numericKeys : keys).slice(0, 6);
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {gk.map((k) => {
          const base = numVal(rows, k) ?? 60;
          const pct = Math.max(4, Math.min(100, base > 100 ? base % 100 : base));
          return <TeleGauge key={k} label={k} pct={pct} value={latestRow(rows, k)?.value ?? "—"} />;
        })}
      </div>
    );
  }


  // Tables (default)
  return (
    <div className="max-h-72 overflow-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead>{timestampLabel}</TableHead>
            {keys.map((k) => <TableHead key={k}>{k}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {tableTimes.map((ts) => (
            <TableRow key={ts}>
              <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDateTime(ts, language)}</TableCell>
              {keys.map((k) => <TableCell key={k}>{rows.find((x) => x.key === k && x.updatedAt === ts)?.value ?? "—"}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const TelemetryTab = ({ deviceId }: { deviceId: string }) => {
  const { language, isRTL, t } = useLanguage();
  const L = TELE_L[(language as "en" | "fa" | "ar")] ?? TELE_L.en;
  const { toast } = useToast();
  const { items: dashboards } = useDashboards();

  // The range is in minutes; the API is asked for whole hours around it.
  const [range, setRange] = useState(String(DEFAULT_TELEMETRY_RANGE_MIN));
  const { rows: fetchedRows, isLoading } = useLatestTelemetryRows(deviceId, rangeHours(Number(range)));

  // There is no telemetry delete endpoint yet, so deletes only hide rows locally.
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
  // One row per data point the API returned, not one per key, kept to the
  // chosen window since the API's shortest lookback is an hour.
  const rows = useMemo(
    () => {
      const since = Date.now() - Number(range) * 60_000;
      return fetchedRows
        .flatMap((r) => r.points.map((p, i) => ({ id: `${r.key}|${p.ts}|${i}`, key: r.key, value: p.value, updatedAt: p.ts })))
        .filter((r) => r.updatedAt >= since && !removedIds.has(r.id));
    },
    [fetchedRows, removedIds, range],
  );
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newestFirst, setNewestFirst] = useState(true);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [strategy, setStrategy] = useState("all");
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [widgetType, setWidgetType] = useState<string>(TELE_WIDGETS[0]);
  const [addOpen, setAddOpen] = useState(false);
  const [dashMode, setDashMode] = useState<"existing" | "new">("existing");
  const [existingDash, setExistingDash] = useState("");
  const [newDash, setNewDash] = useState("");
  const [openDash, setOpenDash] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...rows]
      .filter((r) => !q || r.key.toLowerCase().includes(q))
      // One timeline across every key, not a block per key; the key only
      // breaks ties so points sharing a timestamp keep a stable order.
      .sort((a, b) => (newestFirst ? b.updatedAt - a.updatedAt : a.updatedAt - b.updatedAt) || a.key.localeCompare(b.key));
  }, [rows, newestFirst, query]);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(currentPage, totalPages);
  const startIndex = (page - 1) * pageSize;
  const pageRows = filtered.slice(startIndex, startIndex + pageSize);

  const allOnPageChecked = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id));
  const toggleAll = () => setSelected((prev) => {
    const next = new Set(prev);
    if (allOnPageChecked) pageRows.forEach((r) => next.delete(r.id));
    else pageRows.forEach((r) => next.add(r.id));
    return next;
  });
  const toggleOne = (k: string) => setSelected((prev) => {
    const n = new Set(prev);
    if (n.has(k)) n.delete(k); else n.add(k);
    return n;
  });

  // Bulk delete keeps the strategy dialog; single-row delete is a plain confirm.
  const confirmBulkDelete = () => {
    const ids = [...selected];
    setRemovedIds((prev) => new Set([...prev, ...ids]));
    setSelected(new Set());
    setDeleteOpen(false);
    toast({ title: L.deleted });
  };
  const confirmRowDelete = () => {
    if (!confirmKey) return;
    const k = confirmKey;
    setRemovedIds((prev) => new Set(prev).add(k));
    setSelected((prev) => { const n = new Set(prev); n.delete(k); return n; });
    setConfirmKey(null);
    toast({ title: L.deleted });
  };

  const exportCsv = () => {
    const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
    const header = [L.timestamp, L.key, L.value].map(esc).join(",");
    const body = filtered.map((r) => [fmtDateTimeIso(r.updatedAt), r.key, r.value].map(esc).join(",")).join("\n");
    const blob = new Blob(["﻿" + header + "\n" + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "latest-data.csv"; a.click();
    URL.revokeObjectURL(url);
    toast({ title: L.exported });
  };

  // The widget preview works per telemetry key, whichever of its rows were ticked.
  const selectedKeys = [...new Set(rows.filter((r) => selected.has(r.id)).map((r) => r.key))];
  const confirmRow = rows.find((r) => r.id === confirmKey);
  const confirmAdd = () => { setAddOpen(false); toast({ title: L.added }); };

  return (
    <>
      {/* dir spelled out on the card rather than left to inherit: the tab's
          contents were rendering left-to-right inside a right-to-left page,
          which put the card title and the checkbox column on the wrong side.
          Stating it here makes the whole card mirror as one — header, table
          columns and all — and is a no-op in English. */}
      <Card dir={isRTL ? "rtl" : "ltr"}>
        {/* Toolbar (search + export), matching the Events tab */}
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <CardTitle className="text-sm font-semibold">{L.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={range} onValueChange={(v) => { setRange(v); setCurrentPage(1); }}>
              <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TELEMETRY_RANGES_MIN.map((m) => (
                  <SelectItem key={m} value={String(m)}>{L[`range${m}m`]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="relative" dir={isRTL ? "rtl" : "ltr"}>
              <Search className={`h-4 w-4 absolute ${isRTL ? "right-2.5" : "start-2.5"} top-1/2 -translate-y-1/2 text-muted-foreground`} />
              <Input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
                placeholder={L.search}
                className={`${isRTL ? "pr-8 w-56 h-9 text-sm text-right placeholder:text-right" : "ps-8 w-56 h-9 text-sm text-left placeholder:text-left"}`}
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm"><Download className="h-4 w-4 me-2" /> {L.export} <ChevronDown className="h-4 w-4 ms-1" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={exportCsv}><FileText className="h-4 w-4 me-2" /> .CSV</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {/* Actions — disabled until rows are selected (like the device list) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={selected.size === 0}>{L.actions} <ChevronDown className="h-4 w-4 ms-1" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setWidgetOpen(true)}><LayoutGrid className="h-4 w-4 me-2" /> {L.addToWidget}</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setStrategy("all"); setDeleteOpen(true); }} className="text-destructive focus:text-destructive"><Trash2 className="h-4 w-4 me-2" /> {L.del}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-10"><Checkbox checked={allOnPageChecked} onCheckedChange={toggleAll} /></TableHead>
                <TableHead>
                  <button className="inline-flex items-center gap-1" onClick={() => setNewestFirst((n) => !n)}>
                    {L.timestamp} {newestFirst ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />}
                  </button>
                </TableHead>
                <TableHead>{L.key}</TableHead>
                <TableHead>{L.value}</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.map((r) => (
                <TableRow key={r.id} data-state={selected.has(r.id) ? "selected" : undefined}>
                  <TableCell><Checkbox checked={selected.has(r.id)} onCheckedChange={() => toggleOne(r.id)} /></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDateTime(r.updatedAt, language)}</TableCell>
                  <TableCell className="font-medium">{r.key}</TableCell>
                  {/* A reading is a number, and a lone "-3" in an RTL cell
                      renders with the sign on the wrong end. */}
                  <TableCell className="tabular-nums" dir="ltr">{r.value}</TableCell>
                  <TableCell>
                    <button onClick={() => setConfirmKey(r.id)} className="text-muted-foreground hover:text-destructive" aria-label={L.del}><Trash2 className="h-4 w-4" /></button>
                  </TableCell>
                </TableRow>
              ))}
              {isLoading && <TableRowsSkeleton rows={4} columns={5} />}
              {!isLoading && pageRows.length === 0 && (
                <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">{L.empty}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>

          {/* Pagination — same pattern as the device list */}
          {total > pageSize && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{t("rowsPerPage")}</span>
                <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setCurrentPage(1); }}>
                  <SelectTrigger className="w-[72px] h-9"><SelectValue /></SelectTrigger>
                  <SelectContent position="popper" className="min-w-[70px]" sideOffset={4}>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-sm text-muted-foreground ml-3">{startIndex + 1}-{Math.min(startIndex + pageSize, total)} {t("of")} {total}</span>
              </div>
              <SmartPagination currentPage={page} totalPages={totalPages} onChange={setCurrentPage} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bulk delete — strategy dialog (from the selection bar) */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent dir={isRTL ? "rtl" : "ltr"}>
          <DialogHeader><DialogTitle>{L.deleteStrategy}</DialogTitle></DialogHeader>
          <div className="space-y-2 py-2">
            <Label>{L.strategy}</Label>
            <Select value={strategy} onValueChange={setStrategy}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{L.delAll}</SelectItem>
                <SelectItem value="except">{L.delExcept}</SelectItem>
                <SelectItem value="latest">{L.delLatest}</SelectItem>
                <SelectItem value="period">{L.delPeriod}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>{L.cancel}</Button>
            <Button variant="destructive" onClick={confirmBulkDelete}>{L.del}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Single-row delete — plain confirmation */}
      <AlertDialog open={!!confirmKey} onOpenChange={(o) => { if (!o) setConfirmKey(null); }}>
        <AlertDialogContent dir={isRTL ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{L.deleteOneTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {L.deleteOneDesc} <span className="font-medium text-foreground">{confirmRow ? `${confirmRow.key} · ${fmtDateTime(confirmRow.updatedAt, language)}` : ""}</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{L.cancel}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmRowDelete}>{L.del}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Show on widget dialog */}
      <Dialog open={widgetOpen} onOpenChange={setWidgetOpen}>
        <DialogContent dir={isRTL ? "rtl" : "ltr"} className="max-w-2xl">
          <DialogHeader><DialogTitle>{L.addToWidget}</DialogTitle></DialogHeader>
          <div className={`flex items-center gap-2 ${isRTL ? "justify-start" : "justify-end"}`}>
            <span className="text-sm text-muted-foreground">{L.widget}</span>
            <Select value={widgetType} onValueChange={setWidgetType}>
              <SelectTrigger className="h-8 w-52"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TELE_WIDGETS.map((w) => <SelectItem key={w} value={w}>{w}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="py-1">
            <TeleWidgetPreview type={widgetType} keys={selectedKeys} rows={rows} timestampLabel={L.timestamp} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWidgetOpen(false)}>{L.cancel}</Button>
            <Button onClick={() => { setWidgetOpen(false); setAddOpen(true); }}><LayoutGrid className="h-4 w-4 me-2" /> {L.addToDashboard}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add to dashboard dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent dir={isRTL ? "rtl" : "ltr"} className="max-w-xl">
          <DialogHeader><DialogTitle>{L.addWidget}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
            <button type="button" onClick={() => setDashMode("existing")} className={`rounded-lg border p-3 text-start ${dashMode === "existing" ? "border-primary ring-1 ring-primary" : "border-border"}`}>
              <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                <span className={`h-3.5 w-3.5 rounded-full border ${dashMode === "existing" ? "border-primary bg-primary" : "border-input"}`} /> {L.selectExisting}
              </div>
              {dashboards.length === 0 ? (
                <div className="flex h-9 items-center rounded-md border border-input px-3 text-sm text-muted-foreground">{L.noDashboards}</div>
              ) : (
                <Select value={existingDash} onValueChange={setExistingDash} disabled={dashMode !== "existing"}>
                  <SelectTrigger><SelectValue placeholder={L.dashboard} /></SelectTrigger>
                  <SelectContent>
                    {dashboards.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            </button>
            <button type="button" onClick={() => setDashMode("new")} className={`rounded-lg border p-3 text-start ${dashMode === "new" ? "border-primary ring-1 ring-primary" : "border-border"}`}>
              <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                <span className={`h-3.5 w-3.5 rounded-full border ${dashMode === "new" ? "border-primary bg-primary" : "border-input"}`} /> {L.createNew}
              </div>
              <Input placeholder={L.newTitle} disabled={dashMode !== "new"} value={newDash} onChange={(e) => setNewDash(e.target.value)} />
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={openDash} onCheckedChange={(v) => setOpenDash(!!v)} /> {L.openDashboard}</label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>{L.cancel}</Button>
            <Button onClick={confirmAdd} disabled={dashMode === "existing" ? !existingDash : !newDash.trim()}>{L.add}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

const Checkmark = ({ on }: { on: boolean }) => (
  <span className={`me-2 h-4 w-4 rounded border flex items-center justify-center ${on ? "bg-primary border-primary text-primary-foreground" : "border-input"}`}>
    {on && <CheckCheck className="h-3 w-3" />}
  </span>
);

const DeviceAlarms = ({ device }: { device: UserDevice }) => {
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const { t, isRTL, formatNumber } = useLanguage();
  const workspaceId = useWorkspaceId();
  const { rows, isLoading, isError, refetch } = useDeviceAlarmRows(device?.id);
  const alarmActions = useAlarmActions(workspaceId, currentProductKey());
  const filtered = rows.filter(a =>
    (severity === "all" || a.severity.toLowerCase() === severity) &&
    (status === "all" || a.status.toLowerCase() === status)
  );
  const { toast } = useToast();
  const selection = useRowSelection(filtered.filter((a) => a.status !== "Cleared").map((a) => a.id));
  const picked = filtered.filter((a) => selection.ids.includes(a.id));

  const runPicked = async (kind: AlarmAction) => {
    const targets = picked.filter((a) => kind === "clear" || a.status === "Active");
    if (targets.length === 0) return;
    const { done, failedIds, firstError } = await alarmActions.runMany(kind, targets.map((a) => ({ id: a.id, deviceId: device.id })));
    selection.set(failedIds);
    if (done > 0) toast({ title: kind === "ack" ? t("alarmAcknowledged") : t("alarmCleared"), description: formatNumber(done) });
    if (firstError) toast({ title: t("error"), description: apiErrorMessage(firstError, t("error")), variant: "destructive" });
  };

  const runAlarmAction = async (
    kind: AlarmAction,
    alarm: AlarmRow,
  ) => {
    if (!workspaceId) {
      toast({ title: t("error"), description: t("noWorkspaceSelected"), variant: "destructive" });
      return;
    }
    try {
      await alarmActions.run(kind, alarm.id, device.id);
      toast({
        title: kind === "ack" ? t("alarmAcknowledged") : t("alarmCleared"),
        description: alarm.name,
      });
    } catch (error) {
      toast({
        title: t("error"),
        description: apiErrorMessage(error, t("error")),
        variant: "destructive",
      });
    }
  };
  return (
    /* dir spelled out, as on this page's other cards: the tab's contents
       render left to right inside a right-to-left page, which left the title
       on the wrong side and the table in English column order. */
    <Card dir={isRTL ? "rtl" : "ltr"}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-sm font-semibold">{t("alarms")}</CardTitle>
        <div className="flex flex-wrap gap-2">
          {selection.count > 0 && (
            <>
              <Button variant="outline" size="sm" className="h-9" disabled={alarmActions.bulkBusy || !picked.some((a) => a.status === "Active")} onClick={() => void runPicked("ack")}>
                {t("acknowledge")} ({formatNumber(picked.filter((a) => a.status === "Active").length)})
              </Button>
              <Button variant="outline" size="sm" className="h-9" disabled={alarmActions.bulkBusy} onClick={() => void runPicked("clear")}>
                {t("clearAlarm")} ({formatNumber(selection.count)})
              </Button>
            </>
          )}
          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="h-9 w-36 text-sm"><SelectValue placeholder={t("severity")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allSeverity")}</SelectItem>
              <SelectItem value="critical">{t("alertCritical")}</SelectItem>
              <SelectItem value="high">{t("alertHigh")}</SelectItem>
              <SelectItem value="medium">{t("alertMedium")}</SelectItem>
              <SelectItem value="low">{t("alertLow")}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-40 text-sm"><SelectValue placeholder={t("status")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allStatus")}</SelectItem>
              <SelectItem value="active">{t("active")}</SelectItem>
              <SelectItem value="acknowledged">{t("acknowledged")}</SelectItem>
              <SelectItem value="cleared">{t("cleared")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {isError ? <LoadFailed onRetry={() => void refetch()} /> : (
        <div className={TABLE_BOX}>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <SelectAllHead selection={selection} label={t("selectAll" as any)} />
              <TableHead>{t("time")}</TableHead><TableHead>{t("severity")}</TableHead>
              <TableHead>{t("rule")}</TableHead><TableHead>{t("status")}</TableHead>
              <TableHead className="text-end">{t("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(a => (
              <TableRow key={a.id}>
                <SelectCell selection={selection} id={a.id} label={a.name} disabled={a.status === "Cleared"} />
                <TableCell className="text-muted-foreground">{formatRelativeTime(a.time, t, formatNumber)}</TableCell>
                <TableCell><SeverityBadge severity={a.severity} /></TableCell>
                <TableCell>{a.name}</TableCell>
                <TableCell><StatusBadge status={a.status} /></TableCell>
                <TableCell className="text-end">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {/* Acknowledging a cleared alarm, or clearing a cleared one,
                          is not something the backend has anything to do. */}
                      <DropdownMenuItem
                        disabled={a.status !== "Active" || alarmActions.busyId === a.id}
                        onClick={() => runAlarmAction("ack", a)}
                      >{t("acknowledge")}</DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={a.status === "Cleared" || alarmActions.busyId === a.id}
                        onClick={() => runAlarmAction("clear", a)}
                      >{t("clearAlarm")}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {isLoading && <TableRowsSkeleton rows={4} columns={6} />}
            {!isLoading && filtered.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">{t("noAlarms")}</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
        </div>
        )}
      </CardContent>
    </Card>
  );
};

// ===== Dialogs / Sheets =====


/* Credentials are not edited from the device sheet; the Settings tab's
   credentials card (DeviceCredentialsCard) edits them. */

export const EditDeviceDialog = ({ open, onOpenChange, device }: any) => {
  const { isRTL, t } = useLanguage();
  const { toast } = useToast();
  const workspaceId = useWorkspaceId();
  const editDevice = useEditDeviceMutation();
  const [name, setName] = useState(device?.name || "");
  const [desc, setDesc] = useState(device?.description || "");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>(
    device?.tags?.split(",").map((t: string) => t.trim()).filter(Boolean) || [],
  );

  useEffect(() => {
    setName(device?.name || "");
    setDesc(device?.description || "");
    setTags(device?.tags?.split(",").map((t: string) => t.trim()).filter(Boolean) || []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device, open]);

  const addTag = () => {
    const v = tagInput.trim();
    if (v && !tags.includes(v)) setTags([...tags, v]);
    setTagInput("");
  };

  if (!device) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={isRTL ? "left" : "right"} dir={isRTL ? "rtl" : "ltr"} className="w-full sm:max-w-lg flex flex-col">
        <SheetHeader className={isRTL ? "text-right sm:text-right" : "text-left sm:text-left"}>
          <SheetTitle>{t("editDeviceTitle")}</SheetTitle>
          <SheetDescription>{t("updateDeviceInfo")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 py-4 flex-1 overflow-y-auto">
          <div>
            <Label>{t("name")}</Label>
            <Input value={name} onChange={e => setName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>{t("descriptionLabel")}</Label>
            <Textarea value={desc} onChange={e => setDesc(e.target.value)} className="mt-1" rows={3} />
          </div>
          <div>
            <Label>{t("tagsLabel")}</Label>
            <div className="mt-1 flex flex-wrap gap-1 border border-input rounded-md p-2 min-h-[42px] focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring focus-within:border-transparent">
              {tags.map(tg => (
                <span key={tg} className="inline-flex items-center gap-1 rounded bg-primary/10 text-primary px-2 py-0.5 text-xs">
                  {tg}
                  <button onClick={() => setTags(tags.filter(x => x !== tg))}><XIcon className="h-3 w-3" /></button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); } }}
                onBlur={addTag}
                className="flex-1 min-w-[80px] outline-none bg-transparent text-sm"
                placeholder={t("addTagPlaceholder")}
              />
            </div>
          </div>
          {/* Credentials are not editable here: replacing them cuts off
              whatever is connected with the old ones. They are edited, behind
              a confirmation, on the Settings tab. */}
          <div>
            <Label className="mb-2 block">{t("shareWithUsers")}</Label>
            <MembersWithAccess />
          </div>
        </div>
        <SheetFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("cancel")}</Button>
          {/* PUT /devices/{ws}/{pk} takes name, label and description; the
              tags go in `label`. */}
          <Button
            disabled={editDevice.isPending || !name.trim()}
            onClick={async () => {
              if (!workspaceId) {
                toast({ title: t("error"), description: t("noWorkspaceSelected"), variant: "destructive" });
                return;
              }
              // Tags travel as the API's `label`, comma-separated (max 255).
              const pending = tagInput.trim();
              const label = (pending && !tags.includes(pending) ? [...tags, pending] : tags).join(", ");
              if (label.length > 255) {
                toast({ title: t("error"), description: t("tagsTooLong"), variant: "destructive" });
                return;
              }
              try {
                await editDevice.mutateAsync({
                  workspaceId,
                  productKey: currentProductKey(),
                  id: device.id,
                  name: name.trim(),
                  // Sent even when empty, so removing every tag clears them.
                  label,
                  description: desc.trim() || undefined,
                });
                toast({ title: t("editDeviceTitle") });
                onOpenChange(false);
              } catch (error) {
                toast({
                  title: t("error"),
                  description: error instanceof Error ? error.message : t("error"),
                  variant: "destructive",
                });
              }
            }}
          >{t("save")}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};


/* Commands are catalog-backed: a device accepts whatever its device type
   declares in the product command catalog, and each entry carries a JSON
   Schema for its parameters. Turn that schema's properties into a skeleton
   body so the operator edits values instead of guessing field names. */
const paramSkeleton = (schema?: Record<string, unknown>): string => {
  const props = (schema?.properties ?? {}) as Record<string, any>;
  const keys = Object.keys(props);
  if (keys.length === 0) return "";
  const body: Record<string, unknown> = {};
  for (const key of keys) {
    const prop = props[key] ?? {};
    body[key] =
      prop.default ??
      prop.example ??
      (prop.type === "number" || prop.type === "integer"
        ? 0
        : prop.type === "boolean"
          ? false
          : "");
  }
  return JSON.stringify(body, null, 2);
};

const schemaProperties = (schema?: Record<string, unknown>) =>
  Object.keys((schema?.properties ?? {}) as Record<string, unknown>);

/** Activity types the gateway records for a command's lifecycle. */
const COMMAND_ACTIVITY_TYPES = new Set(["COMMAND_SENT", "COMMAND_SUCCEEDED", "COMMAND_FAILED"]);

const DEFAULT_COMMAND_FORM = {
  commandKey: "",
  label: "",
  description: "",
  dispatchMethod: "",
  parameterSchema: '{\n  "type": "object",\n  "properties": {}\n}',
  enabled: true,
  oneWay: true,
  queueIfOffline: false,
  timeoutMs: 10000,
  retries: 3,
};
type CommandForm = typeof DEFAULT_COMMAND_FORM;

const clampInt = (v: string, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number(v) || 0)));

/* Add / edit / delete a device type's command catalog —
   /products/{productKey}/device-types/{deviceType}/commands. */
const CommandCatalogManager = ({ deviceType, commands }: { deviceType: string; commands: PaapeliProductDeviceCommand[] }) => {
  const { t, isRTL } = useLanguage();
  const { toast } = useToast();
  const createCommand = useCreateProductDeviceCommandMutation();
  const editCommand = useEditProductDeviceCommandMutation();
  const deleteCommand = useDeleteProductDeviceCommandMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [form, setForm] = useState<CommandForm>(DEFAULT_COMMAND_FORM);
  const [confirmDelete, setConfirmDelete] = useState<PaapeliProductDeviceCommand | null>(null);
  const set = <K extends keyof CommandForm>(k: K, v: CommandForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  const fail = (error: unknown) =>
    toast({ title: t("error"), description: error instanceof Error ? error.message : t("error"), variant: "destructive" });

  const openCreate = () => {
    setEditingKey(null);
    setForm(DEFAULT_COMMAND_FORM);
    setFormOpen(true);
  };

  // The dispatch settings are write-only — the API never returns them — so an
  // edit starts them from the defaults and leaves the dispatch method blank
  // rather than guessing it.
  const openEdit = (c: PaapeliProductDeviceCommand) => {
    setEditingKey(c.commandKey);
    setForm({
      ...DEFAULT_COMMAND_FORM,
      commandKey: c.commandKey,
      label: c.label,
      description: c.description ?? "",
      parameterSchema: JSON.stringify(c.parameterSchema ?? { type: "object", properties: {} }, null, 2),
      enabled: c.enabled,
    });
    setFormOpen(true);
  };

  const save = async () => {
    if (!form.commandKey.trim() || !form.label.trim() || !form.dispatchMethod.trim()) {
      toast({ title: t("error"), description: t("commandRequiredFields"), variant: "destructive" });
      return;
    }
    let parameterSchema: Record<string, unknown>;
    try {
      parameterSchema = JSON.parse(form.parameterSchema.trim() || "{}");
      if (!parameterSchema || typeof parameterSchema !== "object" || Array.isArray(parameterSchema)) throw new Error();
    } catch {
      toast({ title: t("error"), description: t("invalidSchemaJson"), variant: "destructive" });
      return;
    }
    const body = {
      label: form.label.trim(),
      description: form.description.trim() || undefined,
      dispatchMethod: form.dispatchMethod.trim(),
      parameterSchema,
      oneWay: form.oneWay,
      queueIfOffline: form.queueIfOffline,
      timeoutMs: form.timeoutMs,
      retries: form.retries,
      enabled: form.enabled,
    };
    try {
      if (editingKey) {
        await editCommand.mutateAsync({ productKey: currentProductKey(), deviceType, commandKey: editingKey, ...body });
      } else {
        await createCommand.mutateAsync({ productKey: currentProductKey(), deviceType, commandKey: form.commandKey.trim(), ...body });
      }
      toast({ title: t("commandSaved"), description: body.label });
      setFormOpen(false);
    } catch (error) {
      fail(error);
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    const c = confirmDelete;
    try {
      await deleteCommand.mutateAsync({ productKey: currentProductKey(), deviceType, commandKey: c.commandKey });
      toast({ title: t("commandDeleted"), description: c.label });
    } catch (error) {
      fail(error);
    } finally {
      setConfirmDelete(null);
    }
  };

  const saving = createCommand.isPending || editCommand.isPending;

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <Label>{t("manageCommands")}</Label>
        <Button variant="outline" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4 me-1" /> {t("addCommand")}
        </Button>
      </div>
      <div className="border rounded-md divide-y divide-border">
        {commands.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">{t("noCommandsAvailable")}</p>
        ) : commands.map((c) => (
          <div key={c.commandKey} className="flex items-center gap-2 px-3 py-2">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{c.label}</div>
              <div className="text-xs text-muted-foreground font-mono truncate" dir="ltr">{c.commandKey}</div>
            </div>
            {!c.enabled && <Badge variant="outline" className="text-xs font-normal">{t("disabled")}</Badge>}
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)} aria-label={t("editCommand")}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setConfirmDelete(c)} aria-label={t("delete")}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir={isRTL ? "rtl" : "ltr"}>
          <DialogHeader>
            <DialogTitle>{editingKey ? t("editCommand") : t("addCommand")}</DialogTitle>
            {editingKey && <DialogDescription>{t("dispatchWriteOnly")}</DialogDescription>}
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("commandKey")}</Label>
              <Input value={form.commandKey} onChange={(e) => set("commandKey", e.target.value)} disabled={!!editingKey} className="mt-1 font-mono" dir="ltr" placeholder="setLocationInterval" />
            </div>
            <div>
              <Label>{t("commandLabel")}</Label>
              <Input value={form.label} onChange={(e) => set("label", e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>{t("description")}</Label>
              <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} className="mt-1" />
            </div>
            <div>
              <Label>{t("dispatchMethod")}</Label>
              <Input value={form.dispatchMethod} onChange={(e) => set("dispatchMethod", e.target.value)} className="mt-1 font-mono" dir="ltr" placeholder="setLocationInterval" />
            </div>
            <div>
              <Label>{t("parameterSchema")}</Label>
              <Textarea value={form.parameterSchema} onChange={(e) => set("parameterSchema", e.target.value)} rows={6} className="mt-1 font-mono text-xs" dir="ltr" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("commandTimeoutMs")}</Label>
                <Input type="number" min={1} max={300000} value={form.timeoutMs} onChange={(e) => set("timeoutMs", clampInt(e.target.value, 1, 300000))} className="mt-1" dir="ltr" />
              </div>
              <div>
                <Label>{t("commandRetries")}</Label>
                <Input type="number" min={0} max={10} value={form.retries} onChange={(e) => set("retries", clampInt(e.target.value, 0, 10))} className="mt-1" dir="ltr" />
              </div>
            </div>
            {([
              ["enabled", t("enabled")],
              ["oneWay", t("oneWay")],
              ["queueIfOffline", t("queueIfOffline")],
            ] as const).map(([key, text]) => (
              <div key={key} className="flex items-center justify-between">
                <Label>{text}</Label>
                <Switch checked={form[key]} onCheckedChange={(v) => set(key, v)} />
              </div>
            ))}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>{t("cancel")}</Button>
            <Button onClick={save} disabled={saving}>{t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => { if (!o) setConfirmDelete(null); }}>
        <AlertDialogContent dir={isRTL ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteCommandQuestion")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteCommandDesc")} <span className="font-medium text-foreground">{confirmDelete?.label}</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={doDelete} disabled={deleteCommand.isPending}>
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export const SendCommandDialog = ({ open, onOpenChange, device }: any) => {
  const { isRTL, t, formatNumber, language } = useLanguage();
  const [cmd, setCmd] = useState("");
  const [params, setParams] = useState("");
  const { toast } = useToast();
  const workspaceId = useWorkspaceId();
  const sendCommand = useSendDeviceCommandMutation();

  /* The picker is the device type's command catalog, not a fixed list: the
     gateway rejects any key the catalog does not define. */
  const { data: catalog, isLoading: catalogLoading, isError: catalogError } = useGetProductDeviceCommandsQuery(
    currentProductKey(), device?.type ?? "", open,
  );
  const commands = (catalog ?? []).filter((c) => c.enabled);
  const selected = commands.find((c) => c.commandKey === cmd);
  const takesParams = schemaProperties(selected?.parameterSchema).length > 0;

  // Re-select whenever the sheet opens on a device or the catalog lands, so
  // the selection always names a command this device actually has.
  useEffect(() => {
    if (!open) return;
    setCmd(commands[0]?.commandKey ?? "");
  }, [open, device?.id, catalog]);

  useEffect(() => {
    setParams(paramSkeleton(selected?.parameterSchema));
  }, [cmd, catalog]);

  /* The catalog above lists what can be sent, not what was: nothing returns a
     device's sent commands. The gateway records each one in the device's
     activity feed, so the history is that feed filtered to the COMMAND_*
     types. */
  const { data: activityPage, isLoading: historyLoading } = useGetDeviceActivitiesQuery(
    workspaceId ?? "", currentProductKey(), device?.id ?? "", 0, ACTIVITY_PAGE_SIZE, open,
  );
  const commandHistory = (activityPage?.data ?? []).filter((a) => COMMAND_ACTIVITY_TYPES.has(a.type));

  const handleSend = async () => {
    if (!workspaceId) {
      toast({ title: t("error"), description: t("noWorkspaceSelected"), variant: "destructive" });
      return;
    }
    if (!selected) {
      toast({ title: t("error"), description: t("noCommandsAvailable"), variant: "destructive" });
      return;
    }

    // The textarea holds the command's parameters — the object the catalog's
    // parameterSchema describes, not the whole request body.
    let parsedParams: Record<string, unknown> = {};
    const raw = params.trim();
    if (raw) {
      try {
        parsedParams = JSON.parse(raw);
      } catch {
        toast({ title: t("error"), description: t("invalidJsonPayload"), variant: "destructive" });
        return;
      }
    }

    try {
      const result = await sendCommand.mutateAsync({
        workspaceId,
        productKey: currentProductKey(),
        deviceId: device.id,
        command: selected.commandKey,
        params: parsedParams,
      });
      // A 200 only means dispatch was accepted; `success` is the dispatch
      // result itself, and still says nothing about the device executing it.
      if (!result.success) {
        toast({ title: t("error"), description: t("commandFailed"), variant: "destructive" });
        return;
      }
      toast({ title: t("commandQueued"), description: selected.label });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: t("error"),
        description: error instanceof Error ? error.message : t("commandFailed"),
        variant: "destructive",
      });
    }
  };

  if (!device) return null;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={isRTL ? "left" : "right"} dir={isRTL ? "rtl" : "ltr"} className="w-full sm:max-w-lg flex flex-col">
        <SheetHeader className={isRTL ? "text-right sm:text-right pl-8" : "text-left sm:text-left pr-8"}>

          <SheetTitle>{t("sendCommand")}</SheetTitle>
          <SheetDescription>{t("sendCommandTo")} {device.name}.</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 py-4 flex-1 overflow-auto">
          <div>
            <Label>{t("commandType")}</Label>
            <Select value={cmd} onValueChange={setCmd} disabled={catalogLoading || commands.length === 0}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder={catalogLoading ? t("loading") : catalogError ? t("commandsLoadFailed") : t("noCommandsAvailable")} />
              </SelectTrigger>
              <SelectContent>
                {commands.map((c) => (
                  <SelectItem key={c.commandKey} value={c.commandKey}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selected?.description && (
              <p className="mt-1 text-xs text-muted-foreground">{selected.description}</p>
            )}
          </div>
          {takesParams && (
            <div>
              <Label>{t("payloadJson")}</Label>
              <Textarea value={params} onChange={e => setParams(e.target.value)} rows={4} className="mt-1 font-mono text-xs" dir="ltr" />
            </div>
          )}
          {device.type && !catalogLoading && !catalogError && (
            <CommandCatalogManager deviceType={device.type} commands={catalog ?? []} />
          )}
          <div>
            <Label className="mb-2 block">{t("commandHistory")}</Label>
            <div className="border rounded-md max-h-44 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow><TableHead>{t("time")}</TableHead><TableHead>{t("command")}</TableHead><TableHead>{t("status")}</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {historyLoading ? (
                    <TableRowsSkeleton rows={3} columns={3} />
                  ) : commandHistory.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center text-xs text-muted-foreground">{t("noCommandsYet")}</TableCell></TableRow>
                  ) : commandHistory.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="text-muted-foreground text-xs">{formatRelativeTime(c.occurredAt, t, formatNumber)}</TableCell>
                      <TableCell className="text-xs">{activityText(c, language)}</TableCell>
                      <TableCell>
                        <Badge className={c.type === "COMMAND_FAILED"
                          ? "bg-rose-500/10 text-rose-600 hover:bg-rose-500/10"
                          : c.type === "COMMAND_SUCCEEDED"
                            ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10"
                            : "bg-muted text-muted-foreground hover:bg-muted"}>
                          {c.type === "COMMAND_FAILED" ? t("commandFailed") : c.type === "COMMAND_SUCCEEDED" ? t("delivered") : t("commandSent")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
        <SheetFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("cancel")}</Button>
          <Button onClick={handleSend} disabled={sendCommand.isPending || !selected}>
            {t("sendCommand")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};


const FirmwareDialog = ({ open, onOpenChange }: any) => {
  const [progress, setProgress] = useState<number | null>(null);
  const { toast } = useToast();
  const start = () => {
    setProgress(0);
    const id = setInterval(() => {
      setProgress(p => {
        if (p === null) return 0;
        if (p >= 100) { clearInterval(id); toast({ title: "Firmware updated" }); return 100; }
        return p + 10;
      });
    }, 300);
  };
  useEffect(() => { if (!open) setProgress(null); }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Firmware Update</DialogTitle>
          <DialogDescription>Manage firmware versions and OTA delivery.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Card><CardContent className="p-3"><div className="text-xs text-muted-foreground">Current Version</div><div className="text-lg font-semibold">v2.4.1</div></CardContent></Card>
            <Card className="border-primary/40"><CardContent className="p-3"><div className="text-xs text-muted-foreground">Available</div><div className="text-lg font-semibold text-primary">v2.5.0</div></CardContent></Card>
          </div>
          <div>
            <Label>Upload Firmware (.bin)</Label>
            <Input type="file" className="mt-1" />
          </div>
          {progress !== null && (
            <div>
              <div className="flex items-center justify-between text-sm mb-1"><span>Update progress</span><span>{progress}%</span></div>
              <Progress value={progress} />
            </div>
          )}
          <div>
            <Label className="mb-2 block">Update History</Label>
            <Table>
              <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Version</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                <TableRow><TableCell>May 2, 2026</TableCell><TableCell>v2.4.1</TableCell><TableCell><Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10">Success</Badge></TableCell></TableRow>
                <TableRow><TableCell>Jan 14, 2026</TableCell><TableCell>v2.3.7</TableCell><TableCell><Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10">Success</Badge></TableCell></TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={start} disabled={progress !== null && progress < 100}>Start Update</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const MoveLocationDialog = ({ open, onOpenChange, device }: any) => {
  const { t } = useLanguage();
  const [loc, setLoc] = useState(device.location || "");
  const { toast } = useToast();
  const presets = getLocationOptions().map((l) => l.path);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move Location</DialogTitle>
          <DialogDescription>Choose a new location path.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label>Location Path</Label>
          <Input value={loc} onChange={e => setLoc(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {presets.map(p => (
              <Button key={p} variant="outline" size="sm" onClick={() => setLoc(p)} className="text-xs">{p}</Button>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {/* A device's location is its assetId, and no endpoint reassigns one
              after creation — PUT /devices carries name/label/description only.
              Until one exists this cannot be saved, so it says so. */}
          <Button
            onClick={() => {
              toast({ title: t("comingSoon") || "Coming soon" });
              onOpenChange(false);
            }}
          >Move</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const RawDataDialog = ({ open, onOpenChange, channels, seed }: any) => {
  const [query, setQuery] = useState("");
  const { isRTL } = useLanguage();
  const rows: { time: string; key: string; value: string }[] = [];
  const now = Date.now();
  channels.forEach((c: Channel, ci: number) => {
    const data = generateSeries(c, 20, seed + ci);
    data.forEach((d, i) => {
      rows.push({
        time: formatDateTime(now - (data.length - i) * 60_000),
        key: c.key,
        value: `${d.v} ${c.unit}`,
      });
    });
  });
  const filtered = rows.filter(r => !query || r.key.includes(query.toLowerCase()) || r.value.includes(query));
  const exportCsv = () => {
    const csv = "time,key,value\n" + filtered.map(r => `${r.time},${r.key},${r.value}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "raw-data.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Raw Telemetry Data</DialogTitle>
          <DialogDescription>Browse and export raw key-value telemetry.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <div className="relative flex-1" dir={isRTL ? "rtl" : "ltr"}>
            <Search className={`h-4 w-4 absolute ${isRTL ? "right-2.5" : "start-2.5"} top-1/2 -translate-y-1/2 text-muted-foreground`} />
            <Input placeholder="Search by key or value..." className={`${isRTL ? "pr-8 text-right placeholder:text-right" : "ps-8 text-left placeholder:text-left"}`} value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          <Button variant="outline" onClick={exportCsv}><Download className="h-4 w-4 me-2" /> Export CSV</Button>
        </div>
        <div className="border rounded-md max-h-[400px] overflow-auto">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Time</TableHead><TableHead>Key</TableHead><TableHead>Value</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {filtered.slice(0, 100).map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="text-muted-foreground text-xs">{r.time}</TableCell>
                  <TableCell className="font-mono text-xs">{r.key}</TableCell>
                  <TableCell className="font-mono text-xs">{r.value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DeviceDetails;
