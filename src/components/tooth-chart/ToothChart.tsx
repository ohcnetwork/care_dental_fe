import {
  ArrowLeft,
  ArrowRight,
  Brush as BrushIcon,
  MousePointer2,
  Plus,
} from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";

import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import {
  applyBrushToMany,
  entryFor,
  type Brush,
  type ToothChartEntry,
} from "@/lib/chart";
import {
  SURFACES,
  supportsSurfaces,
  type Surface,
  type FindingSurfaces,
} from "@/lib/surfaces";
import { CHART_ROWS, type Numbering, type Tooth } from "@/lib/teeth";

import { ToothButton } from "./ToothButton";

export interface ToothChartProps {
  entries: readonly ToothChartEntry[];
  teeth: readonly Tooth[];
  crownStages: ReadonlyMap<string, string>;
  surfaces: ReadonlyMap<string, FindingSurfaces>;
  previewSurfaces?: Surface[];
  canPickSurfaces: boolean;
  isEditable: (tooth: string) => boolean;
  brush: Brush | null;
  selected?: string;
  numbering: Numbering;
  showPermanent: boolean;
  showPrimary: boolean;
  readOnly: boolean;
  hovered: string | null;
  onHover: (tooth: string | null) => void;
  onSelect: (code: string, surface?: Surface) => void;
  onPaint: (codes: string[], mark: Brush, surface?: Surface) => void;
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

function surfaceFromEvent(target: EventTarget) {
  const code = target instanceof Element && target.getAttribute("data-surface");
  return SURFACES.find((s) => s === code);
}

export function ToothChart({
  entries,
  teeth,
  crownStages,
  surfaces,
  previewSurfaces,
  canPickSurfaces,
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
  const [viewingLeft, setViewingLeft] = useState(false);
  // A stroke is a local preview until pointer-up. The host gets a single
  // change set and the side panel stays put while the pointer travels.
  const pickable = canPickSurfaces && (!brush || supportsSurfaces(brush));
  const initialSurface = useRef<Surface | undefined>(undefined);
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
  }, [selected, showPermanent, showPrimary]);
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
  const firstLowerRow = visibleRows.find((row) => !row.upper);
  const firstVisible = visibleRows[0]?.teeth[0]?.fdi ?? null;
  const rovingVisible =
    roving !== null &&
    visibleRows.some((row) => row.teeth.some((tooth) => tooth.fdi === roving));
  const tabStop = rovingVisible ? roving : firstVisible;

  function activate(tooth: string, target: EventTarget) {
    if (readOnly || !isEditable(tooth)) return;
    const region = pickable ? surfaceFromEvent(target) : undefined;
    if (brush) onPaint([tooth], brush, region);
    else onSelect(tooth, region);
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
    // Pointer capture retargets pointerup to the button, so remember the
    // precise region on press. A multi-tooth stroke stays a whole-tooth action.
    initialSurface.current = pickable
      ? surfaceFromEvent(event.target)
      : undefined;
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
      onPaint(
        stroke,
        brush,
        stroke.length === 1 ? initialSurface.current : undefined,
      );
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
    const quadrantLabel = (
      <>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
          <path
            d="M8 0v16M0 8h16"
            stroke="currentColor"
            strokeWidth="1.25"
            opacity=".55"
          />
          <rect
            x={sample.side === "right" ? 1 : 10}
            y={sample.arch === "upper" ? 1 : 10}
            width="5"
            height="5"
            rx="1"
            fill="currentColor"
          />
        </svg>
        {name}
      </>
    );
    if (readOnly || !brush || codes.length === 0) {
      return (
        <span className="inline-flex items-center gap-2 px-1 py-1 text-xs font-semibold tracking-wide">
          {quadrantLabel}
        </span>
      );
    }
    return (
      <button
        type="button"
        aria-label={t("select_quadrant", { quadrant: name.toLowerCase() })}
        onClick={() => onPaint(codes, brush)}
        className="inline-flex items-center gap-1 rounded px-1 py-1 text-xs font-bold text-(--board-active-text) hover:underline"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        {name}
      </button>
    );
  };

  const captionCode = hovered ?? (brush ? undefined : selected);
  const captionTooth = teeth.find((tooth) => tooth.fdi === captionCode);
  const caption = captionTooth
    ? toothDescription(
        captionTooth,
        entryFor(displayed, captionTooth.fdi),
        crownStages.get(captionTooth.fdi),
        surfaces.get(captionTooth.fdi),
      )
    : readOnly
      ? ""
      : brush
        ? t(pickable ? "surface_paint_hint" : "brush_hint")
        : t(pickable ? "surface_inspect_hint" : "inspect_hint");

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={t("tooth_chart_label")}
      onKeyDown={handleKeyDown}
      className="dental-board @container flex grow flex-col"
    >
      <div
        className={cn(
          "flex gap-2 border-b border-(--board-guide) px-2 py-1.5 text-[13px] font-semibold print:hidden",
          showPermanent ? "@min-[580px]:hidden" : "@min-[376px]:hidden",
        )}
      >
        <button
          type="button"
          aria-pressed={!viewingLeft}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg p-2 aria-pressed:bg-(--board-current) aria-pressed:text-(--board-active-text)"
          onClick={() => scroller.current?.scrollTo({ left: 0 })}
        >
          <ArrowLeft className="size-3.5" />
          {t("patient_right")}
        </button>
        <button
          type="button"
          aria-pressed={viewingLeft}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg p-2 aria-pressed:bg-(--board-current) aria-pressed:text-(--board-active-text)"
          onClick={() =>
            scroller.current?.scrollTo({ left: scroller.current.scrollWidth })
          }
        >
          {t("patient_left")}
          <ArrowRight className="size-3.5" />
        </button>
      </div>
      <div
        ref={scroller}
        onScroll={({ currentTarget }) => {
          const { scrollLeft, scrollWidth, clientWidth } = currentTarget;
          setViewingLeft(scrollLeft > (scrollWidth - clientWidth) / 2);
        }}
        className="flex grow snap-x snap-mandatory flex-col justify-center overflow-x-auto overscroll-x-contain print:overflow-visible"
      >
        <div className="dental-arches relative mx-auto flex w-fit min-w-fit flex-col items-center px-2 py-1.5 @min-[580px]:py-5 print:px-0">
          {visibleRows.map((row) => {
            const midpoint = row.teeth.findIndex(
              (tooth) => tooth.side === "left",
            );
            const right = row.teeth.find((tooth) => tooth.side === "right");
            const left = row.teeth.find((tooth) => tooth.side === "left");
            // When showing a single side, reserve 8px of padding plus
            // half of the 17px divider before splitting the remaining width.
            return (
              <Fragment key={row.key}>
                {row === firstLowerRow && visibleRows[0].upper && (
                  <div
                    aria-hidden="true"
                    className="my-1.5 flex w-full items-center gap-2 text-(--board-guide)"
                  >
                    <span className="h-px grow bg-current" />
                    <Plus className="size-3.5 @max-[580px]:invisible" />
                    <span className="h-px grow bg-current" />
                  </div>
                )}
                <div
                  className={cn(
                    "flex items-center gap-0.5 py-1 @min-[580px]:gap-2",
                    row.upper ? "flex-col" : "flex-col-reverse",
                    row.primary && showPermanent
                      ? "[--tooth-size:clamp(32px,5cqw,44px)] @max-[580px]:[--tooth-size:10cqw] print:[--tooth-size:4.8cqw]"
                      : row.primary
                        ? "[--tooth-size:clamp(34px,calc(10cqw-4px),60px)] @max-[376px]:[--tooth-size:calc((100cqw-16.5px)/5)] print:[--tooth-size:6cqw]"
                        : "[--tooth-size:clamp(34px,calc(6.25cqw-3px),64px)] @max-[580px]:[--tooth-size:calc((100cqw-16.5px)/8)] print:[--tooth-size:5.9cqw]",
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
                        <Fragment key={tooth.fdi}>
                          {index === midpoint && right && (
                            <span
                              aria-hidden="true"
                              className="mx-2 my-1 border-l border-dashed border-(--board-guide)"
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
                              surfaces.get(tooth.fdi),
                            )}
                            crownStage={crownStages.get(tooth.fdi)}
                            surfaces={surfaces.get(tooth.fdi)}
                            previewSurfaces={
                              selected === tooth.fdi
                                ? previewSurfaces
                                : undefined
                            }
                            pickable={pickable}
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
                        </Fragment>
                      );
                    })}
                  </div>
                </div>
              </Fragment>
            );
          })}
        </div>
      </div>
      {!readOnly && (
        <p
          aria-live="polite"
          className={cn(
            "flex min-h-12 items-center gap-2 border-t border-(--dental-line) bg-white px-4 py-2 text-[13px] font-medium text-(--dental-secondary) print:hidden",
            selected && !brush && "@max-[580px]:sr-only",
          )}
        >
          {brush ? (
            <BrushIcon aria-hidden="true" className="size-3.5 shrink-0" />
          ) : (
            <MousePointer2 aria-hidden="true" className="size-3.5 shrink-0" />
          )}
          <span className="min-w-0 grow">{caption}</span>
          <span
            aria-hidden="true"
            className="hidden shrink-0 items-center gap-1 text-xs @2xl:inline-flex"
          >
            {["←", "↑", "↓", "→"].map((key) => (
              <kbd
                key={key}
                className="flex size-5 items-center justify-center rounded border border-slate-200 bg-slate-50 font-sans"
              >
                {key}
              </kbd>
            ))}
            <span className="pl-1">{t("chart_nav")}</span>
          </span>
        </p>
      )}
    </div>
  );
}
