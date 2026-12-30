import type { GroupRow } from "../types/host";
import {
  applyBrushToMany,
  brushOpFor,
  type Brush,
  type ToothChartEntry,
} from "./chart";
import {
  rowSurfaces,
  rowValue,
  surfaceOptions,
  updateSurfaces,
  type SurfaceUpdate,
} from "./group";
import { supportsSurfaces, surfacesFor, type Surface } from "./surfaces";
import { isFdiCode, toothByFdi } from "./teeth";

interface PaintChange {
  tooth: string;
  restorePlain: boolean;
  note?: string;
  /** An empty array means a finding already existed with no surfaces recorded. */
  previousSurfaces?: Surface[];
  paintedSurfaces?: Surface[];
}

export interface PaintUndo {
  brush: Brush;
  changes: PaintChange[];
}

export interface PaintResult {
  next: ToothChartEntry[];
  undo: PaintUndo | null;
  detail?: SurfaceUpdate;
}

/** Remember only the rows this stroke adds or promotes to a finding. */
export function paintStroke(
  entries: readonly ToothChartEntry[],
  rows: readonly GroupRow[],
  codes: readonly string[],
  brush: Brush,
): PaintResult {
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

/** One surface click adds to the exact finding, leaving its siblings alone. */
export function paintSurface(
  entries: readonly ToothChartEntry[],
  rows: readonly GroupRow[],
  tooth: string,
  mark: string,
  surface: Surface,
): PaintResult {
  const unchanged = { next: entries.slice(), undo: null };
  const info = toothByFdi(tooth);
  if (!info || !supportsSurfaces(mark)) return unchanged;
  const available = surfacesFor(info);
  if (!available.includes(surface)) return unchanged;
  const current = rows.filter((row) => rowValue(row, "tooth") === tooth);
  const matches = current.filter((row) => rowValue(row, "type") === mark);
  if (matches.length > 1) return unchanged;
  const [existing] = matches;
  const target = existing ?? current.find((row) => !rowValue(row, "type"));
  if (
    target &&
    (target.fields.tooth?.disabled ||
      target.fields.type?.disabled ||
      target.fields.type?.hidden ||
      target.fields.finding?.disabled ||
      target.fields.finding?.hidden ||
      target.fields.surfaces?.disabled ||
      !surfaceOptions(target.fields.surfaces, tooth, mark).includes(surface))
  )
    return unchanged;
  const previousSurfaces = existing && rowSurfaces(existing);
  if (
    previousSurfaces?.includes(surface) ||
    (target?.fields.surfaces?.response.values.length ?? 0) !==
      (previousSurfaces?.length ?? 0)
  )
    return unchanged;
  const paintedSurfaces = available.filter(
    (s) => s === surface || previousSurfaces?.includes(s),
  );
  const change = {
    tooth,
    restorePlain: !!target && !existing,
    note: target && rowValue(target, "note"),
    previousSurfaces,
    paintedSurfaces,
  };
  return {
    next: applyBrushToMany(entries, [tooth], mark, "add"),
    undo: { brush: mark, changes: [change] },
    detail: { tooth, mark, surfaces: paintedSurfaces },
  };
}

/** Resolve fresh host bindings and verify the whole stroke before any writes. */
function undoTargets(undo: PaintUndo, rows: readonly GroupRow[]) {
  const type = undo.brush === "select" ? undefined : undo.brush;
  const targets: { row: GroupRow; change: PaintChange }[] = [];
  for (const change of undo.changes) {
    const { tooth, note, paintedSurfaces = [] } = change;
    const matches = rows.filter(
      (row) =>
        rowValue(row, "tooth") === tooth && rowValue(row, "type") === type,
    );
    if (matches.length !== 1) return;
    const [row] = matches;
    const current = rowSurfaces(row);
    if (
      Object.values(row.fields).some(
        (field) => field?.disabled || field?.hidden,
      ) ||
      rowValue(row, "note") !== note ||
      (row.fields.surfaces?.response.values.length ?? 0) !==
        paintedSurfaces.length ||
      !paintedSurfaces.every((surface, index) => current[index] === surface) ||
      ["crown_stage", "crown_material", "shade_notes"].some(
        (key) => row.fields[key]?.response.values.length,
      )
    )
      return;
    targets.push({ row, change });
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
  for (const { row, change } of undoTargets(undo, rows) ?? []) {
    if (change.previousSurfaces) updateSurfaces(row, change.previousSurfaces);
    else if (change.restorePlain) {
      row.onChange({
        [row.fields.finding?.response.values.length ? "finding" : "type"]: {
          values: [],
        },
        ...(change.paintedSurfaces ? { surfaces: { values: [] } } : {}),
      });
    } else row.remove();
  }
}
