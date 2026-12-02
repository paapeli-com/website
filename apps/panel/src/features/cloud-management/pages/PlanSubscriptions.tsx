import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Package } from "lucide-react";
import { plansService, type PlanSubscription } from "@paapeli/api";
import { formatDate } from "@/shared/lib/formatDate";
import { toast } from "@/shared/lib/toast";
import { useWorkspaceSelection } from "../contexts/WorkspaceContext";
import { Badge, Button, Card, ProgressBar, SkeletonList, Toggle } from "../ui";
import { planProblem, PRICING_URL, usePlanText } from "../lib/plans";

const buyLink = "inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90";

/** The workspace's plans: what is active, how much of it is used, its renewal. */
export function PlanSubscriptions() {
  const { tr } = usePlanText();
  const { selectedId } = useWorkspaceSelection();
  const subs = useQuery({
    queryKey: ["plan-subscriptions", selectedId],
    queryFn: ({ signal }) => plansService.subscriptions(selectedId!, signal),
    enabled: !!selectedId,
    retry: false,
  });
  if (!selectedId) return null;

  const problem = subs.isError ? planProblem(subs.error) : null;
  const list = subs.data ?? [];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-foreground">{tr("plans")}</h2>
        <a href={PRICING_URL} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">
          {tr("comparePlans")}
        </a>
      </div>

      {subs.isPending ? (
        <SkeletonList rows={2} />
      ) : problem || list.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-10 text-center">
          <Package className="size-8 text-muted-foreground/50" />
          <p role={problem ? "alert" : undefined} className="text-sm text-muted-foreground">
            {problem ? tr(problem.key === "unavailable" ? "plansUnavailable" : problem.key) : tr("noPlan")}
          </p>
          {problem?.retry
            ? <Button variant="ghost" disabled={subs.isFetching} onClick={() => void subs.refetch()}>{tr("retry")}</Button>
            : problem?.key !== "noAccess" && <Link to="/CloudManagement/checkout" className={buyLink}>{tr("choose")}</Link>}
        </Card>
      ) : (
        list.map((s) => <PlanCard key={s.product} workspaceId={selectedId} sub={s} />)
      )}
    </section>
  );
}

function PlanCard({ workspaceId, sub }: { workspaceId: string; sub: PlanSubscription }) {
  const { tr, planName, usageName, count, money } = usePlanText();
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["plan-subscriptions", workspaceId] });
  const done = { onSuccess: () => { toast.success(tr("saved")); void refresh(); }, onError: (e: unknown) => { toast.error(tr(planProblem(e).key)); } };
  const renew = useMutation({ mutationFn: (on: boolean) => plansService.setAutoRenew(workspaceId, sub.product, on), ...done });
  const keep = useMutation({ mutationFn: () => plansService.cancelScheduled(workspaceId, sub.product), ...done });

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-foreground">{tr("planOf", { plan: planName(sub.plan) })}</h3>
            <Badge tone={sub.status === "active" ? "ok" : sub.status === "read_only" ? "warn" : "bad"}>{tr(`sub_${sub.status}`)}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            <bdi>{money(sub.priceRials)}</bdi> · {tr(sub.period === "yearly" ? "yearly" : "monthly")} · {tr("renewsAt")}: {sub.renewsAt ? formatDate(sub.renewsAt) : tr("noEnd")}
          </p>
        </div>
        <Link to={`/CloudManagement/checkout?plan=${sub.plan === "basic" ? "pro" : "basic"}`} className={buyLink}>{tr("change")}</Link>
      </div>

      {sub.scheduledPlan && sub.renewsAt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 p-3 text-sm">
          <span className="flex items-center gap-2"><CalendarClock className="size-4 shrink-0" />{tr("scheduled", { plan: planName(sub.scheduledPlan), date: formatDate(sub.renewsAt) })}</span>
          <Button variant="ghost" disabled={keep.isPending} onClick={() => keep.mutate()}>{tr("keepPlan")}</Button>
        </div>
      )}

      {sub.usage.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {sub.usage.map((u) => {
            const pct = u.limit ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 0;
            return (
              <div key={u.key} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">{usageName(u.key)}</span>
                  <bdi className="font-medium text-foreground">{count(u.used)} / {u.limit === null ? tr("unlimited") : count(u.limit)}</bdi>
                </div>
                <ProgressBar pct={pct} tone={pct >= 90 ? "bad" : undefined} />
              </div>
            );
          })}
        </div>
      )}

      {sub.renewsAt && (
        <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
          <div>
            <p className="text-sm font-bold">{tr("autoRenew")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{tr("autoRenewDesc")}</p>
          </div>
          <Toggle checked={sub.autoRenew} disabled={renew.isPending} onChange={(on) => renew.mutate(on)} />
        </div>
      )}
    </Card>
  );
}
