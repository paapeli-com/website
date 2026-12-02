import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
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
  FlaskConical,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { ShareWithUsers } from "@/features/factory/components/panel/ShareWithUsers";
import { SecurityConfig, emptySecurity, type SecurityValue } from "@/features/factory/components/panel/SecurityConfig";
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
import { apiErrorMessage, apiProblem } from "@/shared/lib/apiError";

const PROTOCOLS = [
  { value: "MQTT", icon: Radio },
  { value: "OPC-UA", icon: Cpu },
  { value: "Modbus TCP", icon: Network },
  { value: "HTTP", icon: Globe },
  { value: "CoAP", icon: MessageSquare },
];

/* The three things the form offers, always the same three. The first two are
   catalog types; `key` is the one sent when the catalog can't be read. */
type TypeChoice = "general" | "zx909" | "virtual";

/* A virtual device is not a catalog type: the gateway creates it and sends its
   readings (POST /virtual-devices/{ws}/{pk}), so it needs no credentials. */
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

/* The catalog key behind a choice. The catalog may name it differently, or not
   have loaded; the gateway seeds both keys (V74). */
const catalogKey = (choice: Exclude<TypeChoice, "virtual">, types: CatalogType[]): string =>
  (choice === "general"
    ? types.find(isGeneralType)
    : types.find((dt) => /zx909/i.test(`${dt.deviceType} ${dt.label ?? ""}`))
  )?.deviceType ?? choice;

const VIRTUAL_SECURITY = emptySecurity();

type FormErrors = { name?: string; location?: string; credentials?: string };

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

const FieldError = ({ text }: { text?: string }) =>
  text ? <p role="alert" className="mt-1.5 text-xs text-destructive">{text}</p> : null;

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
  const { data: catalogTypes } = useGetProductDeviceTypesQuery(currentProductKey());
  const queryClient = useQueryClient();
  const [virtualKind, setVirtualKind] = useState<AiVirtualDeviceKind>("TEMPERATURE");
  const [creatingVirtual, setCreatingVirtual] = useState(false);
  const [choice, setChoice] = useState<TypeChoice>("general");
  const isVirtual = choice === "virtual";
  const TYPES: { value: TypeChoice; label: string; desc: string; icon: typeof Cpu }[] = [
    { value: "general", label: t("generalDevice"), desc: t("generalDeviceDesc"), icon: Cpu },
    { value: "virtual", label: t("virtualDevice"), desc: t("virtualDeviceDesc"), icon: FlaskConical },
    { value: "zx909", label: "ZX909 GPS tracker", desc: t("zx909Desc"), icon: MapPin },
  ];
  const selectedType = TYPES.find((x) => x.value === choice)!;
  const TypeIcon = selectedType.icon;

  // Shown under their fields; a field's message goes once it is edited.
  const [errors, setErrors] = useState<FormErrors>({});
  const clearError = (key: keyof FormErrors) => setErrors((prev) => ({ ...prev, [key]: undefined }));
  const [deviceName, setDeviceName] = useState("");
  // Location defaults to the tree root, so the user never has to pick one;
  // ?assetId= (a greenhouse or zone sending the user here) chooses it instead.
  const [searchParams] = useSearchParams();
  const [assetId, setAssetId] = useState(() => searchParams.get("assetId") ?? "");
  const protocol = "MQTT";
  const [sharedUsers, setSharedUsers] = useState<string[]>([]);
  const [security, setSecurity] = useState<SecurityValue>(() => emptySecurity());
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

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

  const locationPath = locationOptions.find((l) => l.id === assetId)?.path || "";

  const validate = (): boolean => {
    const found: FormErrors = {};
    if (!isVirtual && !deviceName.trim()) found.name = t("deviceNameRequired");
    if (!assetId) found.location = t("locationRequired");
    // The platform accepts MQTT Basic with a client ID or a username, and X.509 with a certificate.
    if (!isVirtual && security.method === "basic" && !security.clientId.trim() && !security.username.trim())
      found.credentials = t("authBasicMissing");
    if (!isVirtual && security.method === "ssl" && !security.sslCert.includes("BEGIN CERTIFICATE"))
      found.credentials = t("certificateMissing");
    setErrors(found);
    if (found.name) document.getElementById("device-name")?.focus();
    return Object.values(found).every((v) => !v);
  };

  /* What the server refused, in the reader's language: a taken name beside the
     name field, a refusal or a fault as what it is, anything else as the
     server worded it. */
  const showFailure = (error: unknown) => {
    const said = apiErrorMessage(error, t("failedToAddDevice"));
    if (/name already exists/i.test(said)) {
      setErrors({ name: t("deviceNameTaken") });
      document.getElementById("device-name")?.focus();
      return;
    }
    const response = (error as { response?: unknown })?.response;
    const description = !response
      ? t("deviceNetworkError")
      : apiProblem(error).status === 403
        ? t("deviceNoPermission")
        : said;
    toast({ title: t("failedToAddDevice"), description, variant: "destructive" });
  };

  const createVirtual = async () => {
    if (!workspaceId) return;
    setCreatingVirtual(true);
    try {
      await aiService.createVirtualDevices(workspaceId, currentProductKey(), assetId, [virtualKind], deviceName.trim() || undefined);
      await queryClient.invalidateQueries();
      toast({ title: t("success"), description: t("virtualCreated") });
      navigate(lp("/devices"));
    } catch (error) {
      showFailure(error);
    } finally {
      setCreatingVirtual(false);
    }
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (!workspaceId) {
      toast({ title: t("error"), description: t("noWorkspaceSelected"), variant: "destructive" });
      return;
    }
    if (isVirtual) return createVirtual();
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
        type: catalogKey(choice as Exclude<TypeChoice, "virtual">, (catalogTypes ?? []).filter((dt) => dt.enabled)),
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        isGateway: false,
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
      toast({ title: t("success") || "Success", description: trimmedName });
      navigate(lp("/devices?created=1"));
    } catch (error) {
      showFailure(error);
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
        {/* 1. What it is: its name, its type and what that type means. */}
        <SectionCard step={1} title={t("basicInformation")}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div>
              {/* A virtual device left unnamed is numbered by the server. */}
              <FieldLabel required={!isVirtual} htmlFor="device-name">{t("name")}</FieldLabel>
              <Input
                id="device-name"
                value={deviceName}
                onChange={(e) => { setDeviceName(e.target.value); clearError("name"); }}
                placeholder={t("enterDeviceName")}
                maxLength={255}
                aria-invalid={!!errors.name}
                className={`h-10 text-sm ${errors.name ? "border-destructive" : ""} ${persianTextClass(deviceName)}`}
                autoFocus
              />
              <FieldError text={errors.name} />
              {isVirtual && !errors.name && <p className="mt-1.5 text-xs text-muted-foreground">{t("virtualNameNote")}</p>}
            </div>
            <div>
              <FieldLabel required>{t("deviceTypeSection")}</FieldLabel>
              <Select value={choice} onValueChange={(v) => { setChoice(v as TypeChoice); setErrors({}); }}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPES.map(({ value, label, icon: Icon }) => (
                    <SelectItem key={value} value={value}>
                      <div className="flex items-center gap-2 text-sm"><Icon className="h-4 w-4" /> {label}</div>
                    </SelectItem>
                  ))}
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
            <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3 md:col-span-2 lg:col-span-1">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary">
                <TypeIcon className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{selectedType.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{selectedType.desc}</p>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* 2. Where it is and how it signs in, side by side. A virtual device
            always signs in with a token the gateway keeps, so its choice is made. */}
        <SectionCard step={2} title={t("locationAndSecurity")}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div>
              <FieldLabel required>{t("location")}</FieldLabel>
              <Select
                value={assetId}
                onValueChange={(v) => { setAssetId(v); clearError("location"); }}
                disabled={locationsLoading || locationOptions.length === 0}
              >
                <SelectTrigger className={`h-10 ${errors.location ? "border-destructive" : ""}`}>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder={locationsLoading ? t("loading") : t("selectLocation")} />
                </SelectTrigger>
                <SelectContent>
                  {locationOptions.map((l) => <SelectItem key={l.id} value={l.id}>{l.path}</SelectItem>)}
                </SelectContent>
              </Select>
              <FieldError text={errors.location ?? (!locationsLoading && locationOptions.length === 0 ? t("noLocationTree") : undefined)} />
            </div>
            <div className="lg:col-span-2">
              <FieldLabel required>{t("credentialsSecurity")}</FieldLabel>
              {isVirtual ? (
                <SecurityConfig value={VIRTUAL_SECURITY} locked />
              ) : (
                <SecurityConfig value={security} onChange={(v) => { setSecurity(v); clearError("credentials"); }} />
              )}
              <FieldError text={errors.credentials} />
            </div>
          </div>
        </SectionCard>

        {/* 3. Everything optional, folded. */}
        {!isVirtual && (
        <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <Card className="p-4">
            <CollapsibleTrigger asChild>
              <button type="button" className="w-full flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <StepBadge n={3} />
                  <h3 className="text-sm font-semibold text-foreground">{t("advancedSettings")}</h3>
                </div>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${advancedOpen ? "rotate-180" : ""}`} />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div>
              <FieldLabel optional>{t("shareWithUsers")}</FieldLabel>
              <ShareWithUsers value={sharedUsers} onChange={setSharedUsers} />
            </div>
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
            disabled={createDevice.isPending || creatingVirtual || locationsLoading}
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
