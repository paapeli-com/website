import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowDownUp, ChevronDown, ChevronUp, Download, Ellipsis, Eye, Minus, Plus, Wallet } from "lucide-react";
import { KpiSection } from "@/features/factory/components/panel/KpiSection";
import { ListToolbar } from "@/features/factory/components/panel/ListToolbar";
import { SmartPagination } from "@/features/factory/components/SmartPagination";
import { LanguageProvider } from "@/features/factory/contexts/LanguageContext";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/features/factory/components/ui/dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import { getCurrentUserId } from "@paapeli/brand/session";
import { readWalletHistory, type TransactionStatus, type WalletTransaction } from "@paapeli/api/workspaces";
import { useAppLanguage, localizeDigits } from "@/shared/i18n/appLanguage";
import { useShellT } from "@/shared/i18n/shell";
import { downloadCsv } from "@/shared/lib/downloadCsv";
import { formatDateTime } from "@/shared/lib/formatDate";
import { formatWalletAmount, formatWalletBalance } from "@/shared/lib/billingCurrency";
import { apiProblem } from "@/shared/lib/apiError";
import { useWorkspaceSelection } from "../contexts/WorkspaceContext";
import { Button, Card, compactTableHeader, PageHeader } from "../ui";

const statuses = { pending: "Payment Pending", credited: "Completed", failed: "Failed" } satisfies Record<TransactionStatus, string>;
const columns = ["Date & Time", "Amount (Toman)", "Status", "Balance After (Toman)", "Performed By", "Actions"];
const description = "View and manage all wallet transactions for this workspace.";
const limit = 6;

function TransactionHistory({ workspaceId }: { workspaceId: string }) {
  const t = useShellT();
  const lang = useAppLanguage();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const activeExport = useRef<AbortController | null>(null);
  useEffect(() => () => activeExport.current?.abort(), []);
  const params = { search, status, sort, limit, offset: page * limit };
  const history = useQuery({
    queryKey: ["wallet-history", workspaceId, getCurrentUserId(), params],
    queryFn: ({ signal }) => readWalletHistory(workspaceId, params, signal),
    retry: false, gcTime: 0,
  });
  const money = (rials: string | null) => rials === null ? "—" : formatWalletBalance(rials, lang);
  const mainCells = (row: WalletTransaction) => [
    formatDateTime(row.createdAt, lang), formatWalletAmount(row.creditRials, lang), t(statuses[row.status]),
    row.balanceAfterRials == null ? "—" : formatWalletAmount(row.balanceAfterRials, lang), row.displayName || row.callerId || "—",
  ];
  const detailCells = (row: WalletTransaction): [string, string][] => [
    ["Transaction ID", row.id], ["Tracking Code", row.trackingCode ?? "—"], ["Role", row.role ? t(row.role) : "—"],
    ["Type", t("Wallet Top-Up")], ["Description", t("Add Credit")], ["Payment Gateway", t("Iran Kish (PSP)")],
  ];
  function downloadRows(items: WalletTransaction[]) {
    if (!items.length) return;
    const headings = [...columns.slice(0, -1), ...detailCells(items[0]!).map(([label]) => label)];
    downloadCsv("transactions", headings.map(t), items.map(row => [...mainCells(row), ...detailCells(row).map(([,value]) => value)]));
  }
  async function exportHistory() {
    if (activeExport.current) return;
    const controller = new AbortController();
    activeExport.current = controller;
    setExporting(true);
    setExportError(false);
    try {
      const { items } = await readWalletHistory(workspaceId, { ...params, export: "all" }, controller.signal);
      if (!controller.signal.aborted) downloadRows(items);
    } catch {
      if (!controller.signal.aborted) setExportError(true);
    } finally {
      activeExport.current = null;
      if (!controller.signal.aborted) setExporting(false);
    }
  }
  const data = history.isError ? undefined : history.data;
  const pages = data ? Math.ceil(data.matched / limit) : 0;
  useEffect(() => {
    if (data && page > 0 && page >= pages) {
      setPage(Math.max(0, pages - 1));
      setSelected([]);
      setExpanded(null);
    }
  }, [data, page, pages]);
  const selectedRows = data?.items.filter(row => selected.includes(row.id)) ?? [];
  function changePage(next: number) {
    setPage(next);
    setSelected([]);
    setExpanded(null);
  }
  function changeSort(value: string) {
    setSort(value);
    changePage(0);
  }
  function toggleDetails(id: string) {
    setExpanded(current => current === id ? null : id);
  }
  return <>
    <PageHeader compact title={t("Transactions")} description={t(description)} actions={
      <Button variant="ghost" disabled={!data?.matched || exporting} onClick={exportHistory}><Download size={16} />{t("Export CSV")}</Button>
    } />
    {exportError && <p role="alert">{t("Export unavailable")}</p>}
    {data && <KpiSection storageKey="cloud.transactions" toggleLabels={{ show: t("Show KPI Cards"), hide: t("Hide KPI Cards") }}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {([
          ["Current Balance", data.balanceRials == null ? t("Balance Unavailable") : money(data.balanceRials), Wallet, "bg-blue-500/10 text-blue-600"],
          ["Total Top-Ups", money(data.totalTopUpRials), Plus, "bg-green-500/10 text-green-600"],
          ["Total Deductions", money(data.totalDeductionRials), Minus, "bg-red-500/10 text-red-600"],
          ["Transaction Count", localizeDigits(lang, data.count), ArrowDownUp, "bg-indigo-500/10 text-indigo-600"],
        ] as const).map(([label, value, Icon, tone]) => <Card key={label} className="flex items-center gap-3 p-4">
          <span className={`rounded-xl p-2.5 ${tone}`}><Icon aria-hidden size={19} /></span>
          <div><p className="text-xs text-muted-foreground">{t(label)}</p><p className="mt-1 font-semibold"><bdi>{value}</bdi></p></div>
        </Card>)}
      </div>
    </KpiSection>}
    <Card className="min-w-0 space-y-4">
      <ListToolbar className="mb-0"
        search={{ value: search, placeholder: t("Search by transaction ID, tracking code or user name"),
          onChange: value => { setSearch(value.slice(0, 128)); changePage(0); } }}
        onRefresh={() => void history.refetch()} isRefreshing={history.isFetching}
        filter={{ activeCount: Number(Boolean(status)), onClear: () => { setStatus(""); setSearch(""); changePage(0); },
          fields: [{ key: "status", label: t("Status"), value: status || "all",
            options: [{ value: "all", label: t("All Statuses") }, ...Object.entries(statuses).map(([value,label]) => ({ value, label: t(label) }))],
            onChange: value => { setStatus(value === "all" ? "" : value); changePage(0); } }] }}
        sort={{ value: sort, onChange: changeSort, options: [{ key: "newest", label: t("Newest First") }, { key: "oldest", label: t("Oldest First") }] }}
        selectionCount={selectedRows.length} actions={[{ key: "export", label: t("Export CSV"), icon: Download, onSelect: () => downloadRows(selectedRows) }]} />
      {history.isError ? <div role="status" className="space-y-2">
        <p>{t(apiProblem(history.error).status === 403 ? "You do not have billing access in this workspace." : "Transaction history unavailable")}</p>
        <Button variant="ghost" onClick={() => void history.refetch()}>{t("Retry")}</Button>
      </div> :
        <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full text-start text-sm">
          <thead className="bg-muted/40"><tr><th className={compactTableHeader}>
            <input type="checkbox" aria-label={t("Select all on this page")} disabled={!data?.items.length}
              checked={!!data?.items.length && selectedRows.length === data.items.length}
              onChange={e => setSelected(e.target.checked && data ? data.items.map(row => row.id) : [])} />
          </th>{columns.map((label, index) => {
            const sortable = index === 0;
            return <th key={label} scope="col" className={compactTableHeader}
              aria-sort={sortable ? (sort === "newest" ? "descending" : "ascending") : undefined}>
              {sortable ? <button type="button" className="inline-flex h-9 items-center gap-1" onClick={() => changeSort(sort === "newest" ? "oldest" : "newest")}>
                {t(label)} {sort === "newest" ? <ChevronDown aria-hidden className="size-4" /> : <ChevronUp aria-hidden className="size-4" />}
              </button> : t(label)}
            </th>;
          })}</tr></thead>
          <tbody>{!data ? <tr><td colSpan={columns.length + 1} className="p-3"><p role="status">{t("Checking billing access…")}</p></td></tr>
          : !data.items.length ? <tr><td colSpan={columns.length + 1} className="px-3 py-6">
            <p className="text-center">{t(data.count ? "No matching transactions" : "No transactions yet")}</p>
          </td></tr> : data.items.map(row => <Fragment key={row.id}>
            <tr className="border-t"><td className="px-3"><div className="flex items-center gap-2">
              <input type="checkbox" aria-label={`${t("Transaction ID")}: ${row.id}`} checked={selected.includes(row.id)}
                onChange={e => setSelected(e.target.checked ? [...selected, row.id] : selected.filter(id => id !== row.id))} />
              <button aria-label={`${t("View")}: ${row.id}`} aria-expanded={expanded === row.id} onClick={() => toggleDetails(row.id)}>
                {expanded === row.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>
            </div></td>{mainCells(row).map((value, i) => <td key={columns[i]} className="whitespace-nowrap p-3"><bdi>{i === 1 && BigInt(row.creditRials) > 0n ? "+" : ""}{value}</bdi></td>)}
              <td className="p-3"><div className="flex items-center justify-end gap-3">
                <button className="inline-flex items-center gap-1" aria-expanded={expanded === row.id} onClick={() => toggleDetails(row.id)}><Eye size={16} />{t("View")}</button>
                <DropdownMenu><DropdownMenuTrigger asChild><button aria-label={`${t("Actions")}: ${row.id}`}><Ellipsis size={18} /></button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => downloadRows([row])}>{t("Export CSV")}</DropdownMenuItem></DropdownMenuContent>
                </DropdownMenu>
              </div></td></tr>
            {expanded === row.id && <tr><td colSpan={columns.length + 1} className="p-3"><dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {detailCells(row).map(([label,value]) => <div key={label} className="rounded-lg border border-border bg-muted/50 px-3 py-2"><dt className="text-xs text-muted-foreground">{t(label)}</dt><dd className="break-all"><bdi>{value}</bdi></dd></div>)}
              <div className="rounded-lg border border-border bg-muted/50 px-3 py-2"><dt className="text-xs text-muted-foreground">{t("Notes")}</dt><dd>—</dd></div>
            </dl></td></tr>}
          </Fragment>)}</tbody>
        </table></div>}
      {data && <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{t("Showing {range} of {total} transactions")
          .replace("{range}", localizeDigits(lang, data.items.length ? `${page * limit + 1}–${page * limit + data.items.length}` : "0"))
          .replace("{total}", localizeDigits(lang, data.matched))}</p>
        <SmartPagination currentPage={page + 1} totalPages={pages} onChange={n => changePage(n - 1)} />
      </div>}
    </Card>
  </>;
}

export default function Transactions() {
  const t = useShellT();
  const workspace = useWorkspaceSelection();
  return <div data-uniform-type className="wallet-background flex min-h-full min-w-0 flex-col gap-4 p-4 sm:p-6">
    {(workspace.isError || !workspace.selectedId) && <PageHeader compact title={t("Transactions")} description={t(description)} />}
    {workspace.isError ? <Card><p>{t("Workspaces are unavailable.")}</p><Button onClick={workspace.retryWorkspaces}>{t("Retry")}</Button></Card>
      : workspace.selectedId ? <LanguageProvider><TransactionHistory key={workspace.selectedId} workspaceId={workspace.selectedId} /></LanguageProvider>
      : <Card>{t(workspace.isLoading ? "Checking billing access…" : "Select a workspace to view billing.")}</Card>}
  </div>;
}
