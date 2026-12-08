import { Check, MousePointerClick } from "lucide-react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import type { Brush } from "@/lib/chart";
import { MARKERS } from "@/lib/markers";
import { cn } from "@/lib/utils";

interface BrushBarProps {
  brush: Brush;
  onChange: (brush: Brush) => void;
  /** How many teeth currently carry each finding — shown on the chip. */
  counts: ReadonlyMap<string, number>;
}

/**
 * The legend, as the tool: Select plus one chip per finding. A single-select
 * toggle group — exactly one brush is active, arrows move between chips, and
 * the chip's swatch is the color the finding paints teeth with.
 */
export function BrushBar({ brush, onChange, counts }: BrushBarProps) {
  const { t } = useTranslation();
  const { markerName } = useToothLabel("fdi");
  const options: {
    id: Brush;
    label: string;
    swatch?: string;
    count?: number;
  }[] = [
    { id: "select", label: t("brush_select") },
    ...MARKERS.map((marker) => ({
      id: marker.id,
      label: markerName(marker.id),
      swatch: marker.stroke,
      count: counts.get(marker.id),
    })),
  ];

  // The group moves focus on arrows; the brush follows it.
  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const delta = event.key === "ArrowRight" ? 1 : -1;
    onChange(options[(index + delta + options.length) % options.length].id);
  };

  return (
    <ToggleGroup
      aria-label={t("brush_hint")}
      value={[brush]}
      onValueChange={(values) => {
        // Pressing the active chip again must not clear the brush.
        const next = options.find((option) => option.id === values[0]);
        if (next) onChange(next.id);
      }}
      spacing={1.5}
      className="flex-wrap"
    >
      {options.map((option, index) => {
        const active = option.id === brush;
        return (
          <ToggleGroupItem
            key={option.id}
            value={option.id}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className="border-border text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary data-pressed:bg-primary/10 h-8 gap-1.5 rounded-full border px-2.5 text-xs"
          >
            {option.swatch ? (
              <span
                aria-hidden="true"
                className="ring-background/60 size-2.5 rounded-full ring-1"
                style={{ backgroundColor: option.swatch }}
              />
            ) : (
              <MousePointerClick aria-hidden="true" className="size-3.5" />
            )}
            {option.label}
            {option.count ? (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] tabular-nums",
                  active ? "bg-primary/15" : "bg-muted text-muted-foreground",
                )}
              >
                {option.count}
              </span>
            ) : null}
            {active && <Check aria-hidden="true" className="size-3" />}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
