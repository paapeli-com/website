import { useState } from "react";
import { Checkbox } from "@/features/factory/components/ui/checkbox";
import { TableCell, TableHead } from "@/features/factory/components/ui/table";

/** Which rows of a list are ticked. Only what the list still shows counts, so
 *  a row ticked earlier and since filtered out is never acted on. */
export const useRowSelection = (visibleIds: string[]) => {
  const [ticked, setTicked] = useState<string[]>([]);
  const ids = visibleIds.filter((id) => ticked.includes(id));
  return {
    ids,
    count: ids.length,
    total: visibleIds.length,
    has: (id: string) => ticked.includes(id),
    toggle: (id: string, on: boolean) => setTicked((prev) => (on ? [...prev, id] : prev.filter((x) => x !== id))),
    toggleAll: (on: boolean) => setTicked(on ? visibleIds : []),
    /** Leaves exactly these ticked: the ones a bulk action could not finish. */
    set: setTicked,
  };
};

export type RowSelection = ReturnType<typeof useRowSelection>;

/** The header's checkbox column, as on the Devices table. */
export const SelectAllHead = ({ selection, label }: { selection: RowSelection; label?: string }) => (
  <TableHead className="w-[44px] text-center">
    <div className="flex justify-center">
      <Checkbox
        checked={selection.total > 0 && selection.count === selection.total}
        disabled={selection.total === 0}
        onCheckedChange={(c) => selection.toggleAll(c === true)}
        aria-label={label}
      />
    </div>
  </TableHead>
);

/** A row's checkbox. Ticking it does not open the row. */
export const SelectCell = ({ selection, id, label, disabled }: {
  selection: RowSelection; id: string; label?: string; disabled?: boolean;
}) => (
  <TableCell className="w-[44px] text-center" onClick={(e) => e.stopPropagation()}>
    <div className="flex justify-center">
      <Checkbox
        checked={selection.has(id) && !disabled}
        disabled={disabled}
        onCheckedChange={(c) => selection.toggle(id, c === true)}
        aria-label={label}
      />
    </div>
  </TableCell>
);
