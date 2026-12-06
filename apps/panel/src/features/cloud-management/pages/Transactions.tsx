import { Fragment, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { KpiSection } from "@/features/factory/components/panel/KpiSection";
import { useQuery } from "@tanstack/react-query";
import { getCurrentUserId } from "@paapeli/brand/session";
import { readWalletHistory, type TransactionStatus, type WalletTransaction } from "@paapeli/api/workspaces";
import { useAppLanguage, localizeDigits } from "@/shared/i18n/appLanguage";
import { useShellT } from "@/shared/i18n/shell";
import { downloadCsv } from "@/shared/lib/downloadCsv";
import { formatDateTime } from "@/shared/lib/formatDate";
import { formatWalletBalance } from "@/shared/lib/billingCurrency";
import { apiProblem } from "@/shared/lib/apiError";
import { useWorkspaceSelection } from "../contexts/WorkspaceContext";
import { Button, Card, compactTableHeader, Input, PageHeader, Stat } from "../ui";

const statuses = { pending: "Payment Pending", credited: "Wallet Credited", failed: "Payment Failed" } satisfies Record<TransactionStatus, string>;
const columns = ["Date & Time", "Amount", "Status", "Balance After", "Performed By", "Actions"];
const linkStyle = "text-sm font-semibold text-primary hover:underline";

export function TransactionHistory({ workspaceId, recent = false }: { workspaceId: string; recent?: boolean }) {
  const t = useShellT();
  const lang = useAppLanguage();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const activeExport = useRef<AbortController | null>(null);
  useEffect(() => () => activeExport.current?.abort(), []);
  const limit = recent ? 6 : 20;
  const params = { search, status, sort, limit, offset: page * limit };
  const history = useQuery({
    queryKey: ["wallet-history", workspaceId, getCurrentUserId(), params],
    queryFn: ({ signal }) => readWalletHistory(workspaceId, params, signal),
    retry: false, gcTime: 0,
  });
  const money = (rials: string | null) => rials === null ? "—" : formatWalletBalance(rials, lang);
  const mainCells = (row: WalletTransaction) => [
    formatDateTime(row.createdAt, lang), money(row.creditRials), t(statuses[row.status]),
    money(row.balanceAfterRials), row.displayName || row.callerId || "—",
  ];
  const detailCells = (row: WalletTransaction): [string, string][] => [
    ["Transaction ID", row.id], ["Tracking Code", row.trackingCode ?? "—"], ["Role", row.role ? t(row.role) : "—"],
    ["Type", t("Wallet Top-Up")], ["Description", t("Add Credit")], ["Payment Gateway", t("Iran Kish (PSP)")],
  ];
  async function exportHistory() {
    if (activeExport.current) return;
    const controller = new AbortController();
    activeExport.current = controller;
    setExporting(true);
    setExportError(false);
    try {
      const { items } = await readWalletHistory(workspaceId, { ...params, export: "all" }, controller.signal);
      if (controller.signal.aborted || !items.length) return;
      const headings = [...columns.slice(0, -1), ...detailCells(items[0]!).map(([label]) => label)];
      downloadCsv("transactions", headings.map(t), items.map(row => [...mainCells(row), ...detailCells(row).map(([,value]) => value)]));
    } catch {
      if (!controller.signal.aborted) setExportError(true);
    } finally {
      activeExport.current = null;
      if (!controller.signal.aborted) setExporting(false);
    }
  }
  const data = history.isError ? undefined : history.data;
  const activeFilters = Number(Boolean(search)) + Number(Boolean(status));
  function changeSort(value: string) {
    setSort(value);
    setPage(0);
  }
  const selectStyle = "rounded-lg border border-border bg-card px-3 py-2 text-sm";
  return <>
    {!recent && data && <KpiSection storageKey="cloud.transactions" toggleLabels={{ show: t("Show KPI Cards"), hide: t("Hide KPI Cards") }}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t("Available Balance")} value={data.balanceRials == null ? t("Balance Unavailable") : money(data.balanceRials)} />
        <Stat label={t("Total Top-Ups")} value={money(data.totalTopUpRials)} />
        <Stat label={t("Total Deductions")} value={money(data.totalDeductionRials)} />
        <Stat label={t("Transaction Count")} value={localizeDigits(lang, data.count)} />
      </div>
    </KpiSection>}
    <Card className="min-w-0 space-y-4">
      {recent ? <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">{t("Recent Transactions")}</h2>
        <Link className={linkStyle} to="/CloudManagement/transactions">{t("View All")}</Link>
      </div> : <div className="flex flex-wrap items-center gap-2">
        <Input aria-label={t("Search Transactions")} placeholder={t("Search Transactions")} className="max-w-sm" maxLength={128}
          value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
        <select className={selectStyle} aria-label={t("Status")} value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}>
          <option value="">{t("All Statuses")}</option>
          {Object.entries(statuses).map(([key,label]) => <option key={key} value={key}>{t(label)}</option>)}
        </select>
        {activeFilters > 0 && <Button variant="ghost" onClick={() => { setSearch(""); setStatus(""); setPage(0); }}>
          {t("Clear Filters")} ({localizeDigits(lang, activeFilters)})
        </Button>}
        <select className={selectStyle} aria-label={t("Sort")} value={sort} onChange={e => changeSort(e.target.value)}>
          <option value="newest">{t("Newest First")}</option><option value="oldest">{t("Oldest First")}</option>
        </select>
        <Button variant="ghost" disabled={history.isFetching} onClick={() => void history.refetch()}>{t("Refresh")}</Button>
        <Button variant="ghost" disabled={!data?.matched || exporting} onClick={exportHistory}>{t("Export CSV")}</Button>
        {exportError && <p role="alert">{t("Export unavailable")}</p>}
      </div>}
      {history.isError ? <div role="status" className="space-y-2">
        <p>{t(apiProblem(history.error).status === 403 ? "You do not have billing access in this workspace." : "Transaction history unavailable")}</p>
        <Button variant="ghost" onClick={() => void history.refetch()}>{t("Retry")}</Button>
      </div> :
        <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full text-start text-sm">
          <thead className="bg-muted/40"><tr>{columns.map((label, index) => {
            const sortable = !recent && index === 0;
            return <th key={label} scope="col" className={compactTableHeader}
              aria-sort={sortable ? (sort === "newest" ? "descending" : "ascending") : undefined}>
              {sortable ? <button type="button" className="inline-flex h-9 items-center gap-1" onClick={() => changeSort(sort === "newest" ? "oldest" : "newest")}>
                {t(label)} {sort === "newest" ? <ChevronDown aria-hidden className="size-4" /> : <ChevronUp aria-hidden className="size-4" />}
              </button> : t(label)}
            </th>;
          })}</tr></thead>
          <tbody>{!data ? <tr><td colSpan={columns.length} className="p-3"><p role="status">{t("Checking billing access…")}</p></td></tr>
          : !data.items.length ? <tr><td colSpan={columns.length} className="px-3 py-6">
            <p className="text-center">{t(data.count ? "No matching transactions" : "No transactions yet")}</p>
          </td></tr> : data.items.map(row => <Fragment key={row.id}>
            <tr className="border-t">{mainCells(row).map((value, i) => <td key={columns[i]} className="whitespace-nowrap p-3"><bdi>{value}</bdi></td>)}
              <td className="p-3"><button className={linkStyle} aria-expanded={expanded === row.id}
                onClick={() => setExpanded(expanded === row.id ? null : row.id)}>{t("View")}</button></td></tr>
            {expanded === row.id && <tr><td colSpan={columns.length} className="bg-muted p-3"><dl className="grid gap-3 sm:grid-cols-3">
              {detailCells(row).map(([label,value]) => <div key={label}><dt className="text-xs text-muted-foreground">{t(label)}</dt><dd className="break-all"><bdi>{value}</bdi></dd></div>)}
            </dl></td></tr>}
          </Fragment>)}</tbody>
        </table></div>}
      {!recent && data && (page > 0 || data.matched > limit) && <div className="flex items-center justify-end gap-3">
        <Button variant="ghost" disabled={!page} onClick={() => setPage(page - 1)}>{t("Previous")}</Button>
        <span>{localizeDigits(lang, page + 1)} / {localizeDigits(lang, Math.ceil(data.matched / limit))}</span>
        <Button variant="ghost" disabled={(page + 1) * limit >= data.matched} onClick={() => setPage(page + 1)}>{t("Next")}</Button>
      </div>}
    </Card>
  </>;
}

export default function Transactions() {
  const t = useShellT();
  const workspace = useWorkspaceSelection();
  return <div data-uniform-type className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
    <PageHeader compact title={t("Transactions")} description={workspace.selected?.workspaceName} />
    {workspace.isError ? <Card><p>{t("Workspaces are unavailable.")}</p><Button onClick={workspace.retryWorkspaces}>{t("Retry")}</Button></Card>
      : workspace.selectedId ? <TransactionHistory key={workspace.selectedId} workspaceId={workspace.selectedId} />
      : <Card>{t(workspace.isLoading ? "Checking billing access…" : "Select a workspace to view billing.")}</Card>}
  </div>;
}
