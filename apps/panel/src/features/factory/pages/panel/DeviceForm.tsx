import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { deviceTypeLabel } from "@/features/factory/lib/deviceTypeLabel";
import { useToast } from "@/features/factory/hooks/use-toast";
import { Button } from "@/features/factory/components/ui/button";
import { Input } from "@/features/factory/components/ui/input";
import { Label } from "@/features/factory/components/ui/label";
import { FieldLabel, OptionalNote } from "@/features/factory/components/FieldLabel";
import { Textarea } from "@/features/factory/components/ui/textarea";
import { Switch } from "@/features/factory/components/ui/switch";
import { Card } from "@/features/factory/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/features/factory/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/features/factory/components/ui/select";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/features/factory/components/ui/breadcrumb";
import { HomeCrumb } from "@/shell/HomeCrumb";
import {
  Info,
  Radio,
  Cpu,
  Network,
  Globe,
  MessageSquare,
  Lock,
  CloudDownload,
  Activity,
  BookOpen,
  MapPin,
  ChevronDown,
  X as XIcon,
  Sparkles,
  LayoutGrid,
  FlaskConical,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { ShareWithUsers } from "@/features/factory/components/panel/ShareWithUsers";
import { SecurityConfig, emptySecurity, type SecurityValue } from "@/features/factory/components/panel/SecurityConfig";
import { SensorPicker } from "@/features/factory/components/panel/SensorPicker";
import { TemplatePicker } from "@/features/factory/components/panel/TemplatePicker";
import { DEVICE_TEMPLATES, POPULAR_SENSORS } from "@/features/factory/lib/formOptions";
import { useAssetLocations } from "@/features/factory/hooks/useAssetLocations";
import {
  useCreateDeviceMutation,
  useGetProductDeviceTypesQuery,
  deviceCredentialsService,
  aiService,
  type DeviceCredentialType,
  type AiVirtualDeviceKind,
} from "@paapeli/api";
import { currentProductKey } from "@/features/factory/lib/product";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { localizedPath } from "@/features/factory/lib/localizedPath";
import { apiErrorMessage } from "@/shared/lib/apiError";

const PROTOCOLS = [
  { value: "MQTT", icon: Radio },
  { value: "OPC-UA", icon: Cpu },
  { value: "Modbus TCP", icon: Network },
  { value: "HTTP", icon: Globe },
  { value: "CoAP", icon: MessageSquare },
];

// Blank devices have no profile of their own: the API's catch-all type.
const BLANK_DEVICE_TYPE = "default";

/* A virtual device is not a catalog type: the gateway creates it and sends its
   readings (POST /virtual-devices/{ws}/{pk}), so it needs no credentials. */
const VIRTUAL = "virtual";
const VIRTUAL_KINDS: { kind: AiVirtualDeviceKind; key: string }[] = [
  { kind: "TEMPERATURE", key: "virtualTemperature" },
  { kind: "GAS", key: "virtualGas" },
  { kind: "GPS", key: "virtualGps" },
];

type CatalogType = { deviceType: string; label?: string; description?: string };

/* The catalog is filled in by hand per environment, so the general type's key
   is not the same everywhere: it is known by its key, its name or its
   description. */
const isGeneralType = (dt: CatalogType) =>
  /^(default|general)([ _-]?device)?$/i.test(dt.deviceType.trim()) ||
  /^general\b/i.test((dt.label ?? "").trim()) ||
  /catch-all/i.test(dt.description ?? "");

/* For now the form offers the general type, first and preselected, and one GPS
   tracker model, which the catalog lists more than once. Virtual types are
   offered through VIRTUAL instead. With no general type to be found, every
   other type is listed, so nobody is left without one to pick. */
const offeredTypes = <T extends CatalogType>(types: T[]): T[] => {
  const real = types.filter((dt) => !dt.deviceType.startsWith("virtual-"));
  const general = real.find(isGeneralType);
  if (!general) return real;
  const tracker = real.find((dt) => dt !== general && /zx909/i.test(`${dt.deviceType} ${dt.label ?? ""}`));
  return tracker ? [general, tracker] : [general];
};

// The form's auth methods map onto the API credential types. ACCESS_TOKEN is
// generated server-side, so it carries no value.
const credentialsFor = (
  s: SecurityValue,
): { credentialType: DeviceCredentialType; credentialValue?: string } => {
  switch (s.method) {
    case "basic":
      return {
        credentialType: "MQTT_BASIC",
        // Blank fields are left out rather than sent empty.
        credentialValue: JSON.stringify({
          clientId: s.clientId.trim() || undefined,
          userName: s.username.trim() || undefined,
          password: s.password || undefined,
        }),
      };
    case "ssl":
      return { credentialType: "X509_CERTIFICATE", credentialValue: s.sslCert };
    default:
      return { credentialType: "ACCESS_TOKEN" };
  }
};

const hasPersianText = (value: string) => /[\u0600-\u06FF]/.test(value);
const persianTextClass = (value: string) => hasPersianText(value) ? "font-vazirmatn" : "";

const StepBadge = ({ n }: { n: number }) => (
  <span className="h-5 w-5 rounded-full border-2 border-primary text-primary text-[11px] font-semibold flex items-center justify-center shrink-0">
    {n}
  </span>
);

const SectionCard = ({
  step,
  title,
  optional,
  right,
  children,
}: {
  step: number;
  title: string;
  optional?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <Card className="p-4">
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <StepBadge n={step} />
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {optional && <OptionalNote />}
      </div>
      {right}
    </div>
    {children}
  </Card>
);


const ToggleCard = ({
  icon: Icon,
  title,
  desc,
  checked,
  onChange,
}: {
  icon: any;
  title: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <div className="flex items-center justify-between gap-3 border border-border rounded-lg p-3 bg-card">
    <div className="flex items-center gap-3 min-w-0">
      <div className="h-9 w-9 rounded-md bg-muted flex items-center justify-center shrink-0">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium truncate">{title}</p>
        <p className="text-xs text-muted-foreground truncate">{desc}</p>
      </div>
    </div>
    <Switch checked={checked} onCheckedChange={onChange} />
  </div>
);

const DeviceForm = () => {
  const { t, language, isRTL } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  const lp = (p: string) => localizedPath(p, language);

  // Location options come from the product asset tree (side menu → Location);
  // the chosen node's id is the device's assetId.
  const { options: locationOptions, isLoading: locationsLoading } = useAssetLocations();
  const createDevice = useCreateDeviceMutation();
  // Workspace selected in the host's account menu — device creation and the
  // credentials read-back are both scoped to /{workspaceId}/{productKey}.
  const workspaceId = useWorkspaceId();

  /* The product's device-type catalog (GET .../products/{key}/device-types).
     Its entries carry the provisioning profile, so the key selected here is
     exactly what the create-device call sends as `type`. */
  const { data: catalogTypes, isLoading: deviceTypesLoading } = useGetProductDeviceTypesQuery(currentProductKey());
  const deviceTypeOptions = useMemo(
    () => offeredTypes((catalogTypes ?? []).filter((dt) => dt.enabled)),
    [catalogTypes],
  );
  const queryClient = useQueryClient();
  const [virtualKind, setVirtualKind] = useState<AiVirtualDeviceKind>("TEMPERATURE");
  const [creatingVirtual, setCreatingVirtual] = useState(false);
  // The catalog's general type is labelled in English only; it reads in the page's language here.
  const typeLabel = (dt: CatalogType) =>
    isGeneralType(dt) ? t("generalDevice") : deviceTypeLabel(dt.label, dt.deviceType, language);
  const typeDesc = (dt: CatalogType) =>
    isGeneralType(dt) ? t("generalDeviceDesc") : dt.description || "";

  /* Holds a catalog key ("zx909") or one of the two picker modes below.
     Empty until the catalog resolves — the first type is selected then. */
  const [deviceType, setDeviceType] = useState("");
  const [selectedSensors, setSelectedSensors] = useState<string[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [deviceName, setDeviceName] = useState("");
  // Location defaults to the tree root, so the user never has to pick one;
  // ?assetId= (a greenhouse or zone sending the user here) chooses it instead.
  const [searchParams] = useSearchParams();
  const [assetId, setAssetId] = useState(() => searchParams.get("assetId") ?? "");
  const [protocol, setProtocol] = useState("MQTT");
  const [sharedUsers, setSharedUsers] = useState<string[]>([]);
  const [security, setSecurity] = useState<SecurityValue>(() => emptySecurity());
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  // Popular sensors are single-select; picking one applies its protocol and auto-fills the name.
  const pickSensors = (ids: string[]) => {
    setSelectedSensors(ids);
    const sensor = POPULAR_SENSORS.find((s) => s.id === ids[0]);
    if (sensor) {
      setProtocol(sensor.protocol);
      setDeviceName(sensor.name);
    }
  };

  // Picking a device template auto-fills the name with the template's title.
  const pickTemplate = (id: string) => {
    setSelectedTemplate(id);
    const tpl = DEVICE_TEMPLATES.find((tt) => tt.id === id);
    if (tpl) setDeviceName(t(tpl.name as any));
  };

  const addTag = (raw: string) => {
    const v = raw.trim().replace(/,$/, "").trim();
    if (!v) return;
    setTags((prev) => (prev.includes(v) ? prev : [...prev, v]));
    setTagInput("");
  };
  const removeTag = (tag: string) => setTags((prev) => prev.filter((t) => t !== tag));
  const [description, setDescription] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);

  useEffect(() => {
    if (!assetId && locationOptions.length) setAssetId(locationOptions[0].id);
  }, [locationOptions, assetId]);

  // Preselect the first device type once the catalog arrives.
  useEffect(() => {
    if (!deviceType && deviceTypeOptions.length) setDeviceType(deviceTypeOptions[0].deviceType);
  }, [deviceTypeOptions, deviceType]);

  const locationPath = locationOptions.find((l) => l.id === assetId)?.path || "";

  /* Step 1's picker is what the API's `type` means. It is now a key from the
     product's device-type catalog, so it maps straight through. BLANK_DEVICE_TYPE
     remains the fallback for the two picker modes and for the moment before the
     catalog has loaded — the create call requires a type either way. */
  const apiDeviceType =
    deviceType === "popular"
      ? selectedSensors[0] || BLANK_DEVICE_TYPE
      : deviceType === "templates"
        ? selectedTemplate || BLANK_DEVICE_TYPE
        : deviceType || BLANK_DEVICE_TYPE; // a catalog key, sent through as-is

  const selectedCatalogType = deviceTypeOptions.find((dt) => dt.deviceType === deviceType);

  /* The Gateway template is the only thing on this form that creates a
     gateway — the endpoint's second example ("MQTT basic device") is exactly
     this shape: type "gateway", isGateway true, MQTT_BASIC credentials. */
  const isGateway = deviceType === "templates" && selectedTemplate === "gateway";

  const isVirtual = deviceType === VIRTUAL;

  const createVirtual = async () => {
    if (!assetId) {
      toast({ title: t("error"), description: t("locationRequired"), variant: "destructive" });
      return;
    }
    if (!workspaceId) {
      toast({ title: t("error"), description: t("noWorkspaceSelected"), variant: "destructive" });
      return;
    }
    setCreatingVirtual(true);
    try {
      await aiService.createVirtualDevices(workspaceId, currentProductKey(), assetId, [virtualKind]);
      await queryClient.invalidateQueries();
      toast({ title: t("success"), description: t("virtualCreated") });
      navigate(lp("/devices"));
    } catch (error) {
      toast({ title: t("error"), description: apiErrorMessage(error, t("failedToAddDevice")), variant: "destructive" });
    } finally {
      setCreatingVirtual(false);
    }
  };

  const handleSubmit = async () => {
    if (isVirtual) return createVirtual();
    if (!deviceName.trim()) {
      toast({ title: t("error"), description: t("deviceNameRequired"), variant: "destructive" });
      return;
    }
    if (!assetId) {
      toast({ title: t("error"), description: t("locationRequired"), variant: "destructive" });
      return;
    }
    if (!workspaceId) {
      toast({ title: t("error"), description: t("noWorkspaceSelected"), variant: "destructive" });
      return;
    }
    // The platform accepts MQTT Basic with a client ID or a username, and X.509 with a certificate.
    if (security.method === "basic" && !security.clientId.trim() && !security.username.trim()) {
      toast({ title: t("error"), description: t("authBasicMissing"), variant: "destructive" });
      return;
    }
    if (security.method === "ssl" && !security.sslCert.includes("BEGIN CERTIFICATE")) {
      toast({ title: t("error"), description: t("certificateMissing"), variant: "destructive" });
      return;
    }
    try {
      const trimmedName = deviceName.trim();
      const pendingTag = tagInput.trim().replace(/,$/, "").trim();
      const finalTags = pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags;
      // Tags travel as the API's `label`, comma-separated (max 255 chars).
      const label = finalTags.join(", ");
      if (label.length > 255) {
        toast({ title: t("error"), description: t("tagsTooLong"), variant: "destructive" });
        return;
      }
      const trimmedDescription = description.trim();
      const created = await createDevice.mutateAsync({
        workspaceId,
        productKey: currentProductKey(),
        name: trimmedName,
        ...(label ? { label } : {}),
        type: apiDeviceType,
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        isGateway,
        assetId,
        ...credentialsFor(security),
      });
      const newDeviceId = created.id;
      // For ACCESS_TOKEN the backend mints the token, so the one shown in the
      // form is only a placeholder — read the real credentials back.
      let accessToken = security.method === "accessToken" ? security.accessToken : undefined;
      if (newDeviceId && security.method === "accessToken") {
        try {
          const creds = await deviceCredentialsService.getDeviceCredentials(workspaceId, currentProductKey(), newDeviceId);
          accessToken = creds.credentialsId || accessToken;
        } catch (error) {
          console.warn("Unable to read the new device credentials", error);
        }
      }
      // Hand the credentials to the devices list, which shows them once — this
      // is the only moment the access token is available to display. The device
      // itself is not mirrored anywhere: the list re-reads it from the server.
      try {
        sessionStorage.setItem(
          "paapeli.newDeviceCredentials",
          JSON.stringify({
            deviceId: newDeviceId,
            apiKey: accessToken,
            name: trimmedName,
            protocol,
            location: locationPath,
            tags: finalTags.join(", "),
            description,
            useSsl: security.method === "ssl",
            authMethod: security.method,
            clientId: security.clientId,
            username: security.username,
            password: security.password,
          }),
        );
      } catch (error) {
        console.warn("Unable to store new device credentials", error);
      }
      toast({ title: t("success") || "Success", description: `${trimmedName} created` });
      navigate(lp("/devices?created=1"));
    } catch (error) {
      toast({
        title: t("error"),
        description: apiErrorMessage(error, t("failedToAddDevice")),
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Breadcrumb className="mb-3">
        <BreadcrumbList>
          <HomeCrumb />
          <BreadcrumbItem>
            <BreadcrumbLink className="cursor-default text-muted-foreground">{t("assetsLabel")}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink onClick={() => navigate(lp("/devices"))} className="cursor-pointer">
              {t("devices")}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{t("createNewDevice")}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div data-uniform-type>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t("createNewDevice")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("deviceFormSubtitle")}</p>
        </div>
        <a
          href={`https://docs.paapeli.com/${language === "en" ? "" : `${language}/`}docs/Tutorials/connect-first-device${isVirtual ? "#virtual-device" : "#create-the-device"}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {t("deviceHelp")}
        </a>
      </div>

      <div className="space-y-3">
        {/* 1. Device Type */}
        <SectionCard step={1} title={t("deviceTypeSection")}>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
            <div>
              <FieldLabel required>{t("deviceTypeSection")}</FieldLabel>
              <Select value={deviceType} onValueChange={setDeviceType}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder={deviceTypesLoading ? t("loading") : t("deviceTypeSection")} />
                </SelectTrigger>
                <SelectContent>
                  {deviceTypesLoading && (
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">{t("loading")}</div>
                  )}
                  {deviceTypeOptions.map((dt) => (
                    <SelectItem key={dt.deviceType} value={dt.deviceType}>
                      <div className="flex items-center gap-2 text-sm"><Cpu className="h-4 w-4" /> {typeLabel(dt)}</div>
                    </SelectItem>
                  ))}
                  <SelectItem value={VIRTUAL}>
                    <div className="flex items-center gap-2 text-sm"><FlaskConical className="h-4 w-4" /> {t("virtualDevice")}</div>
                  </SelectItem>
                </SelectContent>
              </Select>
              {isVirtual && (
                <div className="mt-3">
                  <FieldLabel required>{t("virtualKind")}</FieldLabel>
                  <div className="grid grid-cols-3 gap-2">
                    {VIRTUAL_KINDS.map((v) => (
                      <button
                        key={v.kind}
                        type="button"
                        onClick={() => setVirtualKind(v.kind)}
                        className={`h-9 rounded-md border text-xs font-medium transition-colors ${
                          virtualKind === v.kind ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/40"
                        }`}
                      >
                        {t(v.key as any)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex gap-3 items-start">
              <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center shrink-0">
                {isVirtual ? <FlaskConical className="h-4 w-4 text-primary-foreground" /> : <Cpu className="h-4 w-4 text-primary-foreground" />}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {isVirtual ? t("virtualDevice") : selectedCatalogType ? typeLabel(selectedCatalogType) : ""}
                </p>
                <p className="text-xs leading-5 text-muted-foreground mt-0.5">
                  {isVirtual ? t("virtualDeviceDesc") : selectedCatalogType ? typeDesc(selectedCatalogType) : ""}
                </p>
              </div>
            </div>
          </div>

          {/* Progressive disclosure: only after picking Popular Sensors / Templates */}
          {deviceType === "popular" && <SensorPicker value={selectedSensors} onChange={pickSensors} />}
          {deviceType === "templates" && <TemplatePicker templates={DEVICE_TEMPLATES} value={selectedTemplate} onChange={pickTemplate} />}
        </SectionCard>

        {/* 2. Basic Information */}
        <SectionCard step={2} title={t("basicInformation")}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {isVirtual ? (
              <div>
                <FieldLabel>{t("name")}</FieldLabel>
                <p className="text-xs leading-5 text-muted-foreground">{t("virtualNameNote")}</p>
              </div>
            ) : (
              <div>
                <FieldLabel required htmlFor="device-name">{t("name")}</FieldLabel>
                <Input
                  id="device-name"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder={t("enterDeviceName")}
                  className={`h-10 ${persianTextClass(deviceName)}`}
                  autoFocus
                />
              </div>
            )}
            <div>
              <FieldLabel required>{t("location")}</FieldLabel>
              <Select value={assetId} onValueChange={setAssetId} disabled={locationsLoading || locationOptions.length === 0}>
                <SelectTrigger className="h-10">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder={locationsLoading ? t("loading") : t("selectLocation")} />
                </SelectTrigger>
                <SelectContent>
                  {locationOptions.map((l) => <SelectItem key={l.id} value={l.id}>{l.path}</SelectItem>)}
                </SelectContent>
              </Select>
              {!locationsLoading && locationOptions.length === 0 && (
                <p className="text-xs text-destructive mt-1.5">{t("noLocationTree")}</p>
              )}
            </div>
          </div>
          {!isVirtual && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div>
              <FieldLabel optional>{t("tagsLabel")}</FieldLabel>
              <div className="min-h-10 rounded-md border border-input bg-background px-2 py-1.5 flex flex-wrap items-center gap-1.5 focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring focus-within:border-transparent">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className={`inline-flex items-center gap-1 rounded bg-primary/10 text-primary text-xs px-2 py-1 ${persianTextClass(tag)}`}
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="hover:bg-primary/20 rounded p-0.5"
                      aria-label={`Remove ${tag}`}
                    >
                      <XIcon className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  value={tagInput}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v.endsWith(",")) {
                      addTag(v.slice(0, -1));
                    } else {
                      setTagInput(v);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag(tagInput);
                    } else if (e.key === "Backspace" && !tagInput && tags.length) {
                      removeTag(tags[tags.length - 1]);
                    }
                  }}
                  onBlur={() => tagInput && addTag(tagInput)}
                  placeholder={tags.length === 0 ? t("addTagsPlaceholder") : ""}
                  className={`flex-1 min-w-[120px] bg-transparent outline-none text-sm py-1 ${persianTextClass(tagInput)}`}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">{t("pressEnterTags")}</p>
            </div>
            <div>
              <FieldLabel optional>{t("descriptionLabel")}</FieldLabel>
              <Textarea
                value={description}
                maxLength={500}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("enterDescription")}
                className={persianTextClass(description)}
                rows={3}
              />
            </div>
          </div>
          )}
        </SectionCard>

        {/* 3. Credentials. A virtual device has none: the gateway sends for it. */}
        {!isVirtual && (
          <SectionCard step={3} title={t("credentialsSecurity")}>
            <SecurityConfig value={security} onChange={setSecurity} />
          </SectionCard>
        )}

        {/* 4. Advanced (collapsible), with Share With Users */}
        {!isVirtual && (
        <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <Card className="p-4">
            <CollapsibleTrigger asChild>
              <button type="button" className="w-full flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <StepBadge n={4} />
                  <h3 className="text-sm font-semibold text-foreground">{t("advancedSettings")}</h3>
                </div>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${advancedOpen ? "rotate-180" : ""}`} />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="mt-4">
                <FieldLabel optional>{t("shareWithUsers")}</FieldLabel>
                <ShareWithUsers value={sharedUsers} onChange={setSharedUsers} />
              </div>
            </CollapsibleContent>
          </Card>
        </Collapsible>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 lg:-mx-6 mt-4 bg-background/95 backdrop-blur border-t border-border z-20 px-4 lg:px-6 py-3">
        <div className={`flex items-center justify-end gap-3 ${isRTL ? "flex-row-reverse" : ""}`}>
          <Button variant="outline" onClick={() => navigate(lp("/devices"))} disabled={createDevice.isPending || creatingVirtual}>
            {t("cancel")}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={createDevice.isPending || creatingVirtual || !assetId}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            {createDevice.isPending || creatingVirtual ? t("adding") : t("createDeviceCta")}
          </Button>
        </div>
      </div>
      </div>
    </>
  );
};

export default DeviceForm;
