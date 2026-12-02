import { useState, useEffect } from "react";
import { useLanguage } from "@/features/factory/contexts/LanguageContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/features/factory/components/ui/dialog";
import { Button } from "@/features/factory/components/ui/button";
import { Input } from "@/features/factory/components/ui/input";
import { Label } from "@/features/factory/components/ui/label";
import { useUpdateAssetMutation } from "@paapeli/api";
import { toast } from "@/shared/lib/toast";
import { apiErrorMessage } from "@/shared/lib/apiError";

interface RenameNodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  productKey: string;
  nodeId?: string | null;
  /** Only used to target cache invalidation on success, if known. */
  parentId?: string | null;
  currentName: string;
  /** Sent back unchanged: the edit endpoint replaces the whole record. */
  currentLabel?: string;
  currentDescription?: string;
  onRename: (newName: string) => void;
}

export const RenameNodeDialog = ({
  open,
  onOpenChange,
  workspaceId,
  productKey,
  nodeId,
  parentId,
  currentName,
  currentLabel,
  currentDescription,
  onRename,
}: RenameNodeDialogProps) => {
  const { t } = useLanguage();
  const [name, setName] = useState(currentName);
  const editAsset = useUpdateAssetMutation();

  useEffect(() => {
    if (open) setName(currentName);
  }, [open, currentName]);

  const handleRename = () => {
    const next = name.trim();
    if (!next || !nodeId || editAsset.isPending) return;
    if (next === currentName) {
      onOpenChange(false);
      return;
    }
    editAsset.mutate(
      {
        workspaceId,
        productKey,
        parentAssetId: parentId || undefined,
        id: nodeId,
        name: next,
        label: currentLabel,
        description: currentDescription,
      },
      {
        onSuccess: () => {
          onRename(next);
          onOpenChange(false);
        },
        onError: (error) => {
          toast.error(apiErrorMessage(error, t("failedToRenameNode")));
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("rename")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <Label>{t("name")}</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("enterNodeName")}
            onKeyDown={(e) => e.key === "Enter" && handleRename()}
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={editAsset.isPending}>
            {t("cancel")}
          </Button>
          <Button onClick={handleRename} disabled={!name.trim() || !nodeId || editAsset.isPending} className="gap-2">
            {editAsset.isPending && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}
            {t("rename")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
