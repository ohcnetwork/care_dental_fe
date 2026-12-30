import {
  ArrowLeft,
  ArrowRight,
  Brush as BrushIcon,
  MousePointer2,
  Plus,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import {
  applyBrushToMany,
  entryFor,
  type Brush,
  type ToothChartEntry,
} from "@/lib/chart";
import { CHART_ROWS, type Numbering, type Tooth } from "@/lib/teeth";

import { ToothButton } from "./ToothButton";

export interface ToothChartProps {
  entries: readonly ToothChartEntry[];
  teeth: readonly Tooth[];
  crownStages: ReadonlyMap<string, string>;
  isEditable: (tooth: string) => boolean;
  brush: Brush | null;
  selected?: string;
  numbering: Numbering;
  showPermanent: boolean;
  showPrimary: boolean;
  readOnly: boolean;
  hovered: string | null;
  onHover: (tooth: string | null) => void;
  onSelect: (code: string) => void;
  onPaint: (codes: string[], mark: Brush) => void;
}

interface RowSpec {
  key: keyof typeof CHART_ROWS;
  teeth: readonly Tooth[];
  primary: boolean;
  upper: boolean;
}

const ROWS: RowSpec[] = [
  {
    key: "upperPermanent",
    teeth: CHART_ROWS.upperPermanent,
    primary: false,
    upper: true,
  },
  {
    key: "upperPrimary",
    teeth: CHART_ROWS.upperPrimary,
    primary: true,
    upper: true,
  },
  {
    key: "lowerPrimary",
    teeth: CHART_ROWS.lowerPrimary,
    primary: true,
    upper: false,
  },
  {
    key: "lowerPermanent",
    teeth: CHART_ROWS.lowerPermanent,
    primary: false,
    upper: false,
  },
];

/** The tooth in `row` that sits nearest to `tooth` across the arch: same
 *  side, same position (clamped for the shorter primary rows). */
function neighbourAcross(tooth: Tooth, row: RowSpec): Tooth | undefined {
  const position = Math.min(tooth.position, row.primary ? 5 : 8);
  return row.teeth.find(
    (candidate) =>
      candidate.side === tooth.side && candidate.position === position,
  );
}

function toothFromEvent(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>("[data-tooth]")?.dataset.tooth ?? null;
}

export function ToothChart({
  entries,
  teeth,
  crownStages,
  isEditable,
  brush,
  numbering,
  showPermanent,
  showPrimary,
  readOnly,
  hovered,
  onHover,
  onSelect,
  onPaint,
  selected,
}: ToothChartProps) {
  const { t } = useTranslation();
  const { toothDescription, quadrantName } = useToothLabel(numbering);
  const rootRef = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // A stroke is a local preview until pointer-up. The host gets a single
  // change set and the side panel stays put while the pointer travels.
  const [stroke, setStroke] = useState<string[]>([]);
  const displayed =
    brush && stroke.length
      ? applyBrushToMany(entries, stroke, brush, "add")
      : entries;
  useEffect(() => {
    if (!selected || !scroller.current) return;
    const el = scroller.current.querySelector<HTMLElement>(
      `[data-tooth="${selected}"]`,
    );
    if (!el) return;
    const bounds = scroller.current.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    if (box.left < bounds.left || box.right > bounds.right)
      scroller.current.scrollLeft +=
        box.left - bounds.left - (bounds.width - box.width) / 2;
  }, [selected]);
  const [roving, setRoving] = useState<string | null>(null);

  const visibleCodes = new Set(teeth.map(({ fdi }) => fdi));
  const visibleRows = ROWS.filter((row) =>
    row.primary ? showPrimary : showPermanent,
  )
    .map((row) => ({
      ...row,
      teeth: row.teeth.filter(({ fdi }) => visibleCodes.has(fdi)),
    }))
    .filter((row) => row.teeth.length > 0);
  const firstVisible = visibleRows[0]?.teeth[0]?.fdi ?? null;
  const rovingVisible =
    roving !== null &&
    visibleRows.some((row) => row.teeth.some((tooth) => tooth.fdi === roving));
  const tabStop = rovingVisible ? roving : firstVisible;

  function activate(tooth: string) {
    if (readOnly || !isEditable(tooth)) return;
    if (brush) onPaint([tooth], brush);
    else onSelect(tooth);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    // Touch scrolls the chart. Only a completed tap should record a finding.
    if (
      !brush ||
      readOnly ||
      event.button !== 0 ||
      event.pointerType === "touch"
    )
      return;
    const tooth = event.currentTarget.dataset.tooth;
    if (!tooth || !isEditable(tooth)) return;
    setStroke([tooth]);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    if (!stroke.length || !brush) return;
    const target = document.elementFromPoint(event.clientX, event.clientY);
    if (!rootRef.current?.contains(target)) return;
    const tooth = toothFromEvent(target);
    if (!tooth || !isEditable(tooth)) return;
    onHover(tooth);
    setStroke((current) =>
      current.includes(tooth) ? current : [...current, tooth],
    );
  }

  function handlePointerEnd(event: React.PointerEvent<HTMLButtonElement>) {
    if (!stroke.length) return;
    if (!readOnly && brush && event.type === "pointerup")
      onPaint(stroke, brush);
    setStroke([]);
  }

  const focusTooth = (fdi: string) => {
    rootRef.current
      ?.querySelector<HTMLButtonElement>(`[data-tooth="${fdi}"]`)
      ?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const current = toothFromEvent(event.target);
    if (!current) return;
    const rowIndex = visibleRows.findIndex((row) =>
      row.teeth.some((tooth) => tooth.fdi === current),
    );
    if (rowIndex === -1) return;
    const row = visibleRows[rowIndex];
    const column = row.teeth.findIndex((tooth) => tooth.fdi === current);
    let next: Tooth | undefined;
    switch (event.key) {
      case "Escape":
        setStroke([]);
        return;
      case "ArrowRight":
        next = row.teeth[column + 1];
        break;
      case "ArrowLeft":
        next = row.teeth[column - 1];
        break;
      case "ArrowDown":
      case "ArrowUp": {
        const target =
          visibleRows[rowIndex + (event.key === "ArrowDown" ? 1 : -1)];
        if (target) next = neighbourAcross(row.teeth[column], target);
        break;
      }
      case "Home":
        next = row.teeth[0];
        break;
      case "End":
        next = row.teeth[row.teeth.length - 1];
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next) focusTooth(next.fdi);
  };

  const quadrantButton = (quadrant: number, sample: Tooth) => {
    const codes = visibleRows
      .flatMap((row) => row.teeth)
      .filter((tooth) => tooth.quadrant === quadrant && isEditable(tooth.fdi))
      .map((tooth) => tooth.fdi);

    const name = quadrantName(sample);
    if (readOnly || !brush || codes.length === 0) {
      return (
        <span className="px-1 py-1 text-[11px] font-semibold tracking-wider text-gray-500 uppercase">
          {name}
        </span>
      );
    }
    return (
      <button
        type="button"
        aria-label={t("select_quadrant", { quadrant: name.toLowerCase() })}
        onClick={() => onPaint(codes, brush)}
        className="inline-flex items-center gap-1 rounded px-1 py-1 text-xs font-medium text-[var(--color-primary-800,#065f46)] hover:underline"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        {name}
      </button>
    );
  };

  const hoveredTooth = hovered
    ? ROWS.flatMap((row) => row.teeth).find((tooth) => tooth.fdi === hovered)
    : undefined;
  const caption = hoveredTooth
    ? toothDescription(
        hoveredTooth,
        entryFor(displayed, hoveredTooth.fdi),
        crownStages.get(hoveredTooth.fdi),
      )
    : readOnly
      ? ""
      : brush
        ? t("brush_hint")
        : t("inspect_hint");

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={t("tooth_chart_label")}
      onKeyDown={handleKeyDown}
      className="@container flex grow flex-col"
    >
      <div
        className={cn(
          "flex justify-between border-b border-gray-100 px-2 py-1 text-xs text-gray-600 print:hidden",
          showPermanent ? "@min-[580px]:hidden" : "@min-[376px]:hidden",
        )}
      >
        <button
          type="button"
          className="inline-flex items-center gap-1 p-2"
          onClick={() => scroller.current?.scrollTo({ left: 0 })}
        >
          <ArrowLeft className="size-3.5" />
          {t("patient_right")}
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-1 p-2"
          onClick={() =>
            scroller.current?.scrollTo({ left: scroller.current.scrollWidth })
          }
        >
          {t("patient_left")}
          <ArrowRight className="size-3.5" />
        </button>
      </div>
      <div ref={scroller} className="overflow-x-auto print:overflow-visible">
        <div className="mx-auto flex w-fit min-w-fit flex-col items-center gap-2 px-2 py-3 @min-[580px]:py-5 print:px-0">
          {visibleRows.map((row) => {
            const midpoint = row.teeth.findIndex(
              (tooth) => tooth.side === "left",
            );
            const right = row.teeth.find((tooth) => tooth.side === "right");
            const left = row.teeth.find((tooth) => tooth.side === "left");
            return (
              <div
                key={row.key}
                className={cn(
                  "flex items-center",
                  row.upper ? "flex-col" : "flex-col-reverse",
                  row.primary && showPermanent
                    ? "[--tooth-size:clamp(32px,5cqw,44px)] print:[--tooth-size:4.8cqw]"
                    : row.primary
                      ? "[--tooth-size:clamp(34px,calc(10cqw-4px),60px)] print:[--tooth-size:6cqw]"
                      : "[--tooth-size:clamp(34px,calc(6.25cqw-2.5px),64px)] print:[--tooth-size:5.9cqw]",
                )}
              >
                <div className="flex w-full justify-between">
                  {right && quadrantButton(right.quadrant, right)}
                  {left && quadrantButton(left.quadrant, left)}
                </div>
                <div className="flex">
                  {row.teeth.map((tooth, index) => {
                    const entry = entryFor(displayed, tooth.fdi);
                    return (
                      <div key={tooth.fdi} className="contents">
                        {index === midpoint && right && (
                          <span
                            aria-hidden="true"
                            className="mx-2 my-1 border-l border-dashed border-gray-300"
                          />
                        )}
                        <ToothButton
                          tooth={tooth}
                          entry={entry}
                          numbering={numbering}
                          label={toothDescription(
                            tooth,
                            entry,
                            crownStages.get(tooth.fdi),
                          )}
                          crownStage={crownStages.get(tooth.fdi)}
                          hovered={hovered === tooth.fdi}
                          readOnly={readOnly || !isEditable(tooth.fdi)}
                          tabStop={tabStop === tooth.fdi}
                          onHover={onHover}
                          onPointerDown={handlePointerDown}
                          onPointerMove={handlePointerMove}
                          onPointerEnd={handlePointerEnd}
                          onActivate={activate}
                          selected={selected === tooth.fdi}
                          painting={!!brush}
                          onFocus={setRoving}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!readOnly && (
        <p
          aria-live="polite"
          className="mt-auto flex items-center gap-2 border-t border-gray-100 bg-gray-50 px-4 py-3 text-xs text-gray-600 print:hidden"
        >
          {brush ? (
            <BrushIcon aria-hidden="true" className="size-3.5 shrink-0" />
          ) : (
            <MousePointer2 aria-hidden="true" className="size-3.5 shrink-0" />
          )}
          {caption}
        </p>
      )}
    </div>
  );
}
