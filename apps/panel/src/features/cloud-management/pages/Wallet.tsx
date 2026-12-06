import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Coins, Info, Receipt } from "lucide-react";
import { useBillingAccountQuery } from "@paapeli/api";
import { useWorkspaceSelection } from "../contexts/WorkspaceContext";
import { Button, Card, PageHeader, Table } from "../ui";
import { useShellT } from "@/shared/i18n/shell";
import { useAppLanguage } from "@/shared/i18n/appLanguage";
import { apiProblem } from "@/shared/lib/apiError";
import { currencyName, formatWalletBalance } from "@/shared/lib/billingCurrency";
import { WALLET_CHECKOUT } from "@/shared/config";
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
  const creditHeading = useRef<HTMLHeadingElement>(null);

  let message: string | undefined;
  let retry: (() => void) | undefined;
  if (isError) {
    message = "Workspaces are unavailable.";
    retry = retryWorkspaces;
  } else if (isLoading || (account.isFetching && (!WALLET_CHECKOUT || !account.data))) {
    message = "Checking billing access…";
  } else if (!selected) {
    message = "Select a workspace to view your wallet.";
  } else if ((account.isError || !account.data) && !(WALLET_CHECKOUT && apiProblem(account.error).status === 403)) {
    message = accountErrorMessage(account.error);
    retry = () => void account.refetch();
  }

  useEffect(() => {
    if (!message && location.hash === "#add-credit") creditHeading.current?.focus();
  }, [message, location.key, location.hash]);

  const canRead = !!account.data && !account.isError;
  const balance = selected && canRead ? (
    <Card className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold">{t("Available balance")}</h2>
          <p className="mt-2 text-xl font-semibold">{account.data?.balanceRials != null
            ? <bdi>{formatWalletBalance(account.data.balanceRials, language)}</bdi>
            : t("Balance unavailable")}</p>
        </div>
        <span className="rounded-xl bg-primary/10 p-3 text-primary"><Coins aria-hidden="true" /></span>
      </div>
      <dl className="divide-y divide-border rounded-xl border border-border px-3 text-sm">
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt>{t("Workspace")}</dt>
          <dd className="min-w-0 break-words text-end font-semibold"><bdi>{selected.workspaceName}</bdi></dd>
        </div>
        <div className="flex justify-between gap-3 py-3">
          <dt>{t("Billing currency")}</dt>
          <dd className="font-semibold">{currencyName("TOMAN", language)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt>{t("Currency change")}</dt>
          <dd className="text-end">{t("Currency changes are unavailable.")}</dd>
        </div>
      </dl>
    </Card>
  ) : null;
  const history = canRead && (
    <Table
      columns={["Date & time", "Type", "Description", "Amount", "Balance"].map(label => t(label))}
      head={<h2 className="text-sm font-bold">{t("Recent transactions")}</h2>}
      rows={[]}
      empty={{ icon: Receipt, title: t("Transaction history unavailable") }}
    />
  );
  return (
    <div data-uniform-type className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
      <PageHeader title={t("Wallet")} description={t("Manage your workspace balance and add credit.")} />
      {message || !selected ? (
        <Card className="flex flex-col items-start gap-3">
          <p role="status" className="text-sm text-muted-foreground">{message && t(message)}</p>
          {retry && <Button onClick={retry}>{t("Retry")}</Button>}
        </Card>
      ) : WALLET_CHECKOUT ? (
        <WalletCheckout key={`${selected.workspaceId}:${location.key}`} workspace={selected} balance={balance} history={history} />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            {balance}
            <Card className="flex flex-col items-start gap-3">
              <h2 id="add-credit" ref={creditHeading} tabIndex={-1} className="scroll-mt-20 text-base font-bold">{t("Add credit")}</h2>
              <p className="text-sm text-muted-foreground">{t("Workspace")}: <bdi className="font-semibold text-foreground">{selected.workspaceName}</bdi></p>
              <p className="flex w-full items-center gap-2 rounded-lg bg-muted px-3 py-3 text-sm">
                <Info aria-hidden="true" className="size-4 shrink-0" />
                {t("Wallet top-ups are not available yet.")}
              </p>
            </Card>
          </div>
          {history}
        </>
      )}
    </div>
  );
}
