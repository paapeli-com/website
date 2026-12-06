import type { ReactNode } from "react";
import { Lock, SearchX } from "lucide-react";
import { accessText } from "@/shared/lib/accessText";

/* The page an item opens to when it cannot be shown: refused (403), or not
   found from here (404, which also covers another workspace's item). Says
   which, and what to try, instead of "not found" or "no data". */
export function AccessMessage({ kind, action }: { kind: "forbidden" | "missing"; action?: ReactNode }) {
  const Icon = kind === "forbidden" ? Lock : SearchX;
  return (
    <div data-uniform-type className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="h-5 w-5" />
      </span>
      <p className="text-sm font-semibold text-foreground">
        {accessText(kind === "forbidden" ? "forbiddenTitle" : "missingTitle")}
      </p>
      <p className="max-w-md text-xs leading-5 text-muted-foreground">
        {accessText(kind === "forbidden" ? "forbiddenItem" : "missingItem")}
      </p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
