import { useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CalendarClock, CheckCircle2, CreditCard, Loader2, Wallet } from "lucide-react";
import { plansService, type PlanPeriod } from "@paapeli/api";
import { solutionPath } from "@paapeli/brand/config";
import { cn } from "@/shared/lib/utils";
import { formatDate } from "@/shared/lib/formatDate";
import { useWorkspaceSelection } from "../contexts/WorkspaceContext";
import { Button, Card, PageHeader, SkeletonList, Toggle } from "../ui";
import {
  goToGateway, isPaidPlan, isPending, PAID_PLANS, planProblem, PRICING_URL, PRODUCT, SALES_URL, usePlanText, type PaidPlan,
} from "../lib/plans";

const PERIOD: PlanPeriod = "monthly"; // the only one sold today

const linkButton = (primary: boolean) => cn(
  "inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold transition-colors",
  primary ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-border bg-card text-foreground hover:bg-muted",
);

const Line = ({ label, value, strong }: { label: string; value: ReactNode; strong?: boolean }) => (
  <div className={cn("flex items-baseline justify-between gap-4 py-2.5 text-sm", strong && "font-bold")}>
    <dt className={strong ? "text-foreground" : "text-muted-foreground"}>{label}</dt>
    <dd className="text-end text-foreground"><bdi>{value}</bdi></dd>
  </div>
);

/** /checkout?plan=basic : where the pricing page's button lands. Shows what the
 *  plan costs this workspace, and activates it, paying online only what the
 *  wallet is short of. */
export function PlanCheckout() {
  const { tr, planName, money } = usePlanText();
  const { workspaces, selected, selectedId, setSelectedId, isLoading, isError, retryWorkspaces } = useWorkspaceSelection();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const asked = params.get("plan");
  const plan: PaidPlan = isPaidPlan(asked) ? asked : "basic";
  const choice = { product: PRODUCT, plan, period: PERIOD };

  const [autoRenew, setAutoRenew] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const sending = useRef(false);
  /* One key for one intention: a retry after a lost answer must return the
     same order instead of paying twice. A different choice is a new order. */
  const attempt = useRef<{ of: string; key: string } | null>(null);

  const quote = useQuery({
    queryKey: ["plan-quote", selectedId, plan, PERIOD],
    queryFn: ({ signal }) => plansService.quote(selectedId!, choice, signal),
    enabled: !!selectedId,
    retry: false,
    gcTime: 0,
  });
  const q = quote.data;

  const submit = async () => {
    if (!selectedId || !q || sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    const of = [selectedId, plan, PERIOD, autoRenew, q.dueRials].join("|");
    if (attempt.current?.of !== of) attempt.current = { of, key: crypto.randomUUID() };
    try {
      const order = await plansService.order(selectedId, { ...choice, autoRenew, expectedDueRials: q.dueRials }, attempt.current.key);
      attempt.current = null;
      void client.invalidateQueries({ queryKey: ["plan-subscriptions", selectedId] });
      // The result page is in place before the gateway, so Back from there lands on it.
      navigate(`/CloudManagement/orders/${selectedId}/${order.orderId}`, { replace: true });
      if (order.checkout) goToGateway(order.checkout);
    } catch (e) {
      setError(e);
      if (planProblem(e).key === "quoteChanged") {
        attempt.current = null;
        void quote.refetch();
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const problem = quote.isError ? planProblem(quote.error) : null;

  return (
    <div data-uniform-type className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
      <PageHeader title={tr("checkoutTitle")} description={tr("checkoutDesc")} />

      {isLoading ? (
        <SkeletonList rows={4} />
      ) : isError ? (
        <Card className="flex flex-col items-start gap-3">
          <p role="alert" className="text-sm">{tr("failed")}</p>
          <Button onClick={retryWorkspaces}>{tr("retry")}</Button>
        </Card>
      ) : !selected ? (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-sm">{tr("chooseWorkspace")}</p>
          <Link to="/CloudManagement/workspaces" className={linkButton(true)}>{tr("workspace")}</Link>
        </Card>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card className="flex flex-col gap-5">
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold">{tr("choosePlan")}</h2>
                <a href={PRICING_URL} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-primary hover:underline">
                  {tr("comparePlans")}
                </a>
              </div>
              <div role="radiogroup" aria-label={tr("choosePlan")} className="grid gap-3 sm:grid-cols-2">
                {PAID_PLANS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={plan === key}
                    disabled={busy}
                    onClick={() => { setError(null); setParams({ plan: key }, { replace: true }); }}
                    className={cn(
                      "rounded-xl border p-4 text-start transition-colors",
                      plan === key ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/40",
                    )}
                  >
                    <span className="block text-sm font-bold text-foreground">{tr("planOf", { plan: planName(key) })}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{tr(key === "basic" ? "about_basic" : "about_pro")}</span>
                  </button>
                ))}
              </div>
            </section>

            <label className="flex flex-col gap-2 text-sm font-bold">
              {tr("workspace")}
              <select
                value={selectedId ?? ""}
                disabled={busy}
                onChange={(e) => { setError(null); setSelectedId(e.target.value); }}
                className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm font-normal text-foreground"
              >
                {workspaces.map((w) => <option key={w.workspaceId} value={w.workspaceId}>{w.workspaceName}</option>)}
              </select>
            </label>

            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="font-bold">{tr("period")}</span>
              <span>{tr("monthly")}</span>
            </div>

            <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-bold">{tr("autoRenew")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{tr("autoRenewDesc")}</p>
              </div>
              <Toggle checked={autoRenew} onChange={setAutoRenew} disabled={busy} />
            </div>
          </Card>

          <Card className="flex flex-col gap-4">
            <h2 className="text-sm font-bold">{tr("summary")}</h2>
            {problem ? (
              <div role="alert" className="flex flex-col items-start gap-3 text-sm">
                <p>{tr(problem.key)}</p>
                {problem.retry && <Button variant="ghost" onClick={() => void quote.refetch()}>{tr("retry")}</Button>}
                {problem.sales && <a href={SALES_URL} target="_blank" rel="noopener noreferrer" className={linkButton(true)}>{tr("contactSales")}</a>}
              </div>
            ) : !q ? (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> {tr("calculating")}
              </p>
            ) : (
              <>
                <dl className="divide-y divide-border">
                  <Line label={tr("price")} value={money(q.priceRials)} />
                  {q.discountRials > 0 && <Line label={tr("discount")} value={`-${money(q.discountRials)}`} />}
                  {q.prorationRials > 0 && <Line label={tr("proration")} value={`-${money(q.prorationRials)}`} />}
                  <Line label={tr("due")} value={money(q.dueRials)} strong />
                  {q.effective === "now" && <Line label={tr("wallet")} value={money(q.walletBalanceRials)} />}
                  {q.payment && (
                    <>
                      <Line label={tr("shortage")} value={money(q.payment.creditRials)} />
                      <Line label={tr("tax")} value={money(q.payment.taxRials)} />
                      <Line label={tr("payable")} value={money(q.payment.payableRials)} strong />
                    </>
                  )}
                  <Line label={tr("renewsAt")} value={formatDate(q.renewsAt)} />
                </dl>

                <p className="flex items-start gap-2 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                  {q.effective === "next_period" ? <CalendarClock className="size-4 shrink-0" /> : q.payment ? <CreditCard className="size-4 shrink-0" /> : <Wallet className="size-4 shrink-0" />}
                  {q.effective === "next_period"
                    ? tr("nextPeriod", { date: formatDate(q.renewsAt) })
                    : tr(q.payment ? "gatewayNote" : "fromWallet")}
                </p>

                {error !== null && <p role="alert" className="text-sm text-destructive">{tr(planProblem(error).key)}</p>}

                <Button onClick={() => void submit()} disabled={busy || quote.isFetching} className="w-full">
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  {q.effective === "next_period"
                    ? tr("schedule")
                    : q.payment ? tr("payAndActivate", { amount: money(q.payment.payableRials) }) : tr("activate")}
                </Button>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

const POLL_MS = 3000;
const POLL_FOR_MS = 2 * 60_000;

/** /orders/:workspaceId/:orderId : where the payment gateway sends the customer back. */
export function PlanOrderStatus() {
  const { workspaceId = "", orderId = "" } = useParams();
  const { tr, planName, money } = usePlanText();
  const [since] = useState(() => Date.now());
  const order = useQuery({
    queryKey: ["plan-order", workspaceId, orderId],
    queryFn: ({ signal }) => plansService.orderStatus(workspaceId, orderId, signal),
    retry: false,
    gcTime: 0,
    refetchInterval: (query) =>
      query.state.data && isPending(query.state.data.status) && Date.now() - since < POLL_FOR_MS ? POLL_MS : false,
  });
  const o = order.data;
  const good = o?.status === "active" || o?.status === "scheduled";
  const bad = o?.status === "failed" || o?.status === "expired";
  const problem = order.isError ? planProblem(order.error) : null;

  return (
    <div data-uniform-type className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
      <PageHeader title={tr("resultTitle")} />
      <Card className="flex w-full max-w-xl flex-col gap-4">
        {problem ? (
          <div role="alert" className="flex flex-col items-start gap-3 text-sm">
            <p>{tr(problem.key)}</p>
            <Button variant="ghost" disabled={order.isFetching} onClick={() => void order.refetch()}>{tr("checkAgain")}</Button>
          </div>
        ) : !o ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {tr("loading")}</p>
        ) : (
          <>
            <div role="status" className="flex items-center gap-3">
              <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", good ? "bg-emerald-500/10 text-emerald-600" : bad ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")}>
                {good ? <CheckCircle2 className="size-5" /> : bad ? <AlertTriangle className="size-5" /> : <Loader2 className="size-5 animate-spin" />}
              </span>
              <div>
                <h2 className="text-base font-bold">{tr(`st_${o.status}`)}</h2>
                <p className="text-sm text-muted-foreground">{tr("planOf", { plan: planName(o.plan) })} · {tr(o.period === "yearly" ? "yearly" : "monthly")}</p>
              </div>
            </div>
            <dl className="divide-y divide-border">
              <Line label={tr("due")} value={money(o.dueRials)} />
              {o.payment && <Line label={tr("payable")} value={money(o.payment.payableRials)} />}
              {o.renewsAt && <Line label={tr("renewsAt")} value={formatDate(o.renewsAt)} />}
            </dl>
            {bad && <p className="text-sm text-muted-foreground">{tr("unchanged")}</p>}
            <div className="flex flex-wrap gap-2">
              {o.status === "active" && <Link to={`${solutionPath("SmartFactory")}/devices/new`} className={linkButton(true)}>{tr("addDevice")}</Link>}
              {bad && isPaidPlan(o.plan) && <Link to={`/CloudManagement/checkout?plan=${o.plan}`} className={linkButton(true)}>{tr("retry")}</Link>}
              {isPending(o.status) && <Button variant="ghost" disabled={order.isFetching} onClick={() => void order.refetch()}>{tr("checkAgain")}</Button>}
              {o.invoiceId && <Link to={`/CloudManagement/billing/${encodeURIComponent(o.invoiceId)}`} className={linkButton(false)}>{tr("viewInvoice")}</Link>}
              <Link to="/CloudManagement/subscriptions" className={linkButton(false)}>{tr("viewSubscription")}</Link>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
