import { Badge, Card } from "@/features/cloud-management/ui";
import { useTr } from "./shared";

/* The four roles the API actually has: WorkspaceRole is OWNER | ADMIN |
   MEMBER | VIEWER, described here. Anything custom needs a roles endpoint. */
const BUILT_IN = [
  { key: "OWNER", name: "roleOwner", desc: "roleOwnerDesc" },
  { key: "ADMIN", name: "roleAdmin", desc: "roleAdminDesc" },
  { key: "MEMBER", name: "roleMember", desc: "roleMemberDesc" },
  { key: "VIEWER", name: "roleViewer", desc: "roleViewerDesc" },
];

export default function RolesTab() {
  const tr = useTr();
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {tr("sectionWorkspaceRoles")}
      </h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {BUILT_IN.map((r) => (
          <Card key={r.key} className="flex flex-col gap-0.5 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13.5px] font-semibold text-foreground">{tr(r.name)}</span>
              <Badge tone="gray">{tr("roleSystemTag")}</Badge>
            </div>
            <span className="text-xs leading-relaxed text-muted-foreground">{tr(r.desc)}</span>
          </Card>
        ))}
      </div>
    </section>
  );
}
