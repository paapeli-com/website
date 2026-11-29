import { Fragment, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/shared/lib/toast";
import { ChevronDown, ChevronUp, Copy, Eye, GitCompare, Layers, MessageSquare, Network, Play, Plus, PlugZap } from "lucide-react";
import { Button } from "@/features/factory/components/ui/button";
import { Checkbox } from "@/features/factory/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/features/factory/components/ui/table";
import { ListToolbar, type ActionItem, type FilterField, type SortOption } from "@/features/factory/components/panel/ListToolbar";
import { SmartPagination } from "@/features/factory/components/SmartPagination";
import { AI_INFERENCE_BASE, centralApiKeysPath } from "@/shell/nav/aiInferenceNav";
import { compactTokens, TASK_ICON, TASK_LABEL, useCatalog } from "../lib/models";
import type { InferenceModel, ModelTask } from "../lib/types";
import { useT } from "../i18n";
import { Badge, MetricCard, MetricRow, Page, PageHead, useAmount, useCurrency, useNum } from "../ui";

/* The model catalogue, from the gateway.
 *
 * The table is the device list's: the shared ListToolbar in the same order,
 * a chevron column, and a row that opens in place to show the model's
 * details in the same bordered fields the device rows use. "View" opens the
 * model's own page. */

const PAGE_SIZE = 8;

const ExpandField = ({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) => (
  <div className="rounded-lg border bg-background px-4 py-3 text-center">
    <div className="mb-1 text-xs text-muted-foreground">{label}</div>
    <div className="truncate text-sm font-medium" dir={ltr ? "ltr" : undefined}>{value}</div>
  </div>
);

export default function Models() {
  const t = useT();
  const currency = useCurrency();
  const num = useNum();
  const amount = useAmount();
  const navigate = useNavigate();
  const { models: all, isLoading, isError, refetch, isFetching } = useCatalog();

  const [query, setQuery] = useState("");
  /* "text" is chat and code together, what the Text & code card counts. */
  const [task, setTask] = useState<"all" | "text" | ModelTask>("all");
  const [publisher, setPublisher] = useState("all");
  const [capability, setCapability] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [sortKey, setSortKey] = useState("default");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<string[]>([]);

  const publishers = useMemo(() => Array.from(new Set(all.map((m) => m.publisher))).sort(), [all]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = all.filter((m) => {
      if (task === "text" && m.task === "embedding") return false;
      if (task !== "all" && task !== "text" && m.task !== task) return false;
      if (publisher !== "all" && m.publisher !== publisher) return false;
      if (capability !== "all" && !m.capabilities.includes(capability)) return false;
      if (availability === "connected" && !m.connected) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    });
    /* Sorting is over the whole filtered set, not the page on screen. An
       unpriced model sorts after every priced one. */
    const price = (m: InferenceModel) => m.inputPrice ?? Number.POSITIVE_INFINITY;
    const sorted = [...rows];
    if (sortKey === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortKey === "priceAsc") sorted.sort((a, b) => price(a) - price(b));
    if (sortKey === "priceDesc") sorted.sort((a, b) => (b.inputPrice ?? -1) - (a.inputPrice ?? -1));
    if (sortKey === "context") sorted.sort((a, b) => b.contextTokens - a.contextTokens);
    return sorted;
  }, [all, query, task, publisher, capability, availability, sortKey]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const resetPage = () => setPage(1);

  const counts = useMemo(
    () => ({
      all: all.length,
      connected: all.filter((m) => m.connected).length,
      textCode: all.filter((m) => m.task !== "embedding").length,
      embedding: all.filter((m) => m.task === "embedding").length,
      chat: all.filter((m) => m.task === "chat").length,
      code: all.filter((m) => m.task === "code").length,
    }),
    [all],
  );

  const selectedModels = all.filter((m) => selected.has(m.id));
  const pageSelected = paged.length > 0 && paged.every((m) => selected.has(m.id));
  const someSelected = paged.some((m) => selected.has(m.id));

  const toggleAll = (checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      paged.forEach((m) => (checked ? next.add(m.id) : next.delete(m.id)));
      return next;
    });

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleExpand = (id: string) =>
    setExpanded((prev) => (prev.includes(id) ? prev.filter((k) => k !== id) : [...prev, id]));

  const filterFields: FilterField[] = [
    {
      key: "task",
      label: t("Task & capabilities"),
      value: task,
      onChange: (v) => { setTask(v as typeof task); resetPage(); },
      options: [
        { value: "all", label: `${t("All models")} (${num(counts.all)})` },
        { value: "chat", label: `${t("Chat")} (${num(counts.chat)})` },
        { value: "code", label: `${t("Code")} (${num(counts.code)})` },
        { value: "embedding", label: `${t("Embedding")} (${num(counts.embedding)})` },
        { value: "text", label: t("Text & code") },
      ],
    },
    {
      key: "publisher",
      label: t("Publisher"),
      value: publisher,
      onChange: (v) => { setPublisher(v); resetPage(); },
      options: [{ value: "all", label: t("All publishers") }, ...publishers.map((p) => ({ value: p, label: p }))],
    },
    {
      key: "capability",
      label: t("Capabilities"),
      value: capability,
      onChange: (v) => { setCapability(v); resetPage(); },
      options: [
        { value: "all", label: t("All capabilities") },
        { value: "tools", label: t("Tools") },
        { value: "json", label: t("JSON output") },
        { value: "streaming", label: t("Streaming") },
      ],
    },
    {
      key: "availability",
      label: t("Availability"),
      value: availability,
      onChange: (v) => { setAvailability(v); resetPage(); },
      options: [
        { value: "all", label: t("All models") },
        { value: "connected", label: t("Connected") },
      ],
    },
  ];

  const sortOptions: SortOption[] = [
    { key: "default", label: t("Model") },
    { key: "name", label: t("Model") + " A-Z" },
    { key: "priceAsc", label: t("Price / 1M tokens") + " ↑" },
    { key: "priceDesc", label: t("Price / 1M tokens") + " ↓" },
    { key: "context", label: t("Context") },
  ];

  /* Comparison only makes sense between models whose output is the same kind
     of thing: two text models, or two embedding models. */
  const comparable =
    selectedModels.length === 2 &&
    (selectedModels[0].task === "embedding") === (selectedModels[1].task === "embedding");

  const actions: ActionItem[] = [
    {
      key: "compare",
      label: t("Compare selected"),
      icon: GitCompare,
      disabled: !comparable,
      onSelect: () => {
        if (!comparable) {
          toast.error(t("Select two models of the same type to compare."));
          return;
        }
        const [a, b] = selectedModels;
        navigate(
          a.task === "embedding"
            ? `${AI_INFERENCE_BASE}/models/${a.id}?compare=${b.id}`
            : `${AI_INFERENCE_BASE}/playground?model=${a.id}&compare=${b.id}`,
        );
      },
    },
    {
      key: "copy",
      label: t("Copy model IDs"),
      icon: Copy,
      onSelect: () => {
        void navigator.clipboard.writeText(selectedModels.map((m) => m.id).join("\n"));
        toast.success(t("Model IDs copied."));
      },
    },
  ];

  const price = (value: number | null) => (value === null ? t("Not priced yet") : `${amount(value)} ${currency}`);

  return (
    <Page>
      <PageHead
        title={t("Models")}
        actions={
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => navigate(centralApiKeysPath(true))}>
            <Plus className="size-4 me-2" />
            {t("Create API key")}
          </Button>
        }
      />

      <MetricRow>
        <MetricCard
          label={t("All models")}
          value={num(counts.all)}
          unit={t("models")}
          icon={Layers}
          selected={task === "all" && availability === "all"}
          onClick={() => { setTask("all"); setAvailability("all"); resetPage(); }}
        />
        <MetricCard
          label={t("Text & code")}
          value={num(counts.textCode)}
          unit={t("models")}
          icon={MessageSquare}
          tone="blue"
          selected={task === "text"}
          onClick={() => { setTask("text"); resetPage(); }}
        />
        <MetricCard
          label={t("Embeddings")}
          value={num(counts.embedding)}
          unit={t("models")}
          icon={Network}
          tone="violet"
          selected={task === "embedding"}
          onClick={() => { setTask("embedding"); resetPage(); }}
        />
        <MetricCard
          label={t("Connected")}
          value={num(counts.connected)}
          unit={t("models")}
          icon={PlugZap}
          tone="emerald"
          foot={t("Ready to accept requests")}
          selected={availability === "connected"}
          onClick={() => { setAvailability("connected"); resetPage(); }}
        />
      </MetricRow>

      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <ListToolbar
          className="mb-4"
          search={{ value: query, onChange: (v) => { setQuery(v); resetPage(); }, placeholder: t("Search name, model ID or use case") }}
          view={{ value: "table", onChange: () => {}, available: ["table"] }}
          onRefresh={() => void refetch()}
          isRefreshing={isFetching}
          filter={{
            fields: filterFields,
            activeCount: [task, publisher, capability, availability].filter((v) => v !== "all").length,
            onClear: () => { setTask("all"); setPublisher("all"); setCapability("all"); setAvailability("all"); resetPage(); },
          }}
          sort={{ options: sortOptions, value: sortKey, onChange: setSortKey }}
          actions={actions}
          selectionCount={selected.size}
        />

        <div className="overflow-hidden rounded-lg border text-sm [&_td]:p-3 [&_td]:text-sm [&_th]:h-10 [&_th]:text-xs">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-10">
                  <Checkbox
                    checked={pageSelected ? true : someSelected ? "indeterminate" : false}
                    onCheckedChange={(c) => toggleAll(!!c)}
                    aria-label={t("Models")}
                  />
                </TableHead>
                <TableHead className="w-[36px]" />
                <TableHead>{t("Model")}</TableHead>
                <TableHead>{t("Task & capabilities")}</TableHead>
                <TableHead>{t("Context")}</TableHead>
                <TableHead>{t("Price / 1M tokens")}</TableHead>
                <TableHead className="text-end">{t("Actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading || isError || filtered.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7}>
                    <p className="py-12 text-center text-muted-foreground">
                      {isLoading ? t("Loading models…") : isError ? t("The model list could not be loaded.") : t("No models match these filters.")}
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                paged.map((m) => {
                  const Icon = TASK_ICON[m.task];
                  const isExpanded = expanded.includes(m.id);
                  return (
                    <Fragment key={m.id}>
                      <TableRow className="cursor-pointer border-b hover:bg-muted/30" onClick={() => toggleExpand(m.id)}>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <Checkbox checked={selected.has(m.id)} onCheckedChange={() => toggleOne(m.id)} aria-label={m.name} />
                        </TableCell>
                        <TableCell>
                          {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-medium text-foreground">{m.name}</span>
                              {/* An id is an identifier; it reads left to right in any language. */}
                              <span className="block font-mono text-xs text-muted-foreground" dir="ltr">{m.id}</span>
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={m.task === "embedding" ? "embedding" : "chat"}>{t(TASK_LABEL[m.task])}</Badge>
                            {!m.connected && <Badge tone="gray">{t("Not connected yet")}</Badge>}
                          </span>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {m.task === "embedding"
                              ? `${amount(m.dimensions ?? 0)} ${t("dimensions")}`
                              : m.capabilities
                                  .filter((c) => c !== "streaming")
                                  .map((c) => (c === "tools" ? t("Tools") : t("JSON output")))
                                  .join(" · ")}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium text-foreground tabular-nums" dir="ltr">{num(compactTokens(m.contextTokens))}</span>
                          <div className="text-xs text-muted-foreground">{t("tokens")}</div>
                        </TableCell>
                        <TableCell>
                          {m.inputPrice === null ? (
                            <span className="text-xs text-muted-foreground">{t("Not priced yet")}</span>
                          ) : (
                            <>
                              <span className="font-medium text-foreground tabular-nums">
                                {amount(m.inputPrice)}
                                {m.outputPrice !== null && ` / ${amount(m.outputPrice)}`}
                              </span>
                              <div className="text-xs text-muted-foreground">
                                {m.outputPrice !== null ? `${t("Input / output")} · ${currency}` : `${t("Input")} · ${currency}`}
                              </div>
                            </>
                          )}
                        </TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => navigate(`${AI_INFERENCE_BASE}/models/${m.id}`)}>
                              <Eye className="h-3.5 w-3.5" /> {t("View")}
                            </Button>
                            <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" disabled={!m.connected} onClick={() => navigate(`${AI_INFERENCE_BASE}/playground?model=${m.id}`)}>
                              <Play className="h-3.5 w-3.5" /> {t("Try in Playground")}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {isExpanded && (
                        <TableRow className="bg-muted/20 hover:bg-muted/20">
                          <TableCell colSpan={7} className="p-4">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                              <ExpandField label={t("Model ID")} value={m.id} ltr />
                              <ExpandField label={t("Publisher")} value={m.publisher} />
                              <ExpandField label={t("Context")} value={`${amount(m.contextTokens)} ${t("tokens")}`} />
                              {m.task === "embedding" ? (
                                <ExpandField label={t("Dimensions")} value={amount(m.dimensions ?? 0)} />
                              ) : (
                                <ExpandField
                                  label={t("Maximum output")}
                                  value={m.maxOutputTokens === null ? "-" : `${amount(m.maxOutputTokens)} ${t("tokens")}`}
                                />
                              )}
                              <ExpandField label={t("Input price / 1M")} value={price(m.inputPrice)} />
                              <ExpandField
                                label={t("Output price / 1M")}
                                value={m.task === "embedding" ? t("Not billed") : price(m.outputPrice)}
                              />
                              <ExpandField label={t("Released")} value={m.releasedOn ? num(m.releasedOn) : "-"} ltr />
                              <ExpandField label={t("Status")} value={m.connected ? t("Connected") : t("Not connected yet")} />
                            </div>
                            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                              <div className="rounded-lg border bg-background px-4 py-3">
                                <div className="mb-2 text-xs text-muted-foreground">{t("Description")}</div>
                                <p dir="auto" className="text-start text-sm leading-relaxed text-foreground">{m.description}</p>
                              </div>
                              <div className="rounded-lg border bg-background px-4 py-3">
                                <div className="mb-2 text-xs text-muted-foreground">{t("Capabilities")}</div>
                                {m.capabilities.length > 0 ? (
                                  <div className="flex flex-wrap gap-2">
                                    {m.capabilities.map((c) => (
                                      <span key={c} className="inline-flex items-center rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">
                                        {c === "tools" ? t("Tools") : c === "json" ? t("JSON output") : c === "streaming" ? t("Streaming") : c}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-xs text-muted-foreground">{t("Returns a vector")}</div>
                                )}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            {filtered.length > 0 ? `${num((currentPage - 1) * PAGE_SIZE + 1)}-${num(Math.min(currentPage * PAGE_SIZE, filtered.length))} ` : ""}
            {t("of")} {num(filtered.length)} {t("models")}
          </span>
          {totalPages > 1 && <SmartPagination currentPage={currentPage} totalPages={totalPages} onChange={setPage} />}
          <span>{t("Prices in {currency} · input and output billed separately").replace("{currency}", currency)}</span>
        </div>
      </div>
    </Page>
  );
}
