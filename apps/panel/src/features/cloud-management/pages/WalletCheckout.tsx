import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CreditCard } from "lucide-react";
import { topUps, type TopUpAmounts, type UserWorkspace } from "@paapeli/api/workspaces";
import { getCurrentUserId } from "@paapeli/brand/session";
import { localizeDigits, useAppLanguage, type AppLanguage } from "@/shared/i18n/appLanguage";
import { useShellT } from "@/shared/i18n/shell";
import { LIVE_WALLET_CHECKOUT, WALLET_PROVIDER_LABEL } from "@/shared/config";
import { apiProblem } from "@/shared/lib/apiError";
import { currencyName } from "@/shared/lib/billingCurrency";
import { useWorkspaceSelection } from "../contexts/WorkspaceContext";
import { Button, Card, Input, PageHeader } from "../ui";

function useToman() {
  const lang = useAppLanguage();
  return (value: number) => `${localizeDigits(lang, value.toLocaleString("en-US"))} ${currencyName("TOMAN", lang)}`;
}

function formatCreditInput(input: string, lang: AppLanguage) {
  if (!/^\d+$/.test(input)) return input;
  // Group the string directly so editing never rounds or drops a digit.
  const firstGroup = input.length % 3 || 3;
  const grouped = input.slice(0, firstGroup) + input.slice(firstGroup).replace(/\d{3}/g, ",$&");
  return localizeDigits(lang, grouped);
}

function message(error: unknown) {
  const { status, code } = apiProblem(error);
  if (code === "WALLET_PROVISIONING_PENDING") return "Your wallet is being set up.";
  if (status === 403) return "You don’t have permission to add credit to this workspace.";
  if (status === 401) return "Your session is no longer valid.";
  return "Billing is temporarily unavailable.";
}

function Breakdown({ amounts, checkout = false }: { amounts: TopUpAmounts; checkout?: boolean }) {
  const t = useShellT();
  const money = useToman();
  const amountRow = (label: string, rials: number) => (
    <div className={`flex items-baseline justify-between gap-4 py-3 last:font-bold${checkout ? " last:rounded-lg last:bg-muted last:px-3" : ""}`}>
      <dt className="text-xs text-muted-foreground">{t(label)}</dt><dd><bdi>{money(rials / 10)}</bdi></dd>
    </div>
  );
  return <dl className="divide-y divide-border text-sm">
    {amountRow(checkout ? "Credit Amount" : "Wallet Credit", amounts.creditRials)}
    {checkout && <div className="space-y-2 py-3">
      <dt><label htmlFor="discount-code" className="text-sm font-semibold text-foreground">{t("Discount Code")}</label></dt>
      <dd className="flex items-center gap-2">
        <Input id="discount-code" className="min-w-0" autoComplete="off" dir="auto" placeholder={t("Enter discount code")} />
        <Button type="button" disabled>{t("Apply")}</Button>
      </dd>
    </div>}
    {amountRow(checkout ? "Tax (VAT)" : "Top-Up Tax", amounts.taxRials)}
    {amountRow("Payable Amount", amounts.payableRials)}
  </dl>;
}

type Attempt = { credit: number; key: string };
function readAttempt(storage: string): Attempt | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storage) || "null");
    return Number.isSafeInteger(saved?.credit) && typeof saved.key === "string" ? saved : null;
  } catch { return null; }
}

export function WalletCheckout({ workspace, balance }: { workspace: UserWorkspace; balance: ReactNode }) {
  const { workspaceId: id } = workspace;
  const storage = `wallet.top-up.v1:${getCurrentUserId()}:${id}`;
  const [attempt, setAttempt] = useState(() => LIVE_WALLET_CHECKOUT ? readAttempt(storage) : null);
  const [input, setInput] = useState(attempt ? String(attempt.credit) : "");
  const [review, setReview] = useState<TopUpAmounts | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const mounted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const lang = useAppLanguage();
  const t = useShellT();
  const money = useToman();
  const options = useQuery({ queryKey: ["wallet-options", id, getCurrentUserId()], queryFn: ({ signal }) => topUps.options(id, signal), retry: false, gcTime: 0 });
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (location.hash === "#add-credit") heading.current?.focus();
  }, [location.key, location.hash]);

  const credit = Number(input);
  function editCredit(event: ChangeEvent<HTMLInputElement>) {
    const field = event.currentTarget;
    const value = field.value;
    const raw = value.replace(/[,٬]/g, "")
      .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632));
    if (/\D/.test(raw)) return;
    const formatted = formatCreditInput(raw, lang);
    if (formatted !== value) {
      // Keep the caret after the same digits when a grouping mark moves.
      const beforeCaret = value.slice(0, field.selectionStart ?? value.length).replace(/[,٬]/g, "").length;
      let caret = 0;
      for (let count = 0; count < beforeCaret && caret < formatted.length; caret++) {
        if (formatted[caret] !== "," && formatted[caret] !== "٬") count++;
      }
      if ((event.nativeEvent as InputEvent).inputType === "deleteContentForward" && /[,٬]/.test(formatted.charAt(caret))) caret++;
      field.value = formatted;
      field.setSelectionRange(caret, caret);
    }
    setInput(raw);
  }
  const paymentPaused = !LIVE_WALLET_CHECKOUT || options.data?.paymentEnabled === false;
  const valid = options.data && /^\d+$/.test(input) && Number.isSafeInteger(credit)
    && credit >= options.data.minimumCreditToman && credit <= options.data.maximumCreditToman;
  async function proceed() {
    if (locked.current || !valid || (review && paymentPaused)) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      if (!review) {
        const amounts = await topUps.quote(id, credit);
        if (mounted.current) setReview(amounts);
        return;
      }
      const current = attempt ?? { credit, key: crypto.randomUUID() };
      // Persist before dispatch: an interrupted response must retry the same payment.
      sessionStorage.setItem(storage, JSON.stringify(current));
      setAttempt(current);
      const payment = await topUps.start(id, current.credit, current.key);
      if (!mounted.current) return;
      const path = `/CloudManagement/wallet/${id}/payments/${payment.paymentId}`;
      if (payment.checkout) {
        const target = new URL(payment.checkout.action);
        if (target.href !== "https://ikc.shaparak.ir/iuiv3/IPG/Index/") throw new Error("Unexpected payment provider");
        const form = document.createElement("form");
        form.method = "post";
        form.action = target.href;
        const token = document.createElement("input");
        token.type = "hidden";
        token.name = "tokenIdentity";
        token.value = payment.checkout.tokenIdentity;
        form.append(token);
        document.body.append(form);
        navigate(path, { replace: true });
        form.submit();
      } else {
        navigate(path, { replace: true });
      }
      sessionStorage.removeItem(storage);
    } catch (e) {
      if (mounted.current) setError(message(e));
      if ([400, 403, 409].includes(apiProblem(e).status ?? 0)) {
        sessionStorage.removeItem(storage);
        if (mounted.current) setAttempt(null);
      }
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return <>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {review ? <Card className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">{t("Payment Details")}</h2>
        <Breakdown amounts={review} checkout />
      </Card> : balance}
      <div className="flex min-w-0 flex-col gap-4">
        <Card className={`flex flex-col gap-3${review ? " lg:grow" : ""}`}>
          <h2 id="add-credit" ref={heading} tabIndex={-1} className="text-base font-semibold text-foreground">{t(review ? "Choose a Payment Gateway" : "Add Credit")}</h2>
          {review && <p className="text-sm text-muted-foreground">{t("Select a Payment Method to Complete Your Purchase")}</p>}
          {options.isError ? <><p role="status">{t(message(options.error))}</p><Button variant="ghost" onClick={() => options.refetch()}>{t("Retry")}</Button></> :
            !options.data ? <p role="status">{t("Checking billing access…")}</p> : <>
              {!review && <>
                <label className="text-sm font-semibold" htmlFor="credit-toman">{t("Credit Amount (Toman)")}</label>
                <Input id="credit-toman" inputMode="numeric" dir="ltr" aria-describedby="credit-limits"
                  value={formatCreditInput(input, lang)} disabled={busy || !!attempt} onChange={editCredit}
                  onBeforeInput={e => {
                    if (e.data && /[^\d۰-۹٠-٩]/.test(e.data)) e.preventDefault();
                  }}
                  onPaste={e => {
                    const text = e.clipboardData.getData("text");
                    if (!/^(?:[\d۰-۹٠-٩]+|[\d۰-۹٠-٩]{1,3}(?:[,٬][\d۰-۹٠-٩]{3})+)$/.test(text)) e.preventDefault();
                  }} />
                <div className="flex flex-wrap gap-2">{options.data.presetsToman.map(n =>
                  <Button key={n} variant="ghost" aria-pressed={credit === n} className="aria-pressed:border-primary" disabled={busy || !!attempt} onClick={() => setInput(String(n))}>{money(n)}</Button>)}</div>
                <p id="credit-limits" className="text-xs text-muted-foreground"><bdi>{money(options.data.minimumCreditToman)}</bdi> – <bdi>{money(options.data.maximumCreditToman)}</bdi></p>
              </>}
              {review ? <label className="inline-flex cursor-pointer self-start rounded-xl">
                <input type="radio" name="payment-gateway" defaultChecked className="peer sr-only" aria-label={t(WALLET_PROVIDER_LABEL)} />
                <span className="rounded-xl border px-4 py-2 peer-checked:border-primary peer-checked:bg-primary/10 peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                  <img src="/iran-kish.png" alt="" width="68" height="53" />
                </span>
              </label> : <label className="flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-3 text-sm font-semibold">
                <input type="radio" checked readOnly className="accent-primary" />
                <CreditCard aria-hidden="true" />{t("Direct Payment")}
              </label>}
              {!review && <Button disabled={!valid || busy} onClick={proceed}>{t("Continue to Payment")}</Button>}
            </>}
          {error && <p role="alert" className="text-sm">{t(error)}</p>}
        </Card>
      </div>
    </div>
    {review && <footer className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
      <Button variant="ghost" disabled={busy} onClick={() => { setReview(null); setError(""); }}>{t("Back")}</Button>
      <Button disabled={paymentPaused || busy || !valid || options.isError} onClick={proceed}>{t("Pay")} {money(review.payableRials / 10)}</Button>
    </footer>}
  </>;
}

export function WalletPaymentStatus() {
  const { workspaceId = "", paymentId = "" } = useParams();
  const { workspaces, setSelectedId } = useWorkspaceSelection();
  const workspace = workspaces.find(w => w.workspaceId === workspaceId);
  const t = useShellT();
  const navigate = useNavigate();
  const status = useQuery({ queryKey: ["wallet-payment", workspaceId, paymentId, getCurrentUserId()],
    queryFn: ({ signal }) => topUps.status(workspaceId, paymentId, signal), retry: false, gcTime: 0 });
  const labels = { pending: "Payment Pending", credited: "Wallet Credited", failed: "Payment Failed", reversed: "Payment reversed" };
  return <div data-uniform-type className="wallet-background flex min-h-full flex-col gap-4 p-4 sm:p-6">
    <PageHeader compact title={t("Payment Details")} />
    <Card className="max-w-xl space-y-3">
      <p>{t("Workspace")}: <bdi>{workspace?.workspaceName ?? workspaceId}</bdi></p>
      <h2 role="status" className="text-base font-semibold text-foreground">{t(status.isError ? "Payment status unavailable" : status.data ? labels[status.data.status] : "Checking payment status…")}</h2>
      {!status.isError && status.data && <Breakdown amounts={status.data.amounts} />}
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" disabled={status.isFetching} onClick={() => status.refetch()}>{t("Check Status")}</Button>
        {workspace && <Button onClick={() => { setSelectedId(workspaceId); navigate("/CloudManagement/wallet"); }}>{t("Back to Wallet")}</Button>}
      </div>
    </Card>
  </div>;
}
