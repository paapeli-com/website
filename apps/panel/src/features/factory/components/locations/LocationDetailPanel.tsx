import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/features/factory/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/features/factory/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/features/factory/components/ui/tabs";
import {
  MapPin,
  Plus,
  ArrowRight,
  ArrowLeft,
  Box,
  Router,
  Cpu,
  Tag,
} from "lucide-react";
import type { TreeNode } from "./LocationTreeNode";
import { useState, useMemo } from "react";
import { nodeDisplayName, localizedKindLabel } from "@/features/factory/lib/locationLabels";
import { tagText } from "@/features/factory/lib/locationLabels";
import { assetTypeLabel } from "@/features/factory/i18n/solutionText";
import { formatRelativeTime } from "@/features/factory/lib/relativeTime";

export interface AssetPreview {
  id: string;
  name: string;
  kind: "device" | "gateway" | "other";
  typeLabel: string;
  status: "online" | "offline" | "error";
  /** ISO timestamp of the last server-side change. */
  updated: string;
}

interface LocationDetailPanelProps {
  node: TreeNode | null;
  /** Every device here and below, newest first; the panel lists the first ten. */
  assets: AssetPreview[];
  totalAssetCount: number;
  parentNode: TreeNode | null;
  onAddAsset: () => void;
  onViewAllAssets: () => void;
  onNavigateAsset: (assetId: string) => void;
  onEditLabel: () => void;
}

const PREVIEW_COUNT = 10;

const fmtType = (t: (k: any) => string, type: string) => {
  switch (type) {
    case "organization": return t("organization");
    case "location": return t("locationLabel");
    case "area": return t("areaUnit");
    case "asset": return t("assets");
    default: return type;
  }
};

const kindIcon = (kind: AssetPreview["kind"]) => {
  switch (kind) {
    case "gateway": return <Router className="h-4 w-4" />;
    case "other": return <Cpu className="h-4 w-4" />;
    default: return <Box className="h-4 w-4" />;
  }
};

export const LocationDetailPanel = ({
  node,
  assets,
  totalAssetCount,
  parentNode,
  onAddAsset,
  onViewAllAssets,
  onNavigateAsset,
  onEditLabel,
}: LocationDetailPanelProps) => {
  const { t, isRTL, formatNumber, language } = useLanguage();
  /* Devices is the landing tab now that "All Assets" is gone. The total it
     replaced is still shown, as the Total assets context card above. */
  const [tab, setTab] = useState<"device" | "gateway" | "other">("device");

  const counts = useMemo(() => {
    const c = { device: 0, gateway: 0, other: 0 };
    assets.forEach((a) => { c[a.kind]++; });
    return c;
  }, [assets]);

  if (!node) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-20">
        <MapPin className="h-12 w-12 mb-4 opacity-20" />
        <p className="text-sm">{t("selectLocationPrompt")}</p>
      </div>
    );
  }

  const filtered = assets.filter((a) => a.kind === tab);

  const statusDot = (s: AssetPreview["status"]) => {
    const color = s === "online" ? "bg-green-500" : s === "error" ? "bg-red-500" : "bg-muted-foreground/50";
    const label = s === "online" ? t("online") : s === "error" ? (t("errorStatus") || "Error") : t("offline");
    return (
      <span className="inline-flex items-center gap-1.5 text-sm">
        <span className={`h-2 w-2 rounded-full ${color}`} />
        {label}
      </span>
    );
  };

  return (
    <div className="p-4 space-y-4" dir={isRTL ? "rtl" : "ltr"}>
      {/* Context cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <ContextCard label={t("locationType")} value={node.type === "organization" ? t("rootBranch") : assetTypeLabel(node.assetType ?? "", fmtType(t, node.type), language)} />
        <ContextCard label={t("parentLocation")} value={parentNode ? nodeDisplayName(parentNode, t) : "-"} />
        <ContextCard label={t("totalAssets")} value={formatNumber(totalAssetCount)} />
        <ContextCard label={t("lastUpdated")} value={node.updatedAt ? formatRelativeTime(node.updatedAt, t, formatNumber) : "-"} />
        <LabelCard
          label={tagText(node, t)}
          onEdit={onEditLabel}
          editable={node.type !== "organization"}
        />
      </div>

      {/* Assets list. Shown for every node, including ones canonicalized to
          "asset": devices are assigned per asset id and that query works the
          same at any depth, so a node this deep still has a real (often empty)
          list rather than nothing to show. */}
      <div className="rounded-lg border bg-card">
        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b">
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
            <TabsList className="bg-transparent p-0 h-auto gap-4">
              <TabsTrigger
                value="device"
                className="px-0 pb-2 rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none"
              >
                <span dir={isRTL ? "rtl" : "ltr"} className="inline-flex items-center gap-1.5">
                  <span>{t("devicesLabel") || t("devices")}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{formatNumber(counts.device)}</span>
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="gateway"
                className="px-0 pb-2 rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none"
              >
                <span dir={isRTL ? "rtl" : "ltr"} className="inline-flex items-center gap-1.5">
                  <span>{t("gateways")}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{formatNumber(counts.gateway)}</span>
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="other"
                className="px-0 pb-2 rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none"
              >
                <span dir={isRTL ? "rtl" : "ltr"} className="inline-flex items-center gap-1.5">
                  <span>{t("other")}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{formatNumber(counts.other)}</span>
                </span>
              </TabsTrigger>

            </TabsList>
          </Tabs>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-3">
            <Box className="h-10 w-10 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">{t("noAssetsInLocation")}</p>
            <Button size="sm" onClick={onAddAsset} className="mt-1">
              <Plus className="h-4 w-4" /> {t("addAsset")}
            </Button>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("name")}</TableHead>
                  <TableHead>{t("locationType")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead>{t("updated") || t("lastUpdated")}</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.slice(0, PREVIEW_COUNT).map((a) => (
                  <TableRow
                    key={a.id}
                    className="cursor-pointer"
                    onClick={() => onNavigateAsset(a.id)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2 font-medium">
                        <span className="h-7 w-7 rounded-md bg-primary/10 text-primary inline-flex items-center justify-center">
                          {kindIcon(a.kind)}
                        </span>
                        {a.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{localizedKindLabel(a.kind, t)}</TableCell>
                    <TableCell>{statusDot(a.status)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatRelativeTime(a.updated, t, formatNumber)}</TableCell>
                    <TableCell className="text-end text-muted-foreground">
                      {isRTL ? <ArrowLeft className="h-4 w-4 inline" /> : <ArrowRight className="h-4 w-4 inline" />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {totalAssetCount > 0 && (
              <button
                onClick={onViewAllAssets}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 border-t text-sm text-primary hover:bg-accent/50 transition-colors"
              >
                {t("viewAllAssets")} ({formatNumber(totalAssetCount)})
                {isRTL ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const ContextCard = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-lg border bg-card px-4 py-3">
    <div className="text-xs text-muted-foreground mb-1">{label}</div>
    <div className="text-sm font-semibold truncate" title={value}>{value}</div>
  </div>
);

const LabelCard = ({
  label,
  onEdit,
  editable,
}: {
  label?: string;
  onEdit: () => void;
  editable: boolean;
}) => {
  const { t, isRTL } = useLanguage();
  const tags = (label ?? "").split(/[,،]/).map((v) => v.trim()).filter(Boolean);

  const content = (
    <>
      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
        <Tag className="h-3.5 w-3.5" />
        {t("tagsLabel")}
      </div>
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <span key={tag} className="max-w-full truncate rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary" title={tag}>
              {tag}
            </span>
          ))}
        </div>
      ) : (
        <div className="text-sm text-muted-foreground">-</div>
      )}
    </>
  );

  // The product root asset is immutable server-side — show it read-only.
  if (!editable) {
    return (
      <div className="flex flex-col rounded-lg border bg-card px-4 py-3" dir={isRTL ? "rtl" : "ltr"}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onEdit}
      dir={isRTL ? "rtl" : "ltr"}
      aria-label={t("editLabel")}
      className="flex flex-col rounded-lg border bg-card px-4 py-3 text-start hover:bg-accent/50 transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
    >
      {content}
    </button>
  );
};
