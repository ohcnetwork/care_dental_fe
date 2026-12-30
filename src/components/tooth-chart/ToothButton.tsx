import { memo } from "react";

import { cn } from "@/lib/cn";
import type { ToothChartEntry } from "@/lib/chart";
import { UNKNOWN_MARKER, markerById } from "@/lib/markers";
import type { Surface, FindingSurfaces } from "@/lib/surfaces";
import { formatToothNumber, type Numbering, type Tooth } from "@/lib/teeth";

import { FindingCode } from "./FindingCode";
import { ToothGlyph } from "./ToothGlyph";

export interface ToothButtonProps {
  tooth: Tooth;
  entry: ToothChartEntry | undefined;
  numbering: Numbering;
  /** Accessible name — name, number and findings. */
  label: string;
  crownStage?: string;
  surfaces?: FindingSurfaces;
  previewSurfaces?: Surface[];
  pickable: boolean;
  selected: boolean;
  painting: boolean;
  hovered: boolean;
  readOnly: boolean;
  /** Roving tabindex: one tab stop per chart. */
  tabStop: boolean;
  onHover: (tooth: string | null) => void;
  onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerMove: (event: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerEnd: (event: React.PointerEvent<HTMLButtonElement>) => void;
  onActivate: (tooth: string, target: EventTarget) => void;
  onFocus: (tooth: string) => void;
}

export const ToothButton = memo(function ToothButton({
  tooth,
  entry,
  numbering,
  label,
  crownStage,
  surfaces,
  previewSurfaces,
  pickable,
  selected,
  painting,
  hovered,
  readOnly,
  tabStop,
  onHover,
  onPointerDown,
  onPointerMove,
  onPointerEnd,
  onActivate,
  onFocus,
}: ToothButtonProps) {
  const marks = entry?.marks ?? [];
  const markers = marks.map((id) => markerById(id) ?? UNKNOWN_MARKER);
  return (
    <button
      type="button"
      data-tooth={tooth.fdi}
      data-pickable={(pickable && !readOnly) || undefined}
      aria-label={label}
      aria-pressed={painting ? !!entry : selected}
      aria-disabled={readOnly || undefined}
      tabIndex={tabStop ? 0 : -1}
      title={label}
      className={cn(
        "flex w-(--tooth-size) shrink-0 touch-manipulation items-center gap-1 rounded-[10px] px-0.5 py-1.5 select-none focus-visible:ring-2 focus-visible:ring-(--board-highlight) focus-visible:ring-inset motion-safe:transition-colors",
        tooth.arch === "upper" ? "flex-col" : "flex-col-reverse",
        selected
          ? "bg-(--board-current) ring-2 ring-(--board-highlight) ring-inset"
          : hovered && "bg-(--board-hover)",
        readOnly ? "cursor-default" : "cursor-pointer",
      )}
      onPointerEnter={() => onHover(tooth.fdi)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => {
        onFocus(tooth.fdi);
        onHover(tooth.fdi);
      }}
      onBlur={() => onHover(null)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onClick={(event) => {
        // Mouse and pen paint on pointerup. Keyboard, accessibility
        // tools and touch activate on click.
        if (
          !readOnly &&
          (!painting ||
            event.detail === 0 ||
            (event.nativeEvent as PointerEvent).pointerType === "touch")
        )
          onActivate(tooth.fdi, event.target);
      }}
    >
      <span
        className={cn(
          "inline-flex h-6 min-w-7 items-center justify-center rounded-md px-1 text-sm tabular-nums",
          entry ? "font-bold" : "font-medium",
          selected &&
            "bg-(--dental-accent) text-white print:bg-transparent print:text-inherit",
        )}
      >
        {formatToothNumber(tooth, numbering)}
      </span>
      <span
        className="flex h-4 items-center justify-center gap-px @min-[680px]:gap-0.5"
        aria-hidden="true"
      >
        {entry && !markers.length && <FindingCode small />}
        {markers.slice(0, markers.length > 2 ? 1 : 2).map((marker, index) => (
          <FindingCode key={marks[index]} marker={marker} small />
        ))}
        {markers.length > 2 && (
          <span className="text-[11px] font-bold">+{markers.length - 1}</span>
        )}
      </span>
      <ToothGlyph
        tooth={tooth}
        marks={entry?.marks}
        involved={!!entry}
        crownStage={crownStage}
        surfaces={surfaces}
        previewSurfaces={previewSurfaces}
      />
    </button>
  );
});
