import type { GroupRow } from "../types/host";
import {
  applyBrushToMany,
  brushOpFor,
  type Brush,
  type ToothChartEntry,
} from "./chart";
import { rowValue } from "./group";
import { isFdiCode } from "./teeth";

export interface PaintUndo {
  brush: Brush;
  changes: { tooth: string; restorePlain: boolean; note?: string }[];
}

/** Remember only the rows this stroke adds or promotes to a finding. */
export function paintStroke(
  entries: readonly ToothChartEntry[],
  rows: readonly GroupRow[],
  codes: readonly string[],
  brush: Brush,
): { next: ToothChartEntry[]; undo: PaintUndo | null } {
  const targets = [...new Set(codes)].filter(
    (tooth) => isFdiCode(tooth) && brushOpFor(entries, tooth, brush) === "add",
  );
  const changes = targets.map((tooth) => {
    const plain = rows.find(
      (row) => rowValue(row, "tooth") === tooth && !rowValue(row, "type"),
    );
    return {
      tooth,
      restorePlain: !!plain,
      note: plain && rowValue(plain, "note"),
    };
  });
  return {
    next: applyBrushToMany(entries, targets, brush, "add"),
    undo: changes.length ? { brush, changes } : null,
  };
}

/** Resolve fresh host bindings and verify the whole stroke before any writes. */
function undoTargets(undo: PaintUndo, rows: readonly GroupRow[]) {
  const type = undo.brush === "select" ? undefined : undo.brush;
  const targets: { row: GroupRow; restorePlain: boolean }[] = [];
  for (const { tooth, restorePlain, note } of undo.changes) {
    const matches = rows.filter(
      (row) =>
        rowValue(row, "tooth") === tooth && rowValue(row, "type") === type,
    );
    if (matches.length !== 1) return;
    const [row] = matches;
    if (
      Object.values(row.fields).some(
        (field) => field?.disabled || field?.hidden,
      ) ||
      rowValue(row, "note") !== note ||
      ["crown_stage", "crown_material", "shade_notes"].some(
        (key) => row.fields[key]?.response.values.length,
      )
    )
      return;
    targets.push({ row, restorePlain });
  }
  return targets;
}

export function canUndoPaint(
  undo: PaintUndo,
  rows: readonly GroupRow[],
): boolean {
  return !!undoTargets(undo, rows);
}

export function undoPaint(undo: PaintUndo, rows: readonly GroupRow[]): void {
  for (const { row, restorePlain } of undoTargets(undo, rows) ?? []) {
    if (restorePlain) row.onChange({ type: { values: [] } });
    else row.remove();
  }
}
