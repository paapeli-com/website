import { apiClient } from '../napiHttpHandler.js';

export type TransactionStatus = 'pending' | 'credited' | 'failed';
export interface WalletTransaction {
    id: string;
    createdAt: string;
    status: TransactionStatus;
    creditRials: string;
    balanceAfterRials: string | null;
    callerId: string | null;
    displayName: string | null;
    role: string | null;
    trackingCode: string | null;
}

interface WalletHistory {
    items: WalletTransaction[];
    balanceRials: string | null;
    totalTopUpRials: string;
    totalDeductionRials: string;
    count: number;
    matched: number;
}

export async function readWalletHistory(workspaceId: string, params: {
    limit: number; offset: number; search: string; status: string; sort: string; export?: 'all';
}, signal: AbortSignal) {
    const url = `/api/billing/v1/workspaces/${encodeURIComponent(workspaceId)}/transactions`;
    return (await apiClient.get<WalletHistory>(url, { params, signal })).data;
}
