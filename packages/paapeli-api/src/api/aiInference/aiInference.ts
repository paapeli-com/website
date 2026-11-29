import { getToken } from '@paapeli/brand/session';
import napiHttpHandler, { apiClient } from '../napiHttpHandler';

/* AI Inference: the model catalogue, its measured performance, and the
   Playground's calls (GET /ai-inference/models...,
   POST /ai-inference/{workspaceId}/aiInference/chat/completions | embeddings).

   A model's id is what a call puts in "model". The gateway picks the provider
   that serves it; which one is never part of these answers. Applications call
   the same models at /ai/v1 with an API key. */

export const AI_INFERENCE_PRODUCT = 'aiInference';

export type AiModelTask = 'chat' | 'code' | 'embedding';

export interface AiModel {
    id: string;
    name: string;
    publisher: string;
    task: AiModelTask;
    capabilities: string[];
    contextTokens: number;
    maxOutputTokens: number | null;
    /** Per 1M tokens in the billing currency; null while not priced. */
    inputPrice: number | null;
    outputPrice: number | null;
    dimensions: number | null;
    description: string;
    sourceUrl: string | null;
    /** ISO date. */
    releasedOn: string | null;
    knowledgeCutoff: string | null;
    /** False while no provider that serves it is connected; calls answer 503. */
    connected: boolean;
}

/** Measured from calls through the gateway; each figure null until measured. */
export interface AiModelStats {
    days: number;
    calls: number;
    successRate: number | null;
    latencyP50Ms: number | null;
    latencyP90Ms: number | null;
    ttftP50Ms: number | null;
    throughputP50: number | null;
}

export interface ChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface ChatRequest {
    model: string;
    messages: ChatMessage[];
    temperature?: number;
    max_tokens?: number;
    stream?: boolean;
}

export interface Usage {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
}

export interface ChatCompletion {
    id?: string;
    model: string;
    choices: { index?: number; message: { role: string; content: string | null; reasoning_content?: string | null }; finish_reason?: string | null }[];
    usage?: Usage;
}

export interface EmbeddingsResponse {
    model: string;
    data: { index: number; embedding: number[] }[];
    usage?: Usage;
}

/** A failed call, with the gateway's code (MODEL_NOT_CONNECTED, DAILY_LIMIT_REACHED, ...). */
export class AiInferenceError extends Error {
    constructor(message: string, readonly status: number, readonly code: string | null) {
        super(message);
        this.name = 'AiInferenceError';
    }
}

const catalog = '/api/v1/aiot/ai-inference/models';
const calls = (workspaceId: string) => `/api/v1/aiot/ai-inference/${workspaceId}/${AI_INFERENCE_PRODUCT}`;

function toError(error: unknown): AiInferenceError {
    const response = (error as { response?: { status?: number; data?: { detail?: string; code?: string } } })?.response;
    if (response) {
        return new AiInferenceError(
            response.data?.detail ?? 'The model could not answer.',
            response.status ?? 0,
            response.data?.code ?? null,
        );
    }
    return new AiInferenceError(error instanceof Error ? error.message : 'The model could not answer.', 0, null);
}

export interface StreamHandlers {
    /** Each parsed event, in order. */
    onEvent: (event: Record<string, unknown>) => void;
    signal?: AbortSignal;
}

export const aiInferenceService = {
    async listModels(): Promise<AiModel[]> {
        const { data } = await napiHttpHandler.get<AiModel[]>(catalog);
        return data;
    },
    async getModel(id: string): Promise<AiModel> {
        const { data } = await napiHttpHandler.get<AiModel>(`${catalog}/${encodeURIComponent(id)}`);
        return data;
    },
    async stats(id: string): Promise<AiModelStats> {
        const { data } = await napiHttpHandler.get<AiModelStats>(`${catalog}/${encodeURIComponent(id)}/stats`);
        return data;
    },
    async chat(workspaceId: string, body: ChatRequest): Promise<ChatCompletion> {
        try {
            const { data } = await napiHttpHandler.post<ChatCompletion>(`${calls(workspaceId)}/chat/completions`, {
                ...body,
                stream: false,
            }, { quiet: true });
            return data;
        } catch (error) {
            throw toError(error);
        }
    },
    async embeddings(workspaceId: string, model: string, input: string[]): Promise<EmbeddingsResponse> {
        try {
            const { data } = await napiHttpHandler.post<EmbeddingsResponse>(`${calls(workspaceId)}/embeddings`, {
                model,
                input,
            }, { quiet: true });
            return data;
        } catch (error) {
            throw toError(error);
        }
    },

    /**
     * A streamed chat completion. Server-sent events are read with fetch, which
     * axios cannot stream in a browser; the token is the same one axios sends.
     * A 401 asks axios for one cheap call first, which refreshes the session,
     * and then tries once more.
     */
    async streamChat(workspaceId: string, body: ChatRequest, handlers: StreamHandlers): Promise<void> {
        const url = `${apiClient.defaults.baseURL ?? ''}${calls(workspaceId)}/chat/completions`;
        const send = () =>
            fetch(url, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'text/event-stream',
                    ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
                },
                body: JSON.stringify({ ...body, stream: true }),
                signal: handlers.signal,
            });

        let response = await send();
        if (response.status === 401) {
            await aiInferenceService.listModels().catch(() => undefined);
            response = await send();
        }
        if (!response.ok || !response.body) {
            let detail = 'The model could not answer.';
            let code: string | null = null;
            try {
                const problem = await response.json();
                detail = problem.detail ?? detail;
                code = problem.code ?? null;
            } catch {
                // Not JSON.
            }
            throw new AiInferenceError(detail, response.status, code);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let boundary = buffer.indexOf('\n\n');
            while (boundary >= 0) {
                const block = buffer.slice(0, boundary);
                buffer = buffer.slice(boundary + 2);
                const data = block
                    .split('\n')
                    .filter((line) => line.startsWith('data:'))
                    .map((line) => line.slice(5).trimStart())
                    .join('\n');
                if (data && data !== '[DONE]') {
                    try {
                        const event = JSON.parse(data) as Record<string, unknown>;
                        const error = event.error as { message?: string; code?: number; type?: string } | undefined;
                        if (error) {
                            throw new AiInferenceError(error.message ?? 'The model stopped answering.', error.code ?? 502, error.type ?? null);
                        }
                        handlers.onEvent(event);
                    } catch (error) {
                        if (error instanceof AiInferenceError) throw error;
                    }
                }
                boundary = buffer.indexOf('\n\n');
            }
        }
    },
};
