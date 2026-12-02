import { apiClient } from '../napiHttpHandler.js';
import type { TopUpAmounts } from './topUps.js';

/* Buying a product plan from the workspace's wallet. The contract is written
   down in packages/paapeli-api/docs/plan-purchase.md. All amounts are in Rials. */

export type PlanPeriod = 'monthly' | 'yearly';

export interface PlanChoice {
    product: string;
    plan: string;
    period: PlanPeriod;
}

export interface PlanQuote extends PlanChoice {
    /** "now" for a purchase or an upgrade, "next_period" for a downgrade. */
    effective: 'now' | 'next_period';
    priceRials: number;
    discountRials: number;
    /** The unused days of the current plan, given back on an upgrade. */
    prorationRials: number;
    /** price - discount - proration: what the wallet is charged. */
    dueRials: number;
    walletBalanceRials: number;
    /** What must be paid online first; null when the wallet covers it all. */
    payment: TopUpAmounts | null;
    renewsAt: string;
}

export interface PlanOrder extends PlanChoice {
    orderId: string;
    status: 'awaiting_payment' | 'processing' | 'active' | 'scheduled' | 'failed' | 'expired';
    dueRials: number;
    payment: TopUpAmounts | null;
    renewsAt: string | null;
    invoiceId: string | null;
}

export interface Checkout {
    action: string;
    tokenIdentity: string;
}

export interface PlanUsage {
    key: string;
    used: number;
    /** null is unlimited. */
    limit: number | null;
}

export interface PlanSubscription extends PlanChoice {
    status: 'active' | 'read_only' | 'suspended';
    priceRials: number;
    /** null for the free plan, which has no end. */
    renewsAt: string | null;
    autoRenew: boolean;
    /** The plan a downgrade moves to at renewsAt. */
    scheduledPlan: string | null;
    usage: PlanUsage[];
}

const base = (workspace: string) => `/api/billing/v1/workspaces/${encodeURIComponent(workspace)}`;

export const plansService = {
    async quote(workspace: string, choice: PlanChoice, signal?: AbortSignal) {
        return (await apiClient.get<PlanQuote>(`${base(workspace)}/plan-quote`, { params: choice, signal })).data;
    },
    async order(workspace: string, body: PlanChoice & { autoRenew: boolean; expectedDueRials: number }, key: string) {
        return (await apiClient.post<PlanOrder & { checkout?: Checkout }>(
            `${base(workspace)}/plan-orders`, body, { headers: { 'Idempotency-Key': key } },
        )).data;
    },
    async orderStatus(workspace: string, orderId: string, signal?: AbortSignal) {
        return (await apiClient.get<PlanOrder>(`${base(workspace)}/plan-orders/${encodeURIComponent(orderId)}`, { signal })).data;
    },
    async subscriptions(workspace: string, signal?: AbortSignal) {
        return (await apiClient.get<PlanSubscription[]>(`${base(workspace)}/subscriptions`, { signal })).data;
    },
    async setAutoRenew(workspace: string, product: string, autoRenew: boolean) {
        return (await apiClient.patch<PlanSubscription>(
            `${base(workspace)}/subscriptions/${encodeURIComponent(product)}`, { autoRenew },
        )).data;
    },
    /** Keep the current plan: drops a downgrade that has not happened yet. */
    async cancelScheduled(workspace: string, product: string) {
        await apiClient.delete(`${base(workspace)}/subscriptions/${encodeURIComponent(product)}/scheduled-plan`);
    },
};
