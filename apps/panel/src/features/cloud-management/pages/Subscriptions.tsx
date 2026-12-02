import { Check, Cpu, Loader2, Plus } from "lucide-react";
import { LISTED_PRODUCTS } from "@/shared/config";
import { toast } from "@/shared/lib/toast";

import {
  useListWorkspaceProductsQuery,
  useSubscribeWorkspaceProductMutation,
} from "@paapeli/api";
import { useWorkspaceSelection } from "@/features/cloud-management/contexts/WorkspaceContext";
import { Badge, Button, Card, EmptyState, PageHeader, SkeletonList } from "@/features/cloud-management/ui";
import { PlanSubscriptions } from "./PlanSubscriptions";
import { useShellT } from "@/shared/i18n/shell";
import { apiErrorMessage } from "@/shared/lib/apiError";
import { productName } from "@/shared/lib/productNames";

/* The plans come from the billing API (see PlanSubscriptions), the products a
   workspace can open from GET and POST /workspaces/{id}/products. */

/** The products this panel knows how to open. Deliberately the brand config
    rather than GET /api/v1/aiot/products — the panel only routes to the
    solutions it actually ships, and this keeps the page to one request. */
const SUBSCRIBABLE = LISTED_PRODUCTS.flatMap((p) => p.solutions ?? []);

function ProductSubscriptions() {
  const t = useShellT();
  const { selectedId, selected, isLoading: workspacesLoading } = useWorkspaceSelection();
  const { data: subscribed, isLoading } = useListWorkspaceProductsQuery(
    selectedId ?? "",
    !!selectedId,
  );
  const subscribe = useSubscribeWorkspaceProductMutation();

  const subscribedKeys = new Set((subscribed ?? []).map((p) => p.productKey));
  const available = SUBSCRIBABLE.filter((p) => !subscribedKeys.has(p.productKey));
  const nameFor = (key: string) =>
    SUBSCRIBABLE.find((p) => p.productKey === key)?.name ?? productName(key);

  /* Persian and Arabic put the product name in the middle of the
     sentence, not on the end of it, so the sentence carries a slot
     rather than being glued together from two translated halves. */
  const say = (phrase: string, productKey: string) =>
    t(phrase).replace("{product}", t(nameFor(productKey)));

  const handleSubscribe = (productKey: string) => {
    if (!selectedId || subscribe.isPending) return;
    subscribe.mutate(
      { workspaceId: selectedId, productKey },
      {
        onSuccess: () => toast.success(say("Subscribed to {product}", productKey)),
        onError: (error) =>
          toast.error(apiErrorMessage(error, say("Could not subscribe to {product}", productKey))),
      },
    );
  };

  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-foreground">
          {selected ? `${t("Products")} · ${selected.workspaceName}` : t("Products")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("Which products this workspace can use. This section is live.")}
        </p>
        <p className="text-sm text-muted-foreground">{t("A product joins this workspace the first time an owner or admin opens it, and stays active after that.")}</p>
      </div>

      {workspacesLoading || (selectedId && isLoading) ? (
        <SkeletonList rows={3} />
      ) : !selectedId ? (
        <p className="text-sm text-muted-foreground">{t("Select a workspace on the Workspaces page first.")}</p>
      ) : (subscribed ?? []).length === 0 ? (
        <EmptyState title={t("No products subscribed")} description={t("Subscribe one below to get started.")} />
      ) : (
        <div className="flex flex-col gap-2">
          {subscribed!.map((p) => (
            <div
              key={p.workspaceProductId}
              className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5"
            >
              <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Cpu className="size-4 text-muted-foreground" />
                {t(nameFor(p.productKey))}
                <span className="font-mono text-xs text-muted-foreground">{p.productKey}</span>
              </span>
              <Badge tone={p.status === "ACTIVE" ? "ok" : p.status === "FAILED" ? "bad" : "gray"}>
                {t(p.status)}
              </Badge>
            </div>
          ))}
        </div>
      )}

      {selectedId && available.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <span className="text-sm font-medium text-foreground">{t("Subscribe a product")}</span>
          <div className="flex flex-wrap gap-2">
            {available.map((p) => (
              <Button
                key={p.productKey}
                variant="ghost"
                onClick={() => handleSubscribe(p.productKey)}
                disabled={subscribe.isPending}
              >
                {subscribe.isPending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                {t(p.name)}
              </Button>
            ))}
          </div>
        </div>
      )}

      {selectedId && available.length === 0 && (subscribed ?? []).length > 0 && (
        <p className="flex items-center gap-1.5 border-t border-border pt-3 text-sm text-muted-foreground">
          <Check className="size-4" /> {t("Every product this panel ships is subscribed.")}
        </p>
      )}
    </Card>
  );
}

export default function Subscriptions() {
  const t = useShellT();

  return (
    /* data-uniform-type: the page is written in Tailwind steps and reads
       at those steps in every language, like Home and Workspaces. */
    <div data-uniform-type className="flex flex-col gap-6 p-6">
      <PageHeader title={t("Subscriptions")} />
      <PlanSubscriptions />
      <ProductSubscriptions />
    </div>
  );
}
