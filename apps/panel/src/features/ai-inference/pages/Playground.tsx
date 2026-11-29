import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Brain, Code2, Copy, GitCompare, Play, RotateCcw, Sparkles, Square, X } from "lucide-react";
import {
  aiInferenceService,
  AiInferenceError,
  type ChatMessage,
  type ChatRequest,
  type EmbeddingsResponse,
} from "@paapeli/api";
import { useActiveWorkspaceId } from "@paapeli/brand/workspace";
import { toast } from "@/shared/lib/toast";
import { Button } from "@/features/factory/components/ui/button";
import { Input } from "@/features/factory/components/ui/input";
import { Textarea } from "@/features/factory/components/ui/textarea";
import { Switch } from "@/features/factory/components/ui/switch";
import { Slider } from "@/features/factory/components/ui/slider";
import { AI_INFERENCE_BASE } from "@/shell/nav/aiInferenceNav";
import { AI_API_BASE_URL } from "../lib/catalog";
import { callCost, cosine, TASK_LABEL, useCatalog } from "../lib/models";
import type { InferenceModel } from "../lib/types";
import { useT } from "../i18n";
import { Badge, Page, PageHead, SectionCard, useAmount, useCurrency, useNum } from "../ui";

/* The Playground. Every answer here is the model's own, called through the
 * gateway exactly as an application would call it.
 *
 * Two shapes, by what the model returns. Chat and code models share one: they
 * take messages and return text, and a code model only gets code-shaped
 * starting prompts. An embedding model returns vectors, so its shape compares
 * the meaning of a few lines of text instead of printing numbers.
 *
 * Form or JSON on the request side shows the exact body that is sent; Preview
 * or JSON on the answer side shows what came back. A second text model can
 * answer the same prompt beside the first, for comparison. */

interface Turn {
  role: "user" | "assistant";
  content: string;
  reasoning?: string;
  meta?: { latencyMs: number; ttftMs?: number; input?: number; output?: number };
  error?: string;
}

interface Lane {
  modelId: string;
  turns: Turn[];
  raw: unknown;
}

const CHAT_PROMPTS = [
  { label: "Summarize in Persian", text: "این متن را در دو جمله خلاصه کن: پاپلی زیرساخت اجرای مدل‌های هوش مصنوعی را مدیریت می‌کند تا توسعه‌دهندگان روی ساخت محصول خود تمرکز کنند." },
  { label: "Translate", text: "Translate to English: پاپلی زیرساخت ابری برای اجرای مدل‌های هوش مصنوعی ارائه می‌دهد." },
  { label: "Explain", text: "Explain in three short points what an API rate limit is." },
];

const CODE_PROMPTS = [
  { label: "Write code", text: "Write a TypeScript function that debounces a callback, with a short usage example." },
  { label: "Review code", text: "Review this Python and point out the bug:\n\ndef average(xs):\n    return sum(xs) / len(xs) if xs else sum(xs) / 1" },
  { label: "Write SQL", text: "Write a PostgreSQL query that returns the 5 customers with the highest total order value in the last 30 days, from tables customers(id, name) and orders(customer_id, total, created_at)." },
];

const EMBEDDING_SAMPLE = "rain\nsnow\numbrella\napple\nguitar";

export default function Playground() {
  const t = useT();
  const num = useNum();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const workspaceId = useActiveWorkspaceId() ?? "";
  const { models, find, isLoading } = useCatalog();

  const [modelId, setModelId] = useState(params.get("model") ?? "");
  const [compareId, setCompareId] = useState(params.get("compare") ?? "");
  const model = find(modelId) ?? models.find((m) => m.connected) ?? models[0];
  const compare = find(compareId);
  const isEmbedding = model?.task === "embedding";
  const comparing = !!compare && !isEmbedding && compare.task !== "embedding" && compare.id !== model?.id;

  return (
    <Page>
      <PageHead
        title={t("Playground")}
        actions={
          <Button variant="outline" onClick={() => model && navigate(`${AI_INFERENCE_BASE}/models/${model.id}?tab=api`)}>
            <Code2 className="size-4 me-2" />
            {t("View API code")}
          </Button>
        }
      />
      {!model ? (
        <div className="py-16 text-center text-sm text-muted-foreground">{isLoading ? t("Loading models…") : t("No models are available.")}</div>
      ) : isEmbedding ? (
        <EmbeddingPlayground
          key={model.id}
          model={model}
          models={models}
          onModel={setModelId}
          workspaceId={workspaceId}
        />
      ) : (
        <ChatPlayground
          key={`${model.id}:${comparing ? compare!.id : ""}`}
          model={model}
          compare={comparing ? compare! : undefined}
          models={models}
          onModel={setModelId}
          onCompare={setCompareId}
          workspaceId={workspaceId}
        />
      )}
    </Page>
  );
}

  function ModelSelect({ value, onChange, models: list, allowNone }: { value: string; onChange: (id: string) => void; models: InferenceModel[]; allowNone?: boolean }) {
    const t = useT();
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
      >
        {allowNone && <option value="">{t("None")}</option>}
        {list.map((m) => (
          <option key={m.id} value={m.id} disabled={!m.connected}>
            {m.name}
            {m.connected ? "" : ` (${t("Not connected yet")})`}
          </option>
        ))}
      </select>
    );
  }

  /* ------------------------------------------------------------ Chat */

  function ChatPlayground({
    model: m,
    compare: c,
    models: list,
    onModel,
    onCompare,
    workspaceId: ws,
  }: {
    model: InferenceModel;
    compare?: InferenceModel;
    models: InferenceModel[];
    onModel: (id: string) => void;
    onCompare: (id: string) => void;
    workspaceId: string;
  }) {
    const t = useT();
    const num = useNum();
    const amount = useAmount();
    const currency = useCurrency();
    const [systemPrompt, setSystemPrompt] = useState("You are a helpful assistant. Answer clearly and concisely.");
    const [temperature, setTemperature] = useState(0.7);
    const [maxTokens, setMaxTokens] = useState("1024");
    const [stream, setStream] = useState(true);
    const [prompt, setPrompt] = useState("");
    const [requestView, setRequestView] = useState<"form" | "json">("form");
    const [answerView, setAnswerView] = useState<"preview" | "json">("preview");
    const [lanes, setLanes] = useState<Lane[]>(() => [m, ...(c ? [c] : [])].map((x) => ({ modelId: x.id, turns: [], raw: null })));
    const [running, setRunning] = useState(false);
    const abort = useRef<AbortController | null>(null);
    useEffect(() => () => abort.current?.abort(), []);

    const laneModels = [m, ...(c ? [c] : [])];
    const textModels = list.filter((x) => x.task !== "embedding");
    const prompts = m.task === "code" ? CODE_PROMPTS : CHAT_PROMPTS;

    const buildBody = (target: InferenceModel, history: Turn[], text: string): ChatRequest => {
      const messages: ChatMessage[] = [];
      if (systemPrompt.trim()) messages.push({ role: "system", content: systemPrompt.trim() });
      history.filter((h) => !h.error).forEach((h) => messages.push({ role: h.role, content: h.content }));
      messages.push({ role: "user", content: text });
      const max = Number(maxTokens);
      return {
        model: target.id,
        messages,
        temperature,
        ...(Number.isFinite(max) && max > 0 ? { max_tokens: Math.round(max) } : {}),
        stream: stream && target.capabilities.includes("streaming"),
      };
    };

    const previewBody = buildBody(m, lanes[0]?.turns ?? [], prompt.trim() || "…");

    const updateLane = (index: number, change: (lane: Lane) => Lane) =>
      setLanes((prev) => prev.map((lane, i) => (i === index ? change(lane) : lane)));

    const updateLast = (index: number, change: (turn: Turn) => Turn) =>
      updateLane(index, (lane) => ({ ...lane, turns: [...lane.turns.slice(0, -1), change(lane.turns[lane.turns.length - 1])] }));

    const runLane = async (index: number, target: InferenceModel, history: Turn[], text: string, signal: AbortSignal) => {
      const body = buildBody(target, history, text);
      const started = performance.now();
      updateLane(index, (lane) => ({ ...lane, turns: [...lane.turns, { role: "user", content: text }, { role: "assistant", content: "" }] }));
      try {
        if (body.stream) {
          const events: unknown[] = [];
          let ttft: number | undefined;
          let usage: { prompt_tokens?: number; completion_tokens?: number } | undefined;
          await aiInferenceService.streamChat(ws, body, {
            signal,
            onEvent: (event) => {
              events.push(event);
              const delta = (event.choices as { delta?: { content?: string; reasoning_content?: string } }[] | undefined)?.[0]?.delta;
              if (event.usage) usage = event.usage as typeof usage;
              if (delta?.content || delta?.reasoning_content) {
                if (ttft === undefined) ttft = performance.now() - started;
                updateLast(index, (turn) => ({
                  ...turn,
                  content: turn.content + (delta.content ?? ""),
                  reasoning: (turn.reasoning ?? "") + (delta.reasoning_content ?? "") || undefined,
                }));
              }
            },
          });
          updateLast(index, (turn) => ({
            ...turn,
            meta: { latencyMs: performance.now() - started, ttftMs: ttft, input: usage?.prompt_tokens, output: usage?.completion_tokens },
          }));
          updateLane(index, (lane) => ({ ...lane, raw: events }));
        } else {
          const answer = await aiInferenceService.chat(ws, body);
          const message = answer.choices?.[0]?.message;
          updateLast(index, (turn) => ({
            ...turn,
            content: message?.content ?? "",
            reasoning: message?.reasoning_content ?? undefined,
            meta: { latencyMs: performance.now() - started, input: answer.usage?.prompt_tokens, output: answer.usage?.completion_tokens },
          }));
          updateLane(index, (lane) => ({ ...lane, raw: answer }));
        }
      } catch (error) {
        if (signal.aborted) {
          updateLast(index, (turn) => ({ ...turn, meta: { latencyMs: performance.now() - started } }));
          return;
        }
        updateLast(index, (turn) => ({ ...turn, error: errorText(error, t) }));
      }
    };

    const run = async () => {
      const text = prompt.trim();
      if (!text || running || !ws) return;
      setPrompt("");
      setRunning(true);
      const controller = new AbortController();
      abort.current = controller;
      const histories = lanes.map((lane) => lane.turns);
      await Promise.all(laneModels.map((target, i) => runLane(i, target, histories[i] ?? [], text, controller.signal)));
      setRunning(false);
    };

    const clear = () => setLanes(laneModels.map((x) => ({ modelId: x.id, turns: [], raw: null })));

    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <SectionCard title={t("Configuration")}>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-foreground">{t("Model")}</span>
            <ModelSelect value={m.id} onChange={onModel} models={list} />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone="chat">{t(TASK_LABEL[m.task])}</Badge>
            <Badge tone={m.connected ? "ok" : "gray"}>{m.connected ? t("Connected") : t("Not connected yet")}</Badge>
          </div>

          <label className="mt-4 flex flex-col gap-1.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <GitCompare className="size-3.5" />
              {t("Compare with")}
            </span>
            <ModelSelect value={c?.id ?? ""} onChange={onCompare} models={textModels.filter((x) => x.id !== m.id)} allowNone />
          </label>

          <div className="mt-4 flex rounded-lg border border-border p-0.5 text-xs">
            {(["form", "json"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setRequestView(v)}
                className={requestView === v ? "flex-1 rounded-md bg-primary/10 px-2 py-1 font-medium text-primary" : "flex-1 rounded-md px-2 py-1 text-muted-foreground hover:text-foreground"}
              >
                {v === "form" ? t("Form") : "JSON"}
              </button>
            ))}
          </div>

          {requestView === "json" ? (
            <JsonBlock value={{ ...previewBody, messages: previewBody.messages }} caption={`POST ${AI_API_BASE_URL}/chat/completions`} />
          ) : (
            <>
              <label className="mt-4 flex flex-col gap-1.5">
                <span className="text-xs font-medium text-foreground">{t("System instructions")}</span>
                <Textarea value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows={4} className="resize-none" dir="auto" />
              </label>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{t("Temperature")}</span>
                  <span className="tabular-nums text-muted-foreground">{num(temperature.toFixed(1))}</span>
                </div>
                <Slider className="mt-2" value={[temperature]} min={0} max={2} step={0.1} onValueChange={([v]) => setTemperature(v)} />
                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                  <span>{t("Precise")} · {num(0)}</span>
                  <span>{t("Creative")} · {num(2)}</span>
                </div>
              </div>
              <label className="mt-4 flex flex-col gap-1.5">
                <span className="text-xs font-medium text-foreground">{t("Max output tokens")}</span>
                <Input value={maxTokens} onChange={(e) => setMaxTokens(e.target.value)} inputMode="numeric" dir="ltr" />
                <span className="text-[11px] text-muted-foreground">{t("The Playground caps each answer at 2,048 tokens.")}</span>
              </label>
              {m.capabilities.includes("streaming") && (
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">{t("Stream response")}</span>
                  <Switch checked={stream} onCheckedChange={setStream} />
                </div>
              )}
            </>
          )}

          <div className="mt-4 border-t border-border pt-3 text-xs">
            <p className="text-muted-foreground">{t("Input")} / 1M {t("tokens")}</p>
            <p className="font-semibold text-foreground tabular-nums">{m.inputPrice === null ? t("Not priced yet") : `${amount(m.inputPrice)} ${currency}`}</p>
            <p className="mt-2 text-muted-foreground">{t("Output")} / 1M {t("tokens")}</p>
            <p className="font-semibold text-foreground tabular-nums">{m.outputPrice === null ? t("Not priced yet") : `${amount(m.outputPrice)} ${currency}`}</p>
          </div>
        </SectionCard>

        <SectionCard
          title={c ? t("Comparison") : t("Chat")}
          action={
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-border p-0.5 text-xs">
                {(["preview", "json"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAnswerView(v)}
                    className={answerView === v ? "rounded-md bg-primary/10 px-2.5 py-1 font-medium text-primary" : "rounded-md px-2.5 py-1 text-muted-foreground hover:text-foreground"}
                  >
                    {v === "preview" ? t("Preview") : "JSON"}
                  </button>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={clear} disabled={running}>
                <RotateCcw className="size-3.5 me-1.5" />
                {t("Clear")}
              </Button>
            </div>
          }
        >
          {!m.connected && (
            <p className="mb-3 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              {t("The service that runs this model is not connected yet. Choose a connected model to try.")}
            </p>
          )}
          <div className={c ? "grid grid-cols-1 gap-4 xl:grid-cols-2" : ""}>
            {lanes.map((lane, i) => {
              const target = laneModels[i];
              if (!target) return null;
              return (
                <div key={lane.modelId} className={c ? "min-w-0 rounded-lg border border-border p-3" : "min-w-0"}>
                  {c && (
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">{target.name}</span>
                      {i === 1 && (
                        <Button variant="ghost" size="icon" className="size-7" onClick={() => onCompare("")} aria-label={t("Close")}>
                          <X className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  )}
                  {answerView === "json" ? (
                    lane.raw ? <JsonBlock value={lane.raw} /> : <p className="py-10 text-center text-xs text-muted-foreground">{t("Run a prompt to see the response.")}</p>
                  ) : (
                    <div className="flex min-h-[220px] flex-col gap-4">
                      {lane.turns.length === 0 && <p className="py-10 text-center text-xs text-muted-foreground">{t("Run a prompt to see the response.")}</p>}
                      {lane.turns.map((turn, k) =>
                        turn.role === "user" ? (
                          <div key={k} className="rounded-lg border border-border bg-muted/30 p-3">
                            <p className="text-xs text-muted-foreground">{t("You")}</p>
                            <p dir="auto" className="mt-1 whitespace-pre-wrap text-start text-sm text-foreground">{turn.content}</p>
                          </div>
                        ) : (
                          <div key={k} className="flex items-start gap-3">
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                              <Sparkles className="size-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-muted-foreground">{target.name}</p>
                              {turn.reasoning && (
                                <details className="mt-1 rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                                  <summary className="flex cursor-pointer items-center gap-1.5">
                                    <Brain className="size-3.5" />
                                    {t("Reasoning")}
                                  </summary>
                                  <p dir="auto" className="mt-2 whitespace-pre-wrap text-start">{turn.reasoning}</p>
                                </details>
                              )}
                              {turn.error ? (
                                <p className="mt-1 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{turn.error}</p>
                              ) : (
                                <div className="mt-1 text-sm text-foreground">
                                  {turn.content ? <RichText text={turn.content} /> : !turn.meta && <span className="text-muted-foreground">…</span>}
                                  {turn.meta && !turn.content && !turn.reasoning && <span className="text-xs text-muted-foreground">{t("The model returned no text. Raise the output limit and try again.")}</span>}
                                </div>
                              )}
                              {turn.meta && !turn.error && (
                                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                  <Metric label={t("Latency")} value={`${num((turn.meta.latencyMs / 1000).toFixed(2))} s`} />
                                  {turn.meta.ttftMs !== undefined && <Metric label={t("First token")} value={`${num((turn.meta.ttftMs / 1000).toFixed(2))} s`} />}
                                  {turn.meta.input !== undefined && <Metric label={t("Input")} value={`${amount(turn.meta.input)} ${t("tokens")}`} />}
                                  {turn.meta.output !== undefined && <Metric label={t("Output")} value={`${amount(turn.meta.output)} ${t("tokens")}`} />}
                                  {(() => {
                                    const cost = callCost(target, turn.meta.input, turn.meta.output);
                                    return cost === null ? null : <Metric label={t("Cost")} value={`${num(cost.toFixed(3))} ${currency}`} />;
                                  })()}
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-7"
                                    aria-label={t("Copy")}
                                    onClick={() => {
                                      void navigator.clipboard.writeText(turn.content);
                                      toast.success(t("Copied"));
                                    }}
                                  >
                                    <Copy className="size-3.5" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {prompts.map((p) => (
              <Button key={p.label} variant="outline" size="sm" onClick={() => setPrompt(p.text)}>
                {t(p.label)}
              </Button>
            ))}
          </div>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void run();
            }}
            rows={3}
            dir="auto"
            placeholder={t("Type a message…")}
            className="mt-3 resize-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">{t("Ctrl + Enter to run")}</span>
            {running ? (
              <Button variant="outline" onClick={() => abort.current?.abort()}>
                <Square className="size-4 me-2" />
                {t("Stop")}
              </Button>
            ) : (
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => void run()} disabled={!m.connected || !prompt.trim()}>
                <Play className="size-4 me-2" />
                {t("Run prompt")}
              </Button>
            )}
          </div>
        </SectionCard>
      </div>
    );
  }

  /* ------------------------------------------------------------ Embeddings */

  function EmbeddingPlayground({
    model: m,
    models: list,
    onModel,
    workspaceId: ws,
  }: {
    model: InferenceModel;
    models: InferenceModel[];
    onModel: (id: string) => void;
    workspaceId: string;
  }) {
    const t = useT();
    const num = useNum();
    const amount = useAmount();
    const currency = useCurrency();
    const [text, setText] = useState(EMBEDDING_SAMPLE);
    const [requestView, setRequestView] = useState<"form" | "json">("form");
    const [answerView, setAnswerView] = useState<"preview" | "json">("preview");
    const [result, setResult] = useState<{ lines: string[]; response: EmbeddingsResponse; latencyMs: number } | null>(null);
    const [anchor, setAnchor] = useState(0);
    const [running, setRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const lines = useMemo(() => text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 12), [text]);

    const run = async () => {
      if (lines.length < 2 || running || !ws) return;
      setRunning(true);
      setError(null);
      const started = performance.now();
      try {
        const response = await aiInferenceService.embeddings(ws, m.id, lines);
        setResult({ lines, response, latencyMs: performance.now() - started });
        setAnchor(0);
      } catch (e) {
        setError(errorText(e, t));
      } finally {
        setRunning(false);
      }
    };

    const ranked = useMemo(() => {
      if (!result) return [];
      const vectors = [...result.response.data].sort((a, b) => a.index - b.index).map((d) => d.embedding);
      const base = vectors[anchor];
      if (!base) return [];
      return result.lines
        .map((line, i) => ({ line, i, score: cosine(base, vectors[i] ?? []) }))
        .filter((r) => r.i !== anchor)
        .sort((a, b) => b.score - a.score);
    }, [result, anchor]);

    /* The vectors are long; the JSON view shows their first values and says how many follow. */
    const shortened = useMemo(() => {
      if (!result) return null;
      return {
        ...result.response,
        data: result.response.data.map((d) => ({
          ...d,
          embedding: [...d.embedding.slice(0, 6).map((v) => +v.toFixed(5)), `... ${d.embedding.length - 6} more`],
        })),
      };
    }, [result]);

    const cost = result ? callCost(m, result.response.usage?.prompt_tokens) : null;

    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <SectionCard title={t("Configuration")}>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-foreground">{t("Model")}</span>
            <ModelSelect value={m.id} onChange={onModel} models={list} />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone="embedding">{t("Embedding")}</Badge>
            <Badge tone={m.connected ? "ok" : "gray"}>{m.connected ? t("Connected") : t("Not connected yet")}</Badge>
          </div>
          <div className="mt-4 text-sm">
            <div className="flex items-center justify-between border-b border-border/60 py-2.5">
              <span className="text-muted-foreground">{t("Dimensions")}</span>
              <span className="font-medium text-foreground tabular-nums">{amount(m.dimensions ?? 0)}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border/60 py-2.5">
              <span className="text-muted-foreground">{t("Max input")}</span>
              <span className="font-medium text-foreground tabular-nums">{amount(m.contextTokens)} {t("tokens")}</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">{t("Input")} / 1M {t("tokens")}</span>
              <span className="font-medium text-foreground tabular-nums">{m.inputPrice === null ? t("Not priced yet") : `${amount(m.inputPrice)} ${currency}`}</span>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{t("Embedding models turn text into vectors. Texts with close meanings get close vectors, which is what search and retrieval use.")}</p>
        </SectionCard>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <SectionCard
            title={t("Input")}
            action={
              <div className="flex rounded-lg border border-border p-0.5 text-xs">
                {(["form", "json"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setRequestView(v)}
                    className={requestView === v ? "rounded-md bg-primary/10 px-2.5 py-1 font-medium text-primary" : "rounded-md px-2.5 py-1 text-muted-foreground hover:text-foreground"}
                  >
                    {v === "form" ? t("Form") : "JSON"}
                  </button>
                ))}
              </div>
            }
          >
            {requestView === "json" ? (
              <JsonBlock value={{ model: m.id, input: lines }} caption={`POST ${AI_API_BASE_URL}/embeddings`} />
            ) : (
              <>
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("Words or sentences, one per line")}</p>
                <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} dir="auto" className="resize-y font-mono text-sm" />
                <p className="mt-1.5 text-[11px] text-muted-foreground">{t("Up to 12 lines. Each line is compared with the others by meaning.")}</p>
              </>
            )}
            {error && <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
            {!m.connected && (
              <p className="mt-3 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">{t("The service that runs this model is not connected yet.")}</p>
            )}
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setText(EMBEDDING_SAMPLE); setResult(null); }}>
                <RotateCcw className="size-3.5 me-1.5" />
                {t("Reset")}
              </Button>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => void run()} disabled={!m.connected || lines.length < 2 || running}>
                <Play className="size-4 me-2" />
                {running ? t("Comparing…") : t("Compare meanings")}
              </Button>
            </div>
          </SectionCard>

          <SectionCard
            title={t("Result")}
            action={
              <div className="flex rounded-lg border border-border p-0.5 text-xs">
                {(["preview", "json"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAnswerView(v)}
                    className={answerView === v ? "rounded-md bg-primary/10 px-2.5 py-1 font-medium text-primary" : "rounded-md px-2.5 py-1 text-muted-foreground hover:text-foreground"}
                  >
                    {v === "preview" ? t("Preview") : "JSON"}
                  </button>
                ))}
              </div>
            }
          >
            {!result ? (
              <p className="py-10 text-center text-xs text-muted-foreground">{t("Run a comparison to see how close in meaning the lines are.")}</p>
            ) : answerView === "json" ? (
              <JsonBlock value={shortened} />
            ) : (
              <>
                <p className="text-xs text-muted-foreground">{t("Closest in meaning to")}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {result.lines.map((line, i) => (
                    <button
                      key={i}
                      type="button"
                      dir="auto"
                      onClick={() => setAnchor(i)}
                      className={anchor === i ? "rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary" : "rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"}
                    >
                      {line.length > 24 ? `${line.slice(0, 24)}…` : line}
                    </button>
                  ))}
                </div>
                <ol className="mt-4 flex flex-col gap-3">
                  {ranked.map((r, k) => (
                    <li key={r.i}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="text-xs text-muted-foreground tabular-nums">{num(k + 1)}</span>
                          <span dir="auto" className="truncate text-foreground">{r.line}</span>
                        </span>
                        <span className="text-xs font-medium text-foreground tabular-nums">{num(r.score.toFixed(2))}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className={k === 0 ? "h-full rounded-full bg-violet-500" : "h-full rounded-full bg-violet-400/60"} style={{ width: `${Math.max(2, Math.min(100, r.score * 100))}%` }} />
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs text-muted-foreground">{t("A higher score means the two texts are closer in meaning.")}</p>
                <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
                  <Metric label={t("Latency")} value={`${num((result.latencyMs / 1000).toFixed(2))} s`} />
                  {result.response.usage?.prompt_tokens !== undefined && <Metric label={t("Input")} value={`${amount(result.response.usage.prompt_tokens)} ${t("tokens")}`} />}
                  <Metric label={t("Dimensions")} value={amount(result.response.data[0]?.embedding.length ?? 0)} />
                  {cost !== null && <Metric label={t("Cost")} value={`${num(cost.toFixed(4))} ${currency}`} />}
                </div>
              </>
            )}
          </SectionCard>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------ Pieces */

  function errorText(error: unknown, t: (text: string) => string): string {
    if (error instanceof AiInferenceError) {
      if (error.code === "MODEL_NOT_CONNECTED") return t("The service that runs this model is not connected yet.");
      if (error.code === "DAILY_LIMIT_REACHED") return t("This workspace has reached today's limit of model calls.");
      if (error.code === "DAILY_TOKEN_LIMIT_REACHED") return t("This workspace has used today's token quota. It resets at midnight.");
      if (error.code === "WORKSPACE_NOT_APPROVED") return t("AI Inference is in a closed alpha and this workspace is not part of it yet.");
      if (error.status === 403) return t("Running a model needs Operate access to AI Inference. Ask a workspace owner or admin.");
      if (error.code === "PROVIDER_BUSY") return t("The model is busy. Try again shortly.");
      if (error.code === "PROVIDER_UNAVAILABLE" || error.code === "PROVIDER_TIMEOUT") return t("The model could not answer. Try again shortly.");
      return error.message;
    }
    return t("The model could not answer. Try again shortly.");
  }

  function Metric({ label, value }: { label: string; value: string }) {
    return (
      <span>
        {label} <span className="font-medium text-foreground">{value}</span>
      </span>
    );
  }

  function JsonBlock({ value, caption }: { value: unknown; caption?: string }) {
    const t = useT();
    const text = JSON.stringify(value, null, 2);
    return (
      <div className="mt-3">
        {caption && <p className="mb-1.5 font-mono text-[11px] text-muted-foreground" dir="ltr">{caption}</p>}
        <div className="relative">
          <pre className="max-h-[420px] overflow-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-slate-100" dir="ltr">{text}</pre>
          <Button
            variant="ghost"
            size="icon"
            className="absolute end-2 top-2 size-7 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label={t("Copy")}
            onClick={() => {
              void navigator.clipboard.writeText(text);
              toast.success(t("Copied"));
            }}
          >
            <Copy className="size-3.5" />
          </Button>
        </div>
      </div>
    );
  }

/* Text with fenced code blocks: code reads left to right in a dark block,
   everything else follows its own language's direction. */
function RichText({ text }: { text: string }): ReactNode {
  const parts: ReactNode[] = [];
  const fence = /```([\w+-]*)\n?([\s\S]*?)(?:```|$)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = fence.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(<p key={key++} dir="auto" className="whitespace-pre-wrap text-start">{text.slice(last, match.index).trim()}</p>);
    }
    parts.push(
      <div key={key++} className="my-2 overflow-hidden rounded-lg">
        {match[1] && <div className="bg-slate-800 px-3 py-1 font-mono text-[11px] text-slate-300" dir="ltr">{match[1]}</div>}
        <pre className="overflow-x-auto bg-slate-900 p-3 text-xs leading-relaxed text-slate-100" dir="ltr"><code>{match[2].replace(/\n$/, "")}</code></pre>
      </div>,
    );
    last = fence.lastIndex;
    if (match[0].length === 0) break;
  }
  if (last < text.length) {
    parts.push(<p key={key++} dir="auto" className="whitespace-pre-wrap text-start">{text.slice(last).trim()}</p>);
  }
  return <>{parts}</>;
}
