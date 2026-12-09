import { useLocation } from "react-router-dom";
import { Coins } from "lucide-react";
import { useBillingAccountQuery } from "@paapeli/api";
import { useWorkspaceSelection } from "../contexts/WorkspaceContext";
import { Button, Card, PageHeader } from "../ui";
import { useShellT } from "@/shared/i18n/shell";
import { useAppLanguage } from "@/shared/i18n/appLanguage";
import { apiProblem } from "@/shared/lib/apiError";
import { currencyName, formatWalletBalance } from "@/shared/lib/billingCurrency";
import { WalletCheckout } from "./WalletCheckout";

function accountErrorMessage(error: unknown) {
  const { status, code } = apiProblem(error);
  if (status === 409 && code === "WALLET_PROVISIONING_PENDING") return "Your wallet is being set up.";
  if (status === 400) return "The selected workspace ID is invalid.";
  if (status === 401) return "Your session is no longer valid.";
  if (status === 403) return "You do not have billing access in this workspace.";
  return "Billing is temporarily unavailable.";
}

export default function Wallet() {
  const t = useShellT();
  const language = useAppLanguage();
  const { selected, isLoading, isError, retryWorkspaces } = useWorkspaceSelection();
  const account = useBillingAccountQuery(selected?.workspaceId ?? "");
  const location = useLocation();

  let message: string | undefined;
  let retry: (() => void) | undefined;
  if (isError) {
    message = "Workspaces are unavailable.";
    retry = retryWorkspaces;
  } else if (isLoading || (account.isFetching && !account.data)) {
    message = "Checking billing access…";
  } else if (!selected) {
    message = "Select a workspace to view your wallet.";
  } else if ((account.isError || !account.data) && apiProblem(account.error).status !== 403) {
    message = accountErrorMessage(account.error);
    retry = () => void account.refetch();
  }

  const canRead = !!account.data && !account.isError;
  const balance = selected && canRead ? (
    <Card className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{t("Available Balance")}</h2>
          <p className="mt-2 text-xl font-semibold">{account.data?.balanceRials != null
            ? <bdi>{formatWalletBalance(account.data.balanceRials, language)}</bdi>
            : t("Balance Unavailable")}</p>
        </div>
        <span className="rounded-xl bg-primary/10 p-3 text-primary"><Coins aria-hidden="true" /></span>
      </div>
      <dl className="divide-y divide-border rounded-xl border border-border px-3 text-sm">
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt className="text-xs text-muted-foreground">{t("Workspace")}</dt>
          <dd className="min-w-0 break-words text-end font-semibold"><bdi>{selected.workspaceName}</bdi></dd>
        </div>
        <div className="flex justify-between gap-3 py-3">
          <dt className="text-xs text-muted-foreground">{t("Billing Currency")}</dt>
          <dd className="font-semibold">{currencyName("TOMAN", language)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt className="text-xs text-muted-foreground">{t("Currency Change")}</dt>
          <dd className="text-end">{t("Currency changes are unavailable.")}</dd>
        </div>
      </dl>
    </Card>
  ) : null;
  return (
    <div data-uniform-type className="wallet-background flex min-h-full min-w-0 flex-col gap-4 p-4 sm:p-6">
      <PageHeader compact title={t("Wallet")} description={t("Manage your workspace balance and add credit.")} />
      {message || !selected ? (
        <Card className="flex flex-col items-start gap-3">
          <p role="status" className="text-sm text-muted-foreground">{message && t(message)}</p>
          {retry && <Button onClick={retry}>{t("Retry")}</Button>}
        </Card>
      ) : (
        <WalletCheckout key={`${selected.workspaceId}:${location.key}`} workspace={selected} balance={balance} />
      )}
    </div>
  );
}
