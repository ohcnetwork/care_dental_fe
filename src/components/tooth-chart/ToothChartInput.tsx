import { Brush as BrushIcon, Eraser, MousePointer2, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import "@/style/index.css";

import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import {
  applyBrush,
  inferDentition,
  removeMark,
  removeTooth,
  summarize,
  type Brush,
  type DentitionView,
  type ToothChartEntry,
} from "@/lib/chart";
import { NUMBERING_STORAGE_KEY } from "@/lib/constants";
import {
  chartEntries,
  chartTeeth,
  rowValue,
  rowSurfaces,
  surfaceOptions,
  type SurfaceUpdate,
  updateChartRows,
  toothIsEditable,
} from "@/lib/group";
import {
  paintStroke,
  paintSurface,
  canUndoPaint,
  undoPaint,
  type PaintUndo,
} from "@/lib/paint";
import {
  supportsSurfaces,
  type Surface,
  type FindingSurfaces,
} from "@/lib/surfaces";
import { toothByFdi, type Numbering } from "@/lib/teeth";
import type { GroupInputProps } from "@/types/host";

import { BrushBar } from "./BrushBar";
import { ChartSummary } from "./ChartSummary";
import { ConfirmButton } from "./ConfirmButton";
import { Segmented } from "./Segmented";
import { ToothChart } from "./ToothChart";
import { ToothPanel } from "./ToothPanel";

function readNumbering(): Numbering {
  try {
    return localStorage.getItem(NUMBERING_STORAGE_KEY) === "universal"
      ? "universal"
      : "fdi";
  } catch {
    return "fdi";
  }
}

function useNumberingPreference(): [Numbering, (next: Numbering) => void] {
  const [numbering, setNumbering] = useState<Numbering>(readNumbering);
  const update = (next: Numbering) => {
    setNumbering(next);
    try {
      localStorage.setItem(NUMBERING_STORAGE_KEY, next);
    } catch {
      // A blocked storage only loses the preference for next time.
    }
  };
  return [numbering, update];
}

interface Selection {
  tooth: string;
  mark?: string;
  /** Unsaved, until the clinician chooses Caries or Filled. */
  pending?: Surface[];
}

/** Selecting a tooth is transient. Only recording a finding, marking a
 * tooth explicitly, or editing an existing row changes the questionnaire. */
export default function ToothChartInput({
  fields,
  rows,
  addRow,
  disabled,
}: GroupInputProps) {
  const { t } = useTranslation();
  const entries = useMemo(() => chartEntries(rows), [rows]);
  const [undo, setUndo] = useState<PaintUndo | null>(null);
  const teeth = useMemo(() => chartTeeth(fields), [fields]);
  const readOnly = disabled || teeth.length === 0;
  const [brush, setBrush] = useState<Brush | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [numbering, setNumbering] = useNumberingPreference();
  const [hovered, setHovered] = useState<string | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDivElement>(null);

  const inferred = inferDentition(entries);
  const [view, setView] = useState<DentitionView>(inferred ?? "permanent");
  // The response viewer always shows every recorded dentition. In the
  // editor the summary includes both sets, even if only one is on screen.
  const visible = readOnly ? (inferred ?? "permanent") : view;
  const showPermanent = visible !== "primary";
  const showPrimary = visible !== "permanent";
  const selected =
    !readOnly && selection ? toothByFdi(selection.tooth) : undefined;
  // In a stacked layout the controls can open below the viewport. Keep the
  // chart in place while painting so successive taps still hit the same teeth.
  useEffect(() => {
    const panel = details.current;
    if (!selected || brush || !panel) return;
    const chart = panel.previousElementSibling;
    if (
      chart &&
      panel.getBoundingClientRect().top >= chart.getBoundingClientRect().bottom
    ) {
      panel.scrollIntoView({ block: "nearest" });
    }
  }, [selected, selection?.mark, brush]);

  const editable = (tooth: string, mark?: string) =>
    !readOnly && toothIsEditable(fields, rows, tooth, mark);

  const commit = (next: ToothChartEntry[], detail?: SurfaceUpdate) => {
    if (readOnly) return;
    setUndo(null);
    updateChartRows(fields, rows, next, addRow, entries, detail);
  };

  function paint(codes: string[], mark: Brush, surface?: Surface) {
    const targets = codes.filter((code) => editable(code, mark));
    if (!targets.length) return;
    const precise = surface && supportsSurfaces(mark) && targets.length === 1;
    if (
      precise &&
      !surfaceOptions(fields.surfaces, targets[0], mark).includes(surface)
    )
      return;
    const stroke = precise
      ? paintSurface(entries, rows, targets[0], mark, surface)
      : paintStroke(entries, rows, targets, mark);
    if (stroke.undo) {
      commit(stroke.next, stroke.detail);
      setUndo(stroke.undo);
    }
    setSelection({
      tooth: targets[0],
      mark: mark === "select" ? undefined : mark,
    });
  }

  const closePanel = () => {
    if (selected) {
      container.current
        ?.querySelector<HTMLButtonElement>(`[data-tooth="${selected.fdi}"]`)
        ?.focus();
    }
    setSelection(null);
  };

  const crownStages = new Map<string, string>();
  const surfaces = new Map<string, FindingSurfaces>();
  for (const row of rows) {
    const code = rowValue(row, "tooth");
    const stage = rowValue(row, "crown_stage");
    const mark = rowValue(row, "type");
    if (code && supportsSurfaces(mark)) {
      surfaces.set(code, { ...surfaces.get(code), [mark]: rowSurfaces(row) });
    }
    if (code && stage && mark === "crown") crownStages.set(code, stage);
  }

  const counts = new Map(
    summarize(entries).map((group) => [
      group.mark ?? "select",
      group.teeth.length,
    ]),
  );
  const available =
    fields.type && !fields.type.hidden && !fields.type.disabled
      ? (fields.type.question.answer_option?.map((option) => option.value) ??
        [])
      : [];
  const surfaceMark = available.find(supportsSurfaces);
  const canPickSurfaces =
    !!surfaceMark &&
    !!fields.surfaces?.question.repeats &&
    !fields.surfaces.disabled &&
    !fields.surfaces.hidden &&
    !readOnly;
  const choicesFor = (tooth: string) =>
    canPickSurfaces ? surfaceOptions(fields.surfaces, tooth, surfaceMark) : [];

  function inspect(tooth: string, surface?: Surface) {
    const choices = choicesFor(tooth);
    if (!surface || !choices.includes(surface)) {
      setSelection({ tooth });
      return;
    }
    const previous =
      selection?.tooth === tooth ? (selection.pending ?? []) : [];
    const pending = choices.filter((s) =>
      s === surface ? !previous.includes(s) : previous.includes(s),
    );
    setSelection({ tooth, pending });
  }

  function addFinding(mark: string) {
    if (!selected || !editable(selected.fdi, mark)) return;
    const tooth = selected.fdi;
    const pending = selection?.pending;
    const next = applyBrush(entries, tooth, mark, "add");
    // Picking on the chart adds surfaces. Only explicit toggles in the
    // finding editor can remove a surface already in the patient record.
    if (pending?.length && supportsSurfaces(mark)) {
      const existing = surfaces.get(tooth)?.[mark] ?? [];
      commit(next, { tooth, mark, surfaces: [...existing, ...pending] });
    } else {
      commit(next);
    }
    setSelection({ tooth, mark: mark === "select" ? undefined : mark });
  }

  const selectView = (next: DentitionView) => {
    setView(next);
    setSelection(null);
  };
  const dentitions = [
    { value: "permanent", label: t("dentition_permanent") },
    { value: "mixed", label: t("dentition_mixed") },
    { value: "primary", label: t("dentition_primary") },
  ] as const;
  const numbers = [
    { value: "fdi", label: t("numbering_fdi") },
    { value: "universal", label: t("numbering_universal") },
  ] as const;

  return (
    <div
      ref={container}
      className="care-dental-fe"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || readOnly) return;
        if (selected || brush) {
          event.stopPropagation();
          if (selected) closePanel();
          setBrush(null);
        }
      }}
    >
      <div className="@container overflow-clip rounded-2xl border border-(--dental-line) bg-white text-(--dental-ink) shadow-[0_3px_12px_#24445b08,0_1px_3px_#24445b08] print:overflow-visible print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--dental-line) px-3 py-3 @lg:gap-3 @lg:px-5 print:hidden">
          {!readOnly && (
            <div
              className="inline-flex gap-1 rounded-[10px] bg-slate-100 p-1 @max-[600px]:grow"
              role="group"
              aria-label={t("chart_tool")}
            >
              {(["inspect", "paint"] as const).map((tool) => {
                const Icon = tool === "paint" ? BrushIcon : MousePointer2;
                const active = tool === (brush ? "paint" : "inspect");
                return (
                  <button
                    key={tool}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (active) return;
                      if (selection?.pending) setSelection(null);
                      setBrush(tool === "paint" ? "select" : null);
                    }}
                    className={cn(
                      "flex min-h-9 flex-1 items-center justify-center gap-2 rounded-lg px-2 text-[13px] font-semibold motion-safe:transition-colors @lg:px-4 @lg:text-sm",
                      active
                        ? "bg-(--dental-accent) text-white shadow-sm"
                        : "text-(--dental-secondary) hover:bg-slate-200",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    {t(tool)}
                  </button>
                );
              })}
            </div>
          )}
          {brush && !readOnly && (
            <button
              type="button"
              title={t("undo_paint")}
              disabled={!undo || !canUndoPaint(undo, rows)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-(--dental-secondary) hover:bg-slate-200 disabled:opacity-40"
              onClick={() => {
                if (!undo) return;
                undoPaint(undo, rows);
                setUndo(null);
                setSelection(null);
              }}
            >
              <Undo2 aria-hidden="true" className="size-4" />
              <span className="@max-[340px]:sr-only">{t("undo_paint")}</span>
            </button>
          )}
          <div
            className={cn(
              "ml-auto flex items-center gap-2 @lg:gap-3",
              !readOnly && "@max-[600px]:w-full",
            )}
          >
            {!readOnly && (
              <Segmented
                aria-label={t("dentition")}
                value={view}
                onChange={selectView}
                options={dentitions}
              />
            )}
            <Segmented
              aria-label={t("numbering")}
              value={numbering}
              onChange={setNumbering}
              options={numbers}
            />
          </div>
        </div>
        {brush && !readOnly && (
          <div className="border-b border-(--dental-line) px-4 py-2.5 print:hidden">
            <BrushBar
              brush={brush}
              onChange={setBrush}
              counts={counts}
              available={available}
            />
          </div>
        )}
        <div className="grid min-w-0 @4xl:grid-cols-[minmax(0,1fr)_20rem] @6xl:grid-cols-[minmax(0,1fr)_22rem] print:block">
          <div className="flex min-w-0 flex-col justify-center print:break-inside-avoid">
            <ToothChart
              entries={entries}
              teeth={teeth}
              crownStages={crownStages}
              surfaces={surfaces}
              canPickSurfaces={canPickSurfaces}
              previewSurfaces={brush ? undefined : selection?.pending}
              selected={selected?.fdi}
              isEditable={(tooth) => editable(tooth, brush ?? "select")}
              brush={readOnly ? null : brush}
              numbering={numbering}
              showPermanent={showPermanent}
              showPrimary={showPrimary}
              readOnly={readOnly}
              hovered={hovered}
              onHover={setHovered}
              onSelect={inspect}
              onPaint={paint}
            />
          </div>
          <div
            ref={details}
            className="min-h-0 min-w-0 scroll-mb-2 border-t border-(--dental-line) @4xl:border-t-0 @4xl:border-l print:border-0"
          >
            {selected && (
              <ToothPanel
                key={selected.fdi + (selection?.mark ?? "")}
                tooth={selected}
                rows={rows.filter(
                  (row) => rowValue(row, "tooth") === selected.fdi,
                )}
                mark={selection?.mark}
                numbering={numbering}
                available={available}
                editable={editable(selected.fdi)}
                surfaceChoices={choicesFor(selected.fdi)}
                pending={selection?.pending}
                onPick={(pending) =>
                  setSelection({
                    tooth: selected.fdi,
                    mark: selection?.mark,
                    pending,
                  })
                }
                onAdd={addFinding}
                onSelect={(mark) => setSelection({ tooth: selected.fdi, mark })}
                onRemove={(mark) => {
                  commit(
                    mark
                      ? removeMark(entries, selected.fdi, mark)
                      : removeTooth(entries, selected.fdi),
                  );
                  setSelection({ tooth: selected.fdi });
                }}
                onClose={closePanel}
              />
            )}
            {/* Let the chart determine the row height in both viewing modes. */}
            <div
              className={cn(
                selected ? "hidden print:block" : "flex flex-col",
                "@4xl:h-0 @4xl:min-h-full print:h-auto print:min-h-0",
              )}
            >
              <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-(--dental-line) px-4 py-2.5">
                <h4 className="flex flex-wrap items-center gap-2 text-base font-bold tracking-tight">
                  {t("findings")}
                  <span className="hidden print:inline">
                    {t(
                      numbering === "fdi"
                        ? "numbering_fdi"
                        : "numbering_universal",
                    )}
                  </span>
                  {!!entries.length && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tracking-normal text-(--dental-secondary)">
                      {t("teeth_count", { count: entries.length })}
                    </span>
                  )}
                </h4>
                {!readOnly && !!entries.length && (
                  <ConfirmButton
                    confirmation={t("confirm_clear")}
                    onConfirm={() => commit([])}
                  >
                    <Eraser aria-hidden="true" className="size-3.5" />
                    {t("clear_all")}
                  </ConfirmButton>
                )}
              </div>
              <ChartSummary
                rows={rows}
                numbering={numbering}
                readOnly={readOnly}
                onHover={setHovered}
                onSelect={(tooth, mark) => {
                  setHovered(null);
                  setBrush(null);
                  const dentition = toothByFdi(tooth)?.dentition;
                  if (view !== "mixed" && dentition && dentition !== view)
                    setView(dentition);
                  setSelection({ tooth, mark });
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
