import { useNavigate } from "react-router-dom";
import { Users } from "lucide-react";
import { useListWorkspaceMembersQuery, type WorkspaceRole } from "@paapeli/api";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import { Button } from "@/features/factory/components/ui/button";
import { Skeleton } from "@/features/factory/components/ui/skeleton";

/** What a workspace role may do with the product's devices, as the gateway decides it. */
const ACCESS: Record<WorkspaceRole, string> = {
  OWNER: "accessManage",
  ADMIN: "accessManage",
  MEMBER: "accessOperate",
  VIEWER: "accessView",
};

const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

/**
 * Who can reach a device or gateway. Access follows the workspace role, so
 * every active member has it from the moment the device exists; there is
 * nothing to share one by one. Adding someone is done on the Members page.
 */
export const MembersWithAccess = ({ subject = "device" }: { subject?: "device" | "gateway" }) => {
  const { t } = useLanguage();
  const tt = t as (k: string) => string;
  const navigate = useNavigate();
  const workspaceId = useWorkspaceId();
  const { data, isPending, isError, refetch } = useListWorkspaceMembersQuery(workspaceId ?? "", "", 1, 100);
  const members = (data?.data ?? []).filter((m) => m.status === "ACTIVE");

  return (
    <div className="space-y-3 text-sm">
      <p className="text-xs leading-5 text-muted-foreground">{tt(subject === "gateway" ? "accessNoteGateway" : "accessNoteDevice")}</p>
      {isError ? (
        <div className="flex flex-wrap items-center gap-2 text-destructive">
          {tt("accessLoadFailed")}
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>{tt("retry")}</Button>
        </div>
      ) : isPending ? (
        <Skeleton className="h-10 w-full" />
      ) : (
        <ul className="max-h-56 divide-y overflow-y-auto rounded-md border">
          {members.map((m) => {
            const name = m.displayName || m.email || m.userId.slice(0, 8);
            return (
              <li key={m.workspaceMembershipId} className="flex items-center gap-2.5 px-3 py-2">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                  {initials(name)}
                </span>
                <bdi className="min-w-0 flex-1 truncate text-sm">{name}</bdi>
                <span className="shrink-0 text-xs text-muted-foreground">{tt(ACCESS[m.role] ?? "accessView")}</span>
              </li>
            );
          })}
        </ul>
      )}
      <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => navigate("/CloudManagement/members")}>
        <Users className="h-4 w-4" /> {tt("accessManageMembers")}
      </Button>
    </div>
  );
};
