import { Check } from "lucide-react";
import { memo } from "react";

import { cn } from "@/lib/cn";
import type { ToothChartEntry } from "@/lib/chart";
import { UNKNOWN_MARKER, markerById } from "@/lib/markers";
import { formatToothNumber, type Numbering, type Tooth } from "@/lib/teeth";

import { ToothGlyph } from "./ToothGlyph";

export interface ToothButtonProps {
  tooth: Tooth;
  entry: ToothChartEntry | undefined;
  numbering: Numbering;
  /** Accessible name — name, number and findings. */
  label: string;
  crownStage?: string;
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
  onActivate: (tooth: string) => void;
  onFocus: (tooth: string) => void;
}

export const ToothButton = memo(function ToothButton({
  tooth,
  entry,
  numbering,
  label,
  crownStage,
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
  const primary = markers[0];
  const accent = primary?.text ?? "var(--color-primary-800, #065f46)";
  const background = primary?.fill ?? "var(--color-primary-100, #d1fae5)";
  return (
    <button
      type="button"
      data-tooth={tooth.fdi}
      aria-label={label}
      aria-pressed={painting ? !!entry : selected}
      aria-disabled={readOnly || undefined}
      tabIndex={tabStop ? 0 : -1}
      title={label}
      className={cn(
        "flex w-(--tooth-size) shrink-0 touch-manipulation items-center gap-0.5 rounded-md px-0.5 py-1 select-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-500,#10b981)] focus-visible:outline-none",
        tooth.arch === "upper" ? "flex-col" : "flex-col-reverse",
        selected
          ? "bg-[var(--color-primary-50,#ecfdf5)] ring-2 ring-[var(--color-primary-600,#059669)] ring-inset"
          : hovered && "bg-gray-100",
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
          onActivate(tooth.fdi);
      }}
    >
      <span
        className={cn(
          "inline-flex h-5 min-w-6 items-center justify-center rounded px-1 text-xs tabular-nums",
          entry ? "font-bold" : "font-medium text-gray-600",
        )}
        style={
          entry ? { backgroundColor: background, color: accent } : undefined
        }
      >
        {formatToothNumber(tooth, numbering)}
      </span>
      <span
        className="flex h-4 items-center justify-center gap-0.5 text-[10px] leading-none font-bold"
        aria-hidden="true"
      >
        {primary ? (
          <>
            <span style={{ color: accent }}>{primary.short}</span>
            {markers.slice(1, 4).map((marker, index) => (
              <span
                key={index}
                className="size-1.5 rounded-full"
                style={{ backgroundColor: marker.stroke }}
              />
            ))}
          </>
        ) : entry ? (
          <Check className="size-3.5" color={accent} strokeWidth={3} />
        ) : null}
      </span>
      <ToothGlyph
        tooth={tooth}
        marks={entry?.marks}
        involved={!!entry}
        crownStage={crownStage}
      />
    </button>
  );
});
