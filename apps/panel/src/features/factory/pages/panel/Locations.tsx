import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/features/factory/components/ui/card";
import { Button } from "@/features/factory/components/ui/button";
import { Input } from "@/features/factory/components/ui/input";
import { ScrollArea } from "@/features/factory/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/features/factory/components/ui/tooltip";
import {
  Search,
  Plus,
  RefreshCw,
  ChevronsDownUp,
  ChevronsUpDown,
  Cpu,
} from "lucide-react";
import { LocationTreeNode, type TreeNode } from "@/features/factory/components/locations/LocationTreeNode";
import { LocationDetailPanel, type AssetPreview } from "@/features/factory/components/locations/LocationDetailPanel";
import { AddNodeDialog } from "@/features/factory/components/locations/AddNodeDialog";
import { RenameNodeDialog } from "@/features/factory/components/locations/RenameNodeDialog";
import { DeleteNodeDialog } from "@/features/factory/components/locations/DeleteNodeDialog";
import { EditLabelDialog } from "@/features/factory/components/locations/EditLabelDialog";
import {
  LocationTreeSkeleton,
  LocationDetailSkeleton,
} from "@/features/factory/components/locations/LocationsSkeleton";
import { toast } from "@/shared/lib/toast";
import { PageHeader } from "@/features/factory/components/PageHeader";
import { queryLoad, usePageLoad } from "@/shared/hooks/usePageLoad";
import { LoadFailed } from "@/shared/components/LoadFailed";
import { currentProductKey } from "@/features/factory/lib/product";
import { localizedPath } from "@/features/factory/lib/localizedPath";
import { nodeDisplayName, tagText } from "@/features/factory/lib/locationLabels";
import { useWorkspaceId } from "@/features/factory/store/workspaceStore";
import {
  useProvisionAssetRootMutation,
  useCreateProductAssetTypeMutation,
  useCreateAssetChildMutation,
} from "@paapeli/api";
import { useGetProductAssetTreeQuery, type ProductAssetTreeNode } from "@/features/factory/hooks/useProductAssetTree";
import { useAllDevices } from "@/features/factory/hooks/useAllDevices";
import { ROOT_LOCATION_NAME } from "@/features/factory/hooks/useAssetLocations";
import { apiErrorMessage } from "@/shared/lib/apiError";


// The API returns free-form `type` strings (the product's own asset types) that
// don't always match our canonical kinds. Node icons and the root-only rules are
// keyed off a known set, so we canonicalize for those. Recognized types are kept
// as-is; anything else is inferred from the node's depth, following the fixed
// hierarchy: root(0) → Location(1) → Unit/Area(2) → Asset(3+).
// The raw type is kept on the node as `assetType` — the "+" menu and the
// Add dialog read the real asset-type graph from the server off it.
const CANONICAL_TYPES = new Set(["organization", "location", "area", "asset"]);
const canonicalType = (raw: string | undefined | null, depth: number): string => {
  // The tree root is always the top container, whatever the server stored.
  if (depth <= 0) return "organization";
  const s = (raw || "").trim().toLowerCase();
  if (CANONICAL_TYPES.has(s)) return s;
  // Unknown/foreign type: infer from depth along root → Location → Unit → Asset.
  if (depth === 1) return "location";
  if (depth === 2) return "area";
  return "asset";
};

const mapApiTreeNode = (node: ProductAssetTreeNode, depth = 0): TreeNode => ({
  id: node.id,
  name: node.name,
  type: canonicalType(node.type, depth),
  assetType: node.type,
  label: node.label ?? undefined,
  description: node.description ?? undefined,
  updatedAt: node.updatedAt,
  children: node.children?.map((c) => mapApiTreeNode(c, depth + 1)) ?? [],
});

const EMPTY_TREE: TreeNode = { id: "root", name: "", type: "organization", children: [] };


// ---------- Helpers ----------
const collectMatchingIds = (root: TreeNode, query: string): Set<string> => {
  const result = new Set<string>();
  const walk = (n: TreeNode): boolean => {
    const selfMatch = n.name.toLowerCase().includes(query.toLowerCase());
    let childMatch = false;
    if (n.children) for (const c of n.children) if (walk(c)) childMatch = true;
    if (selfMatch || childMatch) { result.add(n.id); return true; }
    return false;
  };
  walk(root);
  return result;
};

const findNode = (root: TreeNode, id: string): TreeNode | null => {
  if (root.id === id) return root;
  if (root.children) for (const c of root.children) {
    const f = findNode(c, id);
    if (f) return f;
  }
  return null;
};

const findParent = (root: TreeNode, id: string, parent: TreeNode | null = null): TreeNode | null => {
  if (root.id === id) return parent;
  if (root.children) for (const c of root.children) {
    const f = findParent(c, id, root);
    if (f !== null) return f;
  }
  return null;
};

const findAncestry = (root: TreeNode, id: string): TreeNode[] => {
  const path: TreeNode[] = [];
  const walk = (n: TreeNode): boolean => {
    path.push(n);
    if (n.id === id) return true;
    if (n.children) for (const c of n.children) if (walk(c)) return true;
    path.pop();
    return false;
  };
  walk(root);
  return path.filter((n) => n.type !== "organization");
};

const collectIds = (n: TreeNode, acc: Set<string>) => {
  acc.add(n.id);
  n.children?.forEach((c) => collectIds(c, acc));
};

const mapTree = (root: TreeNode, fn: (n: TreeNode) => TreeNode | null): TreeNode | null => {
  const m = fn(root);
  if (!m) return null;
  if (m.children) m.children = m.children.map((c) => mapTree(c, fn)).filter(Boolean) as TreeNode[];
  return m;
};

/* Devices per node, its own plus everything below it. The root stands for the
   whole product, so it counts every device. */
const computeAssetCounts = (root: TreeNode, devices: { assetId: string }[]): Map<string, number> => {
  const direct = new Map<string, number>();
  devices.forEach((d) => direct.set(d.assetId, (direct.get(d.assetId) ?? 0) + 1));
  const map = new Map<string, number>();
  const walk = (n: TreeNode): number => {
    const sum = (n.children ?? []).reduce((acc, c) => acc + walk(c), direct.get(n.id) ?? 0);
    map.set(n.id, sum);
    return sum;
  };
  walk(root);
  map.set(root.id, devices.length);
  return map;
};

const Locations = () => {
  const { t, isRTL, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Workspace selected in the host's account menu — every asset endpoint is
  // scoped to /{workspaceId}/{productKey}. Null until the host has one, which
  // keeps the queries below disabled (see @paapeli/brand/workspace).
  const workspaceId = useWorkspaceId();

  const treeQuery = useGetProductAssetTreeQuery(workspaceId ?? "", currentProductKey());
  const { data: apiTree, error: treeErrorObj, refetch: refetchTree } = treeQuery;

  // The backend returns this code when the product simply has no asset tree
  // yet — that's an empty state, not a failure, so don't show an error.
  const treeNotFound = (treeErrorObj as any)?.response?.data?.code === "ASSET_TREE_NOT_FOUND";

  /* No workspace yet means the query is still disabled rather than empty, so
     it counts as loading — otherwise the panel would flash its empty state
     before the host has picked a workspace. */
  const treeLoad = queryLoad(treeQuery);
  const treeIsLoading = treeLoad.loading || !workspaceId;
  // The tree is what the page is; if it can't load, the whole page offers a retry.
  const pageLoad = usePageLoad({
    loading: treeIsLoading,
    failed: treeLoad.failed && !treeNotFound,
    onRetry: refetchTree,
  });

  const provisionRoot = useProvisionAssetRootMutation();
  const createAssetChild = useCreateAssetChildMutation();

  // Register the default asset type for this product once per mount. Safe to
  // no-op/409 on repeat visits — we don't surface that to the user.
  const createProductAssetType = useCreateProductAssetTypeMutation();
  const didRegisterAssetType = useRef(false);
  // useEffect(() => {
  //   if (didRegisterAssetType.current) return;
  //   didRegisterAssetType.current = true;
  //   createProductAssetType.mutate({
  //     productKey: currentProductKey(),
  //     assetType: "moosdss",
  //     label: "Default",
  //   });
  // }, []); // eslint-disable-line

  const [tree, setTree] = useState<TreeNode>(EMPTY_TREE);

  /* Nodes this page has already auto-expanded. Expansion is "open by default"
     rather than "always open": every node is expanded the first time it is
     seen, but a node the user has since collapsed by hand is not re-opened by
     the next refetch (add, rename, duplicate and refresh all trigger one). */
  const autoExpanded = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!apiTree) return;
    const mapped = mapApiTreeNode(apiTree);
    setTree(mapped);

    const ids = new Set<string>();
    collectIds(mapped, ids);
    const unseen = [...ids].filter((id) => !autoExpanded.current.has(id));
    if (unseen.length === 0) return;
    unseen.forEach((id) => autoExpanded.current.add(id));
    setExpandedNodes((prev) => new Set([...prev, ...unseen]));
  }, [apiTree]);

  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null);
  // ?q= arrives from the header search, which opens a location by its name.
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "");
  const [refreshing, setRefreshing] = useState(false);

  // Dialogs
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addParentId, setAddParentId] = useState<string | null>(null);
  const [addDefaultType, setAddDefaultType] = useState<string | null>(null);

  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<TreeNode | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TreeNode | null>(null);

  const [labelDialogOpen, setLabelDialogOpen] = useState(false);
  const [labelTarget, setLabelTarget] = useState<TreeNode | null>(null);

  /** Node whose subtree is mid-copy, so a second Duplicate can't interleave. */
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  // Select the root node once the tree has loaded
  useEffect(() => {
    if (!selectedNode && apiTree) {
      setSelectedNode(mapApiTreeNode(apiTree));
    }
  }, [apiTree]); // eslint-disable-line

  const matchingIds = useMemo(
    () => (searchQuery ? collectMatchingIds(tree, searchQuery) : new Set<string>()),
    [tree, searchQuery]
  );

  useMemo(() => {
    if (searchQuery && matchingIds.size > 0) {
      setExpandedNodes((prev) => new Set([...prev, ...matchingIds]));
    }
  }, [matchingIds, searchQuery]);

  /* Every device of the product, once. A device hangs off one node, so a
     node's list is its own devices plus those of everything below it. */
  const { data: allDevices = [] } = useAllDevices(workspaceId ?? "", currentProductKey());
  const assetCounts = useMemo(() => computeAssetCounts(tree, allDevices), [tree, allDevices]);

  const selectedAssetPreviews = useMemo<AssetPreview[]>(() => {
    if (!selectedNode) return [];
    const below = new Set<string>();
    // From the live tree: the selected copy can predate an add below it.
    collectIds(findNode(tree, selectedNode.id) ?? selectedNode, below);
    return allDevices
      .filter((d) => selectedNode.id === tree.id || below.has(d.assetId))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((d) => ({
        id: d.id,
        name: d.name,
        // The device record carries no gateway flag; its type names one.
        kind: /gateway/i.test(d.type ?? "") ? ("gateway" as const) : ("device" as const),
        typeLabel: d.type,
        // `active` is a boolean; there is no third "error" state behind it.
        status: d.active ? ("online" as const) : ("offline" as const),
        updated: d.updatedAt ?? d.createdAt,
      }));
  }, [allDevices, selectedNode, tree]);

  const toggleExpand = useCallback((nodeId: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }, []);

  const expandAll = () => {
    const all = new Set<string>();
    collectIds(tree, all);
    setExpandedNodes(all);
  };
  const collapseAll = () => setExpandedNodes(new Set([tree.id]));

  // ----- Mutations -----
  // The dialog itself performs the create call against the API; here we just
  // refresh the tree from the server and reflect the new node in the UI.
  const handleAdd = () => {
    refetchTree();
    setExpandedNodes((p) => new Set([...p, addParentId || tree.id]));
    toast.success(t("success"));
  };

  // Apply an in-place edit to one node of the local tree, keeping the detail
  // panel's copy in sync when that node is the selected one.
  const patchNode = (nodeId: string, apply: (n: TreeNode) => void) => {
    setTree((prev) => {
      const updated = JSON.parse(JSON.stringify(prev)) as TreeNode;
      const n = findNode(updated, nodeId);
      if (n) apply(n);
      return updated;
    });
    setSelectedNode((prev) => {
      if (!prev || prev.id !== nodeId) return prev;
      const next = { ...prev };
      apply(next);
      return next;
    });
  };

  // Both of these run after the dialog's edit call succeeded — they patch the
  // local tree for an immediate update while the invalidated query refetches.
  const handleRename = (newName: string) => {
    if (!renameTarget) return;
    patchNode(renameTarget.id, (n) => { n.name = newName; });
    toast.success(t("success"));
  };

  const handleEditLabel = (newLabel: string) => {
    if (!labelTarget) return;
    patchNode(labelTarget.id, (n) => { n.label = newLabel; });
    toast.success(t("success"));
  };

  // The dialog performs the delete call; here we drop the node from the local
  // tree so the UI updates immediately (the invalidated query refreshes it from
  // the server right after) and move the selection off the removed subtree.
  const handleDelete = () => {
    if (!deleteTarget) return;
    const removedIds = new Set<string>();
    collectIds(deleteTarget, removedIds);
    const parent = findParent(tree, deleteTarget.id);
    setTree((prev) => {
      const updated = mapTree(JSON.parse(JSON.stringify(prev)), (n) => (n.id === deleteTarget.id ? null : n));
      return updated || EMPTY_TREE;
    });
    if (selectedNode && removedIds.has(selectedNode.id)) setSelectedNode(parent);
    toast.success(t("deleted"));
  };

  /* Copy a subtree on the server rather than in local state, which is what
     this used to do — it invented `node-<timestamp>` ids that existed only in
     the browser, so the copy vanished on the next refetch and any action taken
     on it in the meantime failed against an id the backend had never issued.

     There is no server-side copy endpoint, so the subtree is recreated one
     POST at a time, depth-first, each child parented to the copy its own
     parent just produced. Sequential on purpose: a child cannot be created
     until its parent's real id comes back. */
  const handleDuplicate = async (node: TreeNode) => {
    if (duplicatingId) return;
    if (!workspaceId) return void toast.error(t("noWorkspaceSelected"));

    const parent = findParent(tree, node.id);
    if (!parent) return void toast.error(t("cannotDuplicateRoot"));

    setDuplicatingId(node.id);
    try {
      /* Names are unique across the whole tree on the server, so every copied
         node, not only the top one, gets a name nothing else has. */
      const taken = new Set<string>();
      const collectNames = (n: TreeNode) => { taken.add(n.name); n.children?.forEach(collectNames); };
      collectNames(tree);
      const copyName = (name: string) => {
        const base = `${name} ${t("copySuffix")}`;
        let next = base;
        for (let i = 2; taken.has(next); i++) next = `${base} ${i}`;
        taken.add(next);
        return next;
      };
      const copySubtree = async (parentAssetId: string, src: TreeNode) => {
        const created = await createAssetChild.mutateAsync({
          workspaceId,
          productKey: currentProductKey(),
          parentAssetId,
          name: copyName(src.name),
          // The raw server-side asset type, not the canonical UI kind — the
          // backend validates it against the product's asset-type graph.
          type: src.assetType ?? src.type,
          label: src.label,
          description: src.description,
        });
        for (const child of src.children ?? []) {
          await copySubtree(created.id, child);
        }
      };

      await copySubtree(parent.id, node);
      await refetchTree();
      toast.success(t("success"));
    } catch (error) {
      toast.error(apiErrorMessage(error, t("failedToDuplicate")));
      // Part of the subtree may have been created before the failure, so pull
      // the real shape back rather than leaving a half-copy on screen.
      await refetchTree();
    } finally {
      setDuplicatingId(null);
    }
  };

  // ----- UI handlers -----
  // Footer button: provisions the single root asset for the product. The root
  // is normally created at sign-in (see ensureWorkspaceSetup in
  // src/login/LoginPage), so this is the fallback when that step failed.
  // Children are added via each node's "..." menu once the root is there.
  const handleProvisionRoot = () => {
    if (provisionRoot.isPending) return;
    if (!workspaceId) return void toast.error(t("noWorkspaceSelected"));
    provisionRoot.mutate({ workspaceId, productKey: currentProductKey() }, {
      onSuccess: async () => {
        /* The mutation invalidates ['assetRoot', ...] — a different query from
           the one this page reads (['productAssetTree', ...], defined in
           hooks/useProductAssetTree). Nothing was refetching, so the panel sat
           on the cached ASSET_TREE_NOT_FOUND error and the button looked dead.
           Refetch explicitly, the way handleAdd and handleRefresh do. */
        await refetchTree();
        toast.success(t("success"));
      },
      onError: (error) => {
        toast.error(apiErrorMessage(error, t("failedToProvisionRoot")));
      },
    });
  };

  // `assetType` is set when the user picked a specific type from the node's
  // "..." menu; the detail panel's add button leaves it unset so the dialog
  // asks which of the allowed types to create.
  const handleAddChild = (node: TreeNode, assetType?: string) => {
    setAddParentId(node.id);
    setAddDefaultType(assetType ?? null);
    setAddDialogOpen(true);
  };

  const openLabelDialog = (node: TreeNode) => {
    setLabelTarget(node);
    setLabelDialogOpen(true);
  };

  /* The path as the device list words it (see useAssetLocations), so it can
     filter by it: "Main Directory > Factory A > Line 1". */
  const buildLocationPath = (id: string) =>
    [ROOT_LOCATION_NAME, ...findAncestry(tree, id).map((n) => n.name)].join(" > ");

  const getLocalizedPath = (path: string) => localizedPath(path, language);

  const handleViewAllAssets = () => {
    if (!selectedNode) return;
    if (selectedNode.id === tree.id) return navigate(getLocalizedPath("/devices"));
    const path = buildLocationPath(selectedNode.id);
    navigate(getLocalizedPath(`/devices?location=${encodeURIComponent(path)}`));
  };

  const handleNavigateAsset = (assetId: string) => {
    navigate(getLocalizedPath(`/devices/${assetId}`));
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetchTree();
    setRefreshing(false);
    toast.success(t("success"));
  };

  // ----- Derived for detail panel -----
  const parentNode = selectedNode ? findParent(tree, selectedNode.id) : null;
  const previewAssets = selectedAssetPreviews;
  const totalAssetCount = previewAssets.length;

  return (
    <>
      {/* Header */}
      <PageHeader title={t("locations")} />

      {pageLoad.status === "failed" ? (
        <LoadFailed onRetry={pageLoad.retry} />
      ) : (
      <div data-uniform-type className="flex gap-4 h-[calc(100vh-220px)]">
        {/* Left: Tree */}
        <Card dir={isRTL ? "rtl" : "ltr"} className={`${isRTL ? "w-[340px]" : "w-80"} shrink-0 flex flex-col`}>
          <CardHeader className="pb-3 space-y-2">
            <div className="flex items-center justify-between">
              <CardTitle className="font-medium text-sm">{t("allLocations")}</CardTitle>
            </div>
            <div className="relative">
              <Search
                className="absolute top-2.5 h-4 w-4 text-muted-foreground"
                style={{ [isRTL ? "right" : "left"]: 10 }}
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("searchLocation")}
                className="h-9 text-sm"
                style={{ [isRTL ? "paddingRight" : "paddingLeft"]: 32 }}
              />
            </div>
          </CardHeader>
          <ScrollArea className="flex-1 px-2 pb-2">
            {/* Loading gets the tree-shaped skeleton (spinner included, see
                LocationsSkeleton); a failed load replaces the whole page. The
                no-workspace-yet case is folded into treeIsLoading above. */}
            {treeIsLoading ? (
              <LocationTreeSkeleton />
            ) : treeNotFound ? (
              <div className="py-10 text-center text-sm text-muted-foreground">{t("noLocationTree")}</div>
            ) : (
              <LocationTreeNode
                node={tree}
                productKey={currentProductKey()}
                expandedNodes={expandedNodes}
                selectedNodeId={selectedNode?.id || null}
                searchQuery={searchQuery}
                matchingIds={matchingIds}
                assetCounts={assetCounts}
                onSelect={setSelectedNode}
                onToggle={toggleExpand}
                onRename={(n) => { setRenameTarget(n); setRenameDialogOpen(true); }}
                onEditLabel={openLabelDialog}
                onAddChild={handleAddChild}
                onDuplicate={handleDuplicate}
                onDelete={(n) => { setDeleteTarget(n); setDeleteDialogOpen(true); }}
              />
            )}
          </ScrollArea>
          {/* Only relevant before the product has a root asset — provisions
              the single root node. Children are added via each node's "..."
              menu once the root exists. */}
          {treeNotFound && (
            <div className="p-2 border-t">
              <Button className="w-full gap-2" onClick={handleProvisionRoot} disabled={provisionRoot.isPending}>
                {provisionRoot.isPending ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {t("addNode")}
              </Button>
            </div>
          )}
        </Card>

        {/* Right: Details */}
        <Card className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            {treeIsLoading ? (
              <LocationDetailSkeleton />
            ) : (
            <LocationDetailPanel
              node={selectedNode}
              assets={previewAssets}
              totalAssetCount={totalAssetCount}
              parentNode={parentNode}
              onAddAsset={() => selectedNode && handleAddChild(selectedNode)}
              onViewAllAssets={handleViewAllAssets}
              onNavigateAsset={handleNavigateAsset}
              onEditLabel={() => selectedNode && openLabelDialog(selectedNode)}
            />
            )}
          </ScrollArea>
        </Card>
      </div>
      )}

      {/* Dialogs */}
      <AddNodeDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        workspaceId={workspaceId ?? ""}
        productKey={currentProductKey()}
        parentId={addParentId}
        parentName={(() => {
          const parent = addParentId ? findNode(tree, addParentId) : null;
          return parent ? nodeDisplayName(parent, t) : undefined;
        })()}
        parentAssetType={addParentId ? findNode(tree, addParentId)?.assetType : undefined}
        defaultType={addDefaultType}
        onAdd={handleAdd}
      />
      <RenameNodeDialog
        open={renameDialogOpen}
        onOpenChange={setRenameDialogOpen}
        workspaceId={workspaceId ?? ""}
        productKey={currentProductKey()}
        nodeId={renameTarget?.id}
        parentId={renameTarget ? findParent(tree, renameTarget.id)?.id : undefined}
        currentName={renameTarget?.name || ""}
        currentLabel={renameTarget?.label}
        currentDescription={renameTarget?.description}
        onRename={handleRename}
      />
      <DeleteNodeDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        workspaceId={workspaceId ?? ""}
        productKey={currentProductKey()}
        nodeId={deleteTarget?.id}
        parentId={deleteTarget ? findParent(tree, deleteTarget.id)?.id : undefined}
        nodeName={deleteTarget?.name || ""}
        notEmpty={!!deleteTarget && ((deleteTarget.children?.length ?? 0) > 0 || (assetCounts.get(deleteTarget.id) ?? 0) > 0)}
        onConfirm={handleDelete}
      />
      <EditLabelDialog
        open={labelDialogOpen}
        onOpenChange={setLabelDialogOpen}
        workspaceId={workspaceId ?? ""}
        productKey={currentProductKey()}
        nodeId={labelTarget?.id}
        parentId={labelTarget ? findParent(tree, labelTarget.id)?.id : undefined}
        nodeName={labelTarget?.name || ""}
        currentLabel={labelTarget ? tagText(labelTarget, t) : undefined}
        currentDescription={labelTarget?.description}
        onSave={handleEditLabel}
      />
    </>
  );
};

export default Locations;
