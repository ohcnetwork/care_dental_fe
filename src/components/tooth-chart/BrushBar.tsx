import { useRef } from "react";

import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import type { Brush } from "@/lib/chart";
import { MARKERS, type Marker } from "@/lib/markers";

import { FindingCode } from "./FindingCode";

interface BrushBarProps {
  brush: Brush;
  available: string[];
  onChange: (brush: Brush) => void;
  /** How many teeth currently carry each finding — shown on the chip. */
  counts: ReadonlyMap<string, number>;
}

/**
 * The legend, as the tool: Select plus one chip per finding. A radiogroup —
 * exactly one brush is active, arrows move between chips, and the chip's
 * swatch is the color the finding paints teeth with.
 */
export function BrushBar({
  brush,
  onChange,
  counts,
  available,
}: BrushBarProps) {
  const { t } = useTranslation();
  const { markerName } = useToothLabel("fdi");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const options: {
    id: Brush;
    label: string;
    marker?: Marker;
    count?: number;
  }[] = [
    { id: "select", label: t("brush_select") },
    ...MARKERS.filter((marker) => available.includes(marker.id)).map(
      (marker) => ({
        id: marker.id,
        label: markerName(marker.id),
        marker,
        count: counts.get(marker.id),
      }),
    ),
  ];
  const selectedIndex = Math.max(
    options.findIndex((option) => option.id === brush),
    0,
  );

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = (index + delta + options.length) % options.length;
    onChange(options[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={t("brush_hint")}
      className="flex flex-wrap items-center gap-1.5"
    >
      {options.map((option, index) => {
        const active = option.id === brush;
        return (
          <button
            key={option.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-label={option.label}
            aria-checked={active}
            tabIndex={index === selectedIndex ? 0 : -1}
            onClick={() => onChange(option.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-lg border pr-2.5 pl-2 text-[13px] font-semibold transition-colors",
              active
                ? "border-(--dental-accent) bg-(--dental-accent) text-white"
                : "border-(--dental-line) bg-white hover:border-slate-300 hover:bg-slate-50",
            )}
          >
            <FindingCode marker={option.marker} small />
            {option.label}
            {option.count ? (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] tabular-nums",
                  active ? "bg-white/20" : "bg-gray-100 text-gray-600",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
