import { useEffect, useRef, useState, type ComponentType } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, ChevronDown, ChevronRight, Factory, LayoutGrid, MapPin, Microchip, Server, Sparkles, Sprout } from "lucide-react";
import { solutionPath, type Product } from "@paapeli/brand/config";
import { AI_INFERENCE_BASE } from "@/shell/nav/aiInferenceNav";
import { CLOUD_SERVER_BASE, CLOUD_SERVER_GPU_PATH } from "@/shell/nav/cloudServerNav";
import { HOME_CATEGORY_PATHS } from "@/shell/nav/homeNav";
import { OPEN_CLOUD_SERVER, SHOW_IAAS, SHOW_UNRELEASED_PRODUCTS, LISTED_PRODUCTS } from "@/shared/config";
import { cn } from "@/shared/lib/utils";
import { menuRowIdle, menuRowSelected } from "@/shell/menuRow";
import { useShellT } from "@/shared/i18n/shell";

/* The product switcher.
 *
 * Rows borrow the create menu's hover and selected treatment — a transparent
 * border that turns brand-coloured over a tinted background — because this is
 * the same kind of thing: a short list of destinations picked from a header
 * popover. One hover state for both rather than two that nearly match.
 *
 * Home is not a row: it is the account, not a product, and the header's logo
 * already leads there from every page. AIoT and AI Infra are divided from
 * each other, so the two families read as two families rather than one long
 * list, and each family's heading opens that family's page under Home.
 *
 * The active solution is derived from the URL — the shell owns routing for
 * every product — and switching is a client-side navigate(), no page reload.
 */

type Row = {
  id: string;
  name: string;
  icon: ComponentType<{ className?: string }>;
  tag?: string;
  /** Absent means the row is an announcement: nowhere to go yet. */
  path?: string;
};

const SOLUTION_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  GPSTracking: MapPin,
  SmartFactory: Factory,
  SmartGreenhouse: Sprout,
};

/* Maturity tags live here rather than in @paapeli/brand/config's PRODUCTS.
   That list is also what Cloud Management's Subscriptions page offers to
   subscribe to, and "Beta" is a statement about these rows, not a property of
   a subscribable product. */
const SOLUTION_TAGS: Record<string, string> = {
  GPSTracking: "Beta",
  SmartFactory: "Beta",
  SmartGreenhouse: "Beta",
};

/* AI Infra's rows, for the same reason: neither can be subscribed to, and
   only one of them can be opened. Neither has launched, so production lists
   both as inert "Coming soon" rows; only staging can open AI Inference. */
const AI_INFRA_ROWS: Row[] = SHOW_UNRELEASED_PRODUCTS
  ? [
      { id: "AIInference", name: "AI Inference (MaaS)", icon: Server, tag: "Alpha", path: AI_INFERENCE_BASE },
      { id: "AIAgentMaker", name: "AI Agent Maker", icon: Sparkles, tag: "Soon" },
    ]
  : [
      { id: "AIInference", name: "AI Inference (MaaS)", icon: Server, tag: "Coming soon" },
      { id: "AIAgentMaker", name: "AI Agent Maker", icon: Sparkles, tag: "Coming soon" },
    ];

/* IaaS. A family of the switcher's own rather than an entry in
   @paapeli/brand/config's PRODUCTS: that list also feeds Subscriptions, Members
   and the search, and none of them should hear about IaaS before it launches.
   Cloud Server opens on staging; production lists it as an inert
   "Coming soon" row, like AI Infra's. GPU Servers is Cloud Server's GPU page,
   listed as an IaaS product of its own and opening wherever Cloud Server does. */
const IAAS_FAMILY: Product = { id: "iaas", name: "IaaS" };
const IAAS_ROWS: Row[] = OPEN_CLOUD_SERVER
  ? [
      { id: "CloudServer", name: "Cloud Server", icon: Server, tag: "Alpha", path: CLOUD_SERVER_BASE },
      { id: "GPUServers", name: "GPU Servers", icon: Microchip, tag: "Alpha", path: CLOUD_SERVER_GPU_PATH },
    ]
  : [
      { id: "CloudServer", name: "Cloud Server", icon: Server, tag: "Coming soon" },
      { id: "GPUServers", name: "GPU Servers", icon: Microchip, tag: "Coming soon" },
    ];
const FAMILIES: Product[] = SHOW_IAAS ? [...LISTED_PRODUCTS, IAAS_FAMILY] : LISTED_PRODUCTS;

export function ProductSwitcher() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const t = useShellT();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  /* Lowercase, because React Router matches routes that way: /home is the
     same page as /Home. */
  const path = location.pathname.toLowerCase();
  const onHome = path.startsWith("/home");
  const onAiInference = SHOW_UNRELEASED_PRODUCTS && path.startsWith(AI_INFERENCE_BASE.toLowerCase());
  const onCloudServer = SHOW_IAAS && OPEN_CLOUD_SERVER && path.startsWith(CLOUD_SERVER_BASE.toLowerCase());

  /* The one row the page belongs to. Rows can nest (GPU Servers is a page
     inside Cloud Server), so the longest matching path wins, as in the
     sidebar; otherwise both rows lit at once. */
  const activeRowPath = [...AI_INFRA_ROWS, ...(SHOW_IAAS ? IAAS_ROWS : [])]
    .flatMap((row) => (row.path ? [row.path.toLowerCase()] : []))
    .filter((p) => path === p || path.startsWith(`${p}/`))
    .sort((a, b) => b.length - a.length)[0];

  const allSolutions = LISTED_PRODUCTS.flatMap((p) => p.solutions ?? []);
  const activeSolution = allSolutions.find((s) => location.pathname.startsWith(solutionPath(s.id)))?.id;

  const activeProduct =
    LISTED_PRODUCTS.find((p) => p.solutions?.some((s) => s.id === activeSolution)) ??
    LISTED_PRODUCTS.find((p) => !p.disabled) ??
    LISTED_PRODUCTS[0];
  const activeSolutionName =
    activeProduct.solutions?.find((s) => s.id === activeSolution)?.name ?? activeProduct.name;

  /* Cloud Management belongs to the account, not to a product, so the
     switcher names no product there; it only offers to open one. */
  const onCloudManagement = path.startsWith("/cloudmanagement");

  const triggerLabel = onHome ? t("Home") : onCloudManagement
    ? t("Select product")
    : onAiInference
      ? t("AI Inference (MaaS)")
      : onCloudServer
        ? t("Cloud Server")
        : t(activeSolutionName);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  const selectSolution = (id: string, disabled?: boolean) => {
    if (disabled) return;
    setOpen(false);
    window.localStorage.setItem("paapeli_solution", id);
    if (id === activeSolution) return;
    navigate(solutionPath(id));
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-10 min-w-[150px] items-center gap-2.5 rounded-xl border px-4 text-sm font-semibold text-foreground transition-colors",
          open ? "border-primary/30 bg-primary/10" : "border-border bg-transparent hover:bg-muted/40",
        )}
      >
        <LayoutGrid className="size-4 text-primary" />
        <span className="flex-1 whitespace-nowrap text-start">{triggerLabel}</span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        /* data-uniform-type: a row with nowhere to go renders as a div, not a
           button, and the unscoped [lang="fa"] div rule in index.css set those
           rows a size larger than the rest. Every row reads at text-sm now. */
        <div
          data-uniform-type
          className="absolute z-50 mt-1 w-[19rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-border bg-popover p-2 shadow-lg ltr:left-0 rtl:right-0"
        >
          <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("Switch Product")}
          </div>

          {FAMILIES.map((product, index) => {
            const solutions = product.solutions ?? [];
            const announcements = product.id === "ai" ? AI_INFRA_ROWS : product.id === "iaas" ? IAAS_ROWS : [];
            if (solutions.length === 0 && announcements.length === 0) return null;

            return (
              <div key={product.id}>
                {index > 0 && <div className="my-2 border-t border-border" />}

                {HOME_CATEGORY_PATHS[product.id] ? (
                  <button
                    type="button"
                    onClick={() => go(HOME_CATEGORY_PATHS[product.id])}
                    className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-start transition-colors hover:bg-muted"
                  >
                    <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                    <span className="flex-1 text-sm font-semibold text-foreground">{t(product.name)}</span>
                    <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
                  </button>
                ) : (
                  <div className="flex items-center gap-2.5 px-2 py-1.5">
                    <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                    <span className="text-sm font-semibold text-foreground">{t(product.name)}</span>
                  </div>
                )}

                <div className="space-y-0.5">
                  {solutions.map((s) => (
                    <MenuRow
                      key={s.id}
                      icon={SOLUTION_ICONS[s.id] ?? LayoutGrid}
                      label={t(s.name)}
                      tag={SOLUTION_TAGS[s.id]}
                      active={s.id === activeSolution && !onHome && !onAiInference && !onCloudServer}
                      disabled={s.disabled}
                      onSelect={() => selectSolution(s.id, s.disabled)}
                    />
                  ))}

                  {announcements.map((row) => (
                    <MenuRow
                      key={row.id}
                      icon={row.icon}
                      label={t(row.name)}
                      tag={row.tag}
                      active={!!row.path && row.path.toLowerCase() === activeRowPath}
                      onSelect={row.path ? () => go(row.path!) : undefined}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Brand for what is being launched next, quiet for everything else. */
const TAG_TONE: Record<string, string> = {
  Alpha: "bg-primary/10 text-primary",
  Beta: "bg-muted text-muted-foreground",
  Soon: "bg-muted text-muted-foreground",
};

function MenuRow({
  icon: Icon,
  label,
  tag,
  active,
  disabled,
  onSelect,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  tag?: string;
  active?: boolean;
  disabled?: boolean;
  /** Absent for a row with nowhere to go: it renders inert rather than as a
      button that does nothing when clicked. */
  onSelect?: () => void;
}) {
  const t = useShellT();
  const interactive = !!onSelect && !disabled;
  const Element = interactive ? "button" : "div";

  /* The longest name, "AI Inference (MaaS)", runs past the row once it is
     translated. Measure rather than guess at a character count: the same
     name is a different width in every language, and a row that already
     reads in full should not pop a tooltip repeating what is on screen. */
  const labelRef = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);
  useEffect(() => {
    const el = labelRef.current;
    if (el) setTruncated(el.scrollWidth > el.clientWidth + 1);
  }, [label]);

  return (
    <Element
      {...(interactive ? { type: "button" as const, onClick: onSelect } : {})}
      /* The row keeps its own tighter geometry, because the list is long, but
         takes its hover and selected treatment from the one place every
         header menu now reads it from. */
      className={cn(
        "flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-start text-sm transition-colors",
        active ? menuRowSelected : interactive ? menuRowIdle : "border-transparent text-foreground",
        disabled && "cursor-not-allowed text-muted-foreground/60",
      )}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg",
          active ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-4" />
      </span>
      <span
        ref={labelRef}
        title={truncated ? label : undefined}
        className="min-w-0 flex-1 truncate"
      >
        {label}
      </span>
      {tag && (
        <span
          className={cn(
            "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
            TAG_TONE[tag] ?? TAG_TONE.Soon,
          )}
        >
          {t(tag)}
        </span>
      )}
      {active && <Check className="size-4 shrink-0 text-primary" />}
    </Element>
  );
}
