import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Activity, ArrowLeft, CalendarDays, Code2, Copy, ExternalLink, FileText, Info, Layers, MessageSquare, Play, Terminal, Wallet } from "lucide-react";
import { useAiModelStatsQuery } from "@paapeli/api";
import { toast } from "@/shared/lib/toast";
import { Button } from "@/features/factory/components/ui/button";
import { Input } from "@/features/factory/components/ui/input";
import { AI_INFERENCE_BASE } from "@/shell/nav/aiInferenceNav";
import { AI_API_BASE_URL } from "../lib/catalog";
import { compactTokens, TASK_ICON, TASK_LABEL, useCatalog } from "../lib/models";
import type { InferenceModel } from "../lib/types";
import { useT } from "../i18n";
import { Badge, Card, DetailRow, IconTile, MetricCard, MetricRow, Page, SectionCard, useAmount, useCurrency, useNum } from "../ui";

/* One model: what it is, what it costs, how it has performed, and how to call
   it. The four fact cards are the device page's KPI cards; the tabs are the
   device detail page's underlined tabs. */

type Tab = "overview" | "performance" | "integration" | "pricing";
type Lang = "curl" | "python" | "javascript";

export default function ModelDetail() {
  const t = useT();
  const currency = useCurrency();
  const num = useNum();
  const amount = useAmount();
  const navigate = useNavigate();
  const { modelId = "" } = useParams();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get("tab") === "api" ? "integration" : "overview");
  const { find, isLoading } = useCatalog();

  const model = find(modelId);
  /* Arrived here from the catalogue's "compare selected". */
  const other = find(params.get("compare"));

  if (!model) {
    return (
      <Page>
        <div className="py-16 text-center text-sm text-muted-foreground">{isLoading ? t("Loading models…") : t("Model not found")}</div>
      </Page>
    );
  }

  const isEmbedding = model.task === "embedding";
  const TaskIcon = TASK_ICON[model.task];
  const priceText = (value: number | null) => (value === null ? t("Not priced yet") : amount(value));

  const tabs: { key: Tab; label: string; icon: typeof MessageSquare }[] = [
    { key: "overview", label: t("Overview"), icon: MessageSquare },
    { key: "performance", label: t("Performance"), icon: Activity },
    { key: "integration", label: t("API integration"), icon: Code2 },
    { key: "pricing", label: t("Pricing"), icon: FileText },
  ];

  return (
    <Page>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-foreground">{model.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-muted-foreground" dir="ltr">{model.id}</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label={t("Copy model ID")}
              onClick={() => {
                void navigator.clipboard.writeText(model.id);
                toast.success(t("Copied"));
              }}
            >
              <Copy className="size-3.5" />
            </Button>
            <Badge tone={model.connected ? "ok" : "gray"}>{model.connected ? t("Connected") : t("Not connected yet")}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => navigate(`${AI_INFERENCE_BASE}/models`)}>
            <ArrowLeft className="size-4 me-2 rtl:rotate-180" />
            {t("All models")}
          </Button>
          <Button variant="outline" onClick={() => setTab("integration")}>
            <Terminal className="size-4 me-2" />
            API
          </Button>
          <Button
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={!model.connected}
            onClick={() => navigate(`${AI_INFERENCE_BASE}/playground?model=${model.id}`)}
          >
            <Play className="size-4 me-2" />
            {t("Try in Playground")}
          </Button>
        </div>
      </div>

      <MetricRow>
        <MetricCard
          label={t("Task")}
          value={t(TASK_LABEL[model.task])}
          icon={TaskIcon}
          foot={isEmbedding ? `${t("Text")} → ${t("Vector")}` : `${t("Text")} → ${t("Text")}`}
        />
        <MetricCard
          label={isEmbedding ? t("Input price / 1M") : t("Input / output price / 1M")}
          value={
            model.inputPrice === null
              ? t("Not priced yet")
              : isEmbedding || model.outputPrice === null
                ? amount(model.inputPrice)
                : `${amount(model.inputPrice)} / ${amount(model.outputPrice)}`
          }
          unit={model.inputPrice === null ? undefined : currency}
          icon={Wallet}
          tone="emerald"
        />
        <MetricCard
          label={t("Context")}
          value={<span dir="ltr">{num(compactTokens(model.contextTokens))}</span>}
          unit={t("tokens")}
          icon={Layers}
          tone="blue"
        />
        <MetricCard
          label={t("Released")}
          value={model.releasedOn ? <span dir="ltr">{num(model.releasedOn)}</span> : "-"}
          icon={CalendarDays}
          tone="violet"
          foot={model.knowledgeCutoff ? `${t("Knowledge cutoff")} ${num(model.knowledgeCutoff)}` : undefined}
        />
      </MetricRow>

      <div className="mb-5 flex gap-6 overflow-x-auto border-b border-border">
        {tabs.map((tb) => (
          <button
            key={tb.key}
            type="button"
            onClick={() => setTab(tb.key)}
            className={
              tab === tb.key
                ? "flex shrink-0 items-center gap-1.5 border-b-2 border-primary pb-2.5 text-sm font-medium text-primary"
                : "flex shrink-0 items-center gap-1.5 border-b-2 border-transparent pb-2.5 text-sm text-muted-foreground hover:text-foreground"
            }
          >
            <tb.icon className="size-4" />
            {tb.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          {tab === "overview" && (
            <SectionCard
              title={
                <span className="flex items-center gap-2.5">
                  <IconTile icon={TaskIcon} tone={isEmbedding ? "violet" : "brand"} />
                  {t("Model overview")}
                </span>
              }
            >
              <p dir="auto" className="text-start text-sm leading-relaxed text-muted-foreground">{model.description}</p>
              <div className="mt-4">
                <DetailRow label={t("Publisher")} value={model.publisher} />
                <DetailRow label={t("Serving context")} value={`${amount(model.contextTokens)} ${t("tokens")}`} />
                {model.maxOutputTokens !== null && (
                  <DetailRow label={t("Maximum output")} value={`${amount(model.maxOutputTokens)} ${t("tokens")}`} />
                )}
                {isEmbedding && model.dimensions !== null && <DetailRow label={t("Dimensions")} value={amount(model.dimensions)} />}
                {model.knowledgeCutoff && <DetailRow label={t("Knowledge cutoff")} value={<span dir="ltr">{num(model.knowledgeCutoff)}</span>} />}
                {!isEmbedding && (
                  <>
                    <DetailRow
                      label={t("Streaming")}
                      value={<Badge tone={model.capabilities.includes("streaming") ? "ok" : "gray"}>{t(model.capabilities.includes("streaming") ? "Supported" : "Not supported")}</Badge>}
                    />
                    <DetailRow label={t("Structured output")} value={model.capabilities.includes("json") ? "JSON" : "-"} />
                    <DetailRow
                      label={t("Tool calling")}
                      value={<Badge tone={model.capabilities.includes("tools") ? "ok" : "gray"}>{t(model.capabilities.includes("tools") ? "Supported" : "Not supported")}</Badge>}
                    />
                  </>
                )}
              </div>
              {model.sourceUrl && (
                <Button variant="outline" size="sm" className="mt-4" asChild>
                  <a href={model.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4 me-2" />
                    {t("Source model card")}
                  </a>
                </Button>
              )}
            </SectionCard>
          )}

          {tab === "performance" && <PerformanceTab model={model} />}
          {tab === "integration" && <IntegrationTab model={model} />}
          {tab === "pricing" && <PricingTab model={model} />}

          {other && (
            <SectionCard title={`${model.name} · ${other.name}`}>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {[model, other].map((m) => (
                  <div key={m.id}>
                    <p className="mb-2 font-semibold text-foreground">{m.name}</p>
                    <DetailRow label={t("Context")} value={amount(m.contextTokens)} />
                    <DetailRow label={t("Input tokens")} value={priceText(m.inputPrice)} />
                    <DetailRow label={t("Output tokens")} value={m.task === "embedding" ? "-" : priceText(m.outputPrice)} />
                    {m.task === "embedding" && <DetailRow label={t("Dimensions")} value={amount(m.dimensions ?? 0)} />}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <SectionCard title={t("Usage pricing")}>
            <p className="text-xs text-muted-foreground">{t("Per 1 million tokens")}</p>
            <div className="mt-4 border-t border-border/60 pt-3">
              <p className="text-xs text-muted-foreground">{t("Input tokens")}</p>
              <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
                {priceText(model.inputPrice)}{" "}
                {model.inputPrice !== null && <span className="text-xs font-normal text-muted-foreground">{currency}</span>}
              </p>
            </div>
            {!isEmbedding && (
              <div className="mt-3 border-t border-border/60 pt-3">
                <p className="text-xs text-muted-foreground">{t("Output tokens")}</p>
                <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
                  {priceText(model.outputPrice)}{" "}
                  {model.outputPrice !== null && <span className="text-xs font-normal text-muted-foreground">{currency}</span>}
                </p>
              </div>
            )}
            <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              {t("Pay for the tokens you use. No GPU setup is required.")}
            </p>
          </SectionCard>
        </div>
      </div>
    </Page>
  );

  function PerformanceTab({ model: m }: { model: InferenceModel }) {
    const { data, isLoading: loading } = useAiModelStatsQuery(m.id);
    const ms = (v: number | null | undefined) => (v === null || v === undefined ? "-" : v >= 1000 ? `${num((v / 1000).toFixed(2))} s` : `${num(Math.round(v))} ms`);
    return (
      <SectionCard title={t("Performance")} action={data ? <Badge tone="gray">{t("Last {n} days").replace("{n}", num(data.days))}</Badge> : undefined}>
        <p className="mb-3 text-xs text-muted-foreground">{t("Measured from calls made through Paapeli, across all workspaces.")}</p>
        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{t("Loading…")}</p>
        ) : !data || data.calls === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{t("No calls have been measured for this model yet.")}</p>
        ) : (
          <>
            <DetailRow label={t("Calls")} value={amount(data.calls)} />
            <DetailRow label={t("Success rate")} value={data.successRate === null ? "-" : `${num((data.successRate * 100).toFixed(1))}%`} />
            <DetailRow label={t("Latency, median")} value={ms(data.latencyP50Ms)} />
            <DetailRow label={t("Latency, 90th percentile")} value={ms(data.latencyP90Ms)} />
            {!isEmbedding && <DetailRow label={t("Time to first token, median")} value={ms(data.ttftP50Ms)} />}
            {!isEmbedding && (
              <DetailRow
                label={t("Output speed, median")}
                value={data.throughputP50 === null ? "-" : `${num(data.throughputP50.toFixed(1))} ${t("tokens/s")}`}
              />
            )}
          </>
        )}
      </SectionCard>
    );
  }

  function IntegrationTab({ model: m }: { model: InferenceModel }) {
    const [lang, setLang] = useState<Lang>("curl");
    const embedding = m.task === "embedding";
    const samples: Record<Lang, string> = embedding
      ? {
          curl: `curl ${AI_API_BASE_URL}/embeddings \\
  -H "Authorization: Bearer $PAAPELI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "${m.id}", "input": ["first text", "second text"]}'`,
          python: `from openai import OpenAI
import os

client = OpenAI(
    base_url="${AI_API_BASE_URL}",
    api_key=os.environ["PAAPELI_API_KEY"],
)

result = client.embeddings.create(model="${m.id}", input=["first text", "second text"])
print(len(result.data[0].embedding))`,
          javascript: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${AI_API_BASE_URL}",
  apiKey: process.env.PAAPELI_API_KEY,
});

const result = await client.embeddings.create({ model: "${m.id}", input: ["first text", "second text"] });`,
        }
      : {
          curl: `curl ${AI_API_BASE_URL}/chat/completions \\
  -H "Authorization: Bearer $PAAPELI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "${m.id}", "messages": [{"role": "user", "content": "Hello"}], "stream": true}'`,
          python: `from openai import OpenAI
import os

client = OpenAI(
    base_url="${AI_API_BASE_URL}",
    api_key=os.environ["PAAPELI_API_KEY"],
)

response = client.chat.completions.create(
    model="${m.id}",
    messages=[{"role": "user", "content": "Hello"}],
)
print(response.choices[0].message.content)`,
          javascript: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${AI_API_BASE_URL}",
  apiKey: process.env.PAAPELI_API_KEY,
});

const response = await client.chat.completions.create({
  model: "${m.id}",
  messages: [{ role: "user", content: "Hello" }],
});`,
        };
    return (
      <SectionCard title={t("Quick start")} action={<Badge tone="warn">{t("OpenAI-compatible")}</Badge>}>
        <p className="text-xs text-muted-foreground">{t("Base URL")}</p>
        <code className="mt-1 block rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs" dir="ltr">
          {AI_API_BASE_URL}
        </code>
        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex gap-1 rounded-lg border border-border p-0.5">
            {(["curl", "python", "javascript"] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={lang === l ? "rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary" : "rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"}
              >
                {l === "curl" ? "cURL" : l === "python" ? "Python" : "JavaScript"}
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void navigator.clipboard.writeText(samples[lang]);
              toast.success(t("Copied"));
            }}
          >
            <Copy className="size-3.5 me-1.5" />
            {t("Copy")}
          </Button>
        </div>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs leading-relaxed text-slate-100" dir="ltr">
          {samples[lang]}
        </pre>
        <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          {t("Use an API key from Cloud Management with the AI Inference product granted.")}
        </p>
      </SectionCard>
    );
  }

  function PricingTab({ model: m }: { model: InferenceModel }) {
    const [inputTokens, setInputTokens] = useState("1000");
    const [outputTokens, setOutputTokens] = useState("500");
    const embedding = m.task === "embedding";

    /* An estimate from the same prices the cards show, so the two can never
       tell a reader different things. */
    const estimate = useMemo(() => {
      if (m.inputPrice === null) return null;
      const inCost = ((Number(inputTokens) || 0) / 1_000_000) * m.inputPrice;
      const outCost = embedding || m.outputPrice === null ? 0 : ((Number(outputTokens) || 0) / 1_000_000) * m.outputPrice;
      return inCost + outCost;
    }, [inputTokens, outputTokens, m, embedding]);

    return (
      <SectionCard title={t("Estimate a request")}>
        {estimate === null ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("This model is not priced yet.")}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-foreground">{t("Input tokens")}</span>
                <Input value={inputTokens} onChange={(e) => setInputTokens(e.target.value)} inputMode="numeric" dir="ltr" />
              </label>
              {!embedding && (
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-foreground">{t("Output tokens")}</span>
                  <Input value={outputTokens} onChange={(e) => setOutputTokens(e.target.value)} inputMode="numeric" dir="ltr" />
                </label>
              )}
            </div>
            <Card className="mt-4 flex items-baseline justify-between">
              <span className="text-xs text-muted-foreground">{t("Estimated cost")}</span>
              <span className="text-lg font-bold text-foreground tabular-nums">
                {num(estimate.toFixed(3))} <span className="text-xs font-normal text-muted-foreground">{currency}</span>
              </span>
            </Card>
          </>
        )}
      </SectionCard>
    );
  }
}
