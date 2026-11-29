import { useQuery } from '@tanstack/react-query';
import { aiInferenceService } from './aiInference';

export function useAiModelsQuery() {
    return useQuery({
        queryKey: ['aiInference', 'models'],
        queryFn: () => aiInferenceService.listModels(),
        staleTime: 60_000,
    });
}

export function useAiModelStatsQuery(modelId: string, enabled = true) {
    return useQuery({
        queryKey: ['aiInference', 'stats', modelId],
        queryFn: () => aiInferenceService.stats(modelId),
        enabled: enabled && !!modelId,
        staleTime: 60_000,
    });
}
