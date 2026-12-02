import { useRef } from "react";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { Input } from "@/features/factory/components/ui/input";
import { Label } from "@/features/factory/components/ui/label";
import { Textarea } from "@/features/factory/components/ui/textarea";
import { Button } from "@/features/factory/components/ui/button";
import { AUTH_METHODS, generateAccessToken, type AuthMethod } from "@/features/factory/lib/formOptions";
import { KeyRound, Lock, ShieldCheck, RefreshCw, Upload } from "lucide-react";

export interface SecurityValue {
  method: AuthMethod;
  accessToken: string;
  clientId: string;
  username: string;
  password: string;
  sslCert: string;
}

export const emptySecurity = (): SecurityValue => ({
  method: "accessToken",
  accessToken: generateAccessToken(),
  clientId: "",
  username: "",
  password: "",
  sslCert: "",
});

/* Each method is one of the API's credential types — see credentialsFor() in
   DeviceForm: accessToken → ACCESS_TOKEN, basic → MQTT_BASIC, ssl →
   X509_CERTIFICATE. The `basic` key is historical; it has always sent
   MQTT_BASIC (client id, username, password), which is why it is labelled
   "MQTT Basic". LWM2M_CREDENTIALS is the one type with no card here. */
const METHOD_META: Record<AuthMethod, { icon: any; labelKey: string; descKey: string }> = {
  accessToken: { icon: KeyRound, labelKey: "authAccessToken", descKey: "authAccessTokenDesc" },
  basic: { icon: Lock, labelKey: "authBasic", descKey: "authBasicDesc" },
  ssl: { icon: ShieldCheck, labelKey: "authSslTls", descKey: "authSslTlsDesc" },
};

const FieldLabel = ({ children }: { children: React.ReactNode }) => (
  <Label className="text-xs font-medium text-foreground inline-flex items-center gap-1.5 mb-1.5">{children}</Label>
);

const genUsername = () => "dev-" + generateAccessToken().slice(0, 8).toLowerCase();

// Field with an inline generate (↻) button, used for the MQTT Basic credentials.
const GenField = ({
  label, value, onChange, onGenerate, placeholder, type, readOnly,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onGenerate: () => void;
  placeholder?: string;
  type?: string;
  readOnly?: boolean;
}) => (
  <div className="min-w-0">
    <FieldLabel>{label}</FieldLabel>
    <div className="flex gap-2">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
        /* Values read in a fixed width, left to right; an empty field is its
           placeholder, which reads like every other one. */
        className={`h-10 min-w-0 ${value ? "font-mono text-xs" : "text-sm"}`}
        disabled={readOnly}
        dir={value ? "ltr" : undefined}
      />
      {!readOnly && (
        <Button type="button" variant="outline" className="h-10 w-10 shrink-0 p-0" onClick={onGenerate} title={placeholder}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      )}
    </div>
  </div>
);

interface Props {
  value: SecurityValue;
  onChange?: (v: SecurityValue) => void;
  readOnly?: boolean;
  /** The method is settled: shown chosen, the others off, nothing to fill in. */
  locked?: boolean;
}

export const SecurityConfig = ({ value, onChange, readOnly: viewOnly = false, locked = false }: Props) => {
  const readOnly = viewOnly || locked;
  const { t } = useLanguage();
  const fileRef = useRef<HTMLInputElement>(null);
  const patch = (p: Partial<SecurityValue>) => onChange?.({ ...value, ...p });

  const onCertFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => patch({ sslCert: String(reader.result || "") });
    reader.readAsText(file);
  };

  return (
    <div className="space-y-3">
      {/* Method selector — all three shown; only the selected one is active. */}
      <div role="radiogroup" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {AUTH_METHODS.map((m) => {
          const meta = METHOD_META[m];
          const Icon = meta.icon;
          const active = value.method === m;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={readOnly}
              onClick={() => !readOnly && patch({ method: m })}
              className={`flex items-start gap-2 p-2.5 rounded-lg border-2 text-start transition-colors disabled:cursor-default ${
                active
                  ? "border-primary bg-primary/5"
                  : `border-border ${readOnly ? "opacity-50" : "hover:border-primary/40"}`
              }`}
            >
              <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-primary" : "border-muted-foreground/50"}`}>
                {active && <span className="h-2 w-2 rounded-full bg-primary" />}
              </span>
              <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`} />
              <span className="min-w-0">
                <span className={`block text-sm font-medium ${active ? "text-primary" : "text-foreground"}`}>{t(meta.labelKey as any)}</span>
                <span className="block text-xs text-muted-foreground mt-0.5">{t(meta.descKey as any)}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Config for the active method only */}
      {!locked && !(viewOnly && value.method === "accessToken") && <div className="rounded-lg border border-border p-3 bg-muted/30">
        {value.method === "accessToken" && (
          <p className="text-xs leading-5 text-muted-foreground">{t("authAccessTokenHint")}</p>
        )}

        {value.method === "basic" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <GenField
              label={t("clientId")}
              value={value.clientId}
              onChange={(v) => patch({ clientId: v })}
              onGenerate={() => patch({ clientId: generateAccessToken() })}
              placeholder={t("enterClientId")}
              readOnly={readOnly}
            />
            <GenField
              label={t("username")}
              value={value.username}
              onChange={(v) => patch({ username: v })}
              onGenerate={() => patch({ username: genUsername() })}
              placeholder={t("enterUsername")}
              readOnly={readOnly}
            />
            <GenField
              label={t("password")}
              value={value.password}
              onChange={(v) => patch({ password: v })}
              onGenerate={() => patch({ password: generateAccessToken() })}
              placeholder={readOnly ? "••••••••" : t("enterPassword")}
              type={readOnly ? "password" : undefined}
              readOnly={readOnly}
            />
            {!readOnly && <p className="md:col-span-3 text-xs text-muted-foreground">{t("authBasicHint")}</p>}
          </div>
        )}

        {value.method === "ssl" && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <FieldLabel>{t("certificatePem")}</FieldLabel>
              {!readOnly && (
                <>
                  <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                    <Upload className="h-4 w-4 me-2" /> {t("uploadCertificate")}
                  </Button>
                  <input ref={fileRef} type="file" accept=".pem,.crt,.cer,.key,.txt" className="hidden" onChange={onCertFile} />
                </>
              )}
            </div>
            <Textarea
              value={value.sslCert}
              onChange={(e) => patch({ sslCert: e.target.value })}
              placeholder={"-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----"}
              className="font-mono text-xs min-h-[120px] placeholder:text-xs"
              dir="ltr"
              disabled={readOnly}
            />
            <p className="text-xs text-muted-foreground mt-1.5">{t("certificatePemHint")}</p>
          </div>
        )}
      </div>}
    </div>
  );
};

export default SecurityConfig;
