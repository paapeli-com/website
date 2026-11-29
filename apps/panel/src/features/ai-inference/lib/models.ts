import { Code2, MessageSquare, Network, type LucideIcon } from "lucide-react";
import { useAiModelsQuery, type AiModel, type AiModelTask } from "@paapeli/api";

/* The live catalogue, from the gateway. Pages read models through here so the
   ordering and the lookups are the same everywhere. */

export function useCatalog() {
  const query = useAiModelsQuery();
  const models = query.data ?? [];
  return {
    models,
    connected: models.filter((m) => m.connected),
    find: (id: string | null | undefined) => (id ? models.find((m) => m.id === id) : undefined),
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    isFetching: query.isFetching,
  };
}

export const TASK_ICON: Record<AiModelTask, LucideIcon> = {
  chat: MessageSquare,
  code: Code2,
  embedding: Network,
};

export const TASK_LABEL: Record<AiModelTask, string> = {
  chat: "Chat",
  code: "Code",
  embedding: "Embedding",
};

/** 32768 -> "33K", 1047576 -> "1M". */
export function compactTokens(n: number): string {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 2)}M`;
  return `${Math.round(n / 1000)}K`;
}

/** What one call cost, from the prices per 1M tokens; null when not priced. */
export function callCost(model: AiModel, inputTokens?: number, outputTokens?: number): number | null {
  if (model.inputPrice === null) return null;
  const input = ((inputTokens ?? 0) / 1_000_000) * model.inputPrice;
  const output = model.outputPrice === null ? 0 : ((outputTokens ?? 0) / 1_000_000) * model.outputPrice;
  return input + output;
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}
