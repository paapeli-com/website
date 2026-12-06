import { apiClient } from '../napiHttpHandler.js';

export interface TopUpAmounts {
    creditRials: number;
    taxRials: number;
    payableRials: number;
}

interface CreditOptions {
    paymentEnabled?: boolean;
    minimumCreditToman: number;
    maximumCreditToman: number;
    presetsToman: number[];
}

export interface TopUpPayment {
    paymentId: string;
    amounts: TopUpAmounts;
    status: 'pending' | 'credited' | 'failed' | 'reversed';
}

const base = (workspace: string) => `/api/billing/v1/workspaces/${encodeURIComponent(workspace)}`;

export const topUps = {
    async options(workspace: string, signal: AbortSignal) {
        return (await apiClient.get<CreditOptions>(`${base(workspace)}/top-up-quote`, { signal })).data;
    },
    async quote(workspace: string, creditToman: number) {
        return (await apiClient.get<{ amounts: TopUpAmounts }>(`${base(workspace)}/top-up-quote`, { params: { creditToman } })).data.amounts;
    },
    async start(workspace: string, creditToman: number, key: string) {
        return (await apiClient.post<TopUpPayment & { checkout?: { action: string; tokenIdentity: string } }>(
            `${base(workspace)}/top-ups`, { creditToman }, { headers: { 'Idempotency-Key': key } },
        )).data;
    },
    async status(workspace: string, paymentId: string, signal: AbortSignal) {
        return (await apiClient.get<TopUpPayment>(`${base(workspace)}/top-ups/${encodeURIComponent(paymentId)}`, { signal })).data;
    },
};
