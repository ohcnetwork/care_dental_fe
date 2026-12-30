import { Check } from "lucide-react";
import { useState } from "react";

import { useSurfaceName } from "@/hooks/useSurfaceName";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { geometryFor } from "@/lib/geometry";
import { markerById } from "@/lib/markers";
import { surfacesFor, type Surface } from "@/lib/surfaces";
import type { Tooth } from "@/lib/teeth";

interface SurfacePickerProps {
  tooth: Tooth;
  mark?: "caries" | "filled";
  value: readonly Surface[];
  options: readonly string[];
  onChange: (next: Surface[]) => void;
  disabled?: boolean;
}

/** The map and its named buttons are two targets for the same five toggles.
 * The buttons give small anterior regions a full-size keyboard/touch target. */
export function SurfacePicker({
  tooth,
  mark,
  value,
  options,
  onChange,
  disabled,
}: SurfacePickerProps) {
  const { t } = useTranslation();
  const surfaceName = useSurfaceName();
  const [highlight, setHighlight] = useState<Surface>();
  const { occlusal, transform, surfaceLabel } = geometryFor(tooth);
  const regions = surfacesFor(tooth);
  // The chart templates reserve space to align adjacent teeth. Trim those
  // margins here so even primary incisors have a useful touch target.
  const [x, y, width, height] = occlusal.viewBox;
  const mapWidth = Math.min(width, 2 * occlusal.wheel[2] + 7);
  const mapBox = [x + (width - mapWidth) / 2, y, mapWidth, height];
  const marker = mark && markerById(mark);
  const ink = marker?.text ?? "var(--dental-accent)";
  const pigment = marker?.stroke ?? "var(--dental-accent)";
  const soft = marker?.fill ?? "var(--dental-soft)";
  const toggle = (code: Surface) => {
    if (disabled || !options.includes(code)) return;
    onChange(
      regions.filter((s) =>
        s === code ? !value.includes(s) : value.includes(s),
      ),
    );
  };

  return (
    <fieldset disabled={disabled} className="min-w-0 text-[13px] font-semibold">
      <legend className="sr-only">{t("surfaces")}</legend>
      <div className="mb-2 flex min-h-6 items-center gap-2">
        <span aria-hidden="true">{t("surfaces")}</span>
        <span
          aria-live="polite"
          className={cn(
            "rounded-md px-1.5 py-0.5 text-xs",
            value.length
              ? "font-bold tracking-wide"
              : "font-normal text-(--dental-secondary)",
          )}
          style={
            value.length ? { backgroundColor: soft, color: ink } : undefined
          }
        >
          {value.join("") || t("surface_unspecified")}
        </span>
        {!!value.length && !disabled && (
          <button
            className="ml-auto rounded px-1 text-xs font-medium text-(--dental-secondary) hover:underline"
            type="button"
            onClick={() => onChange([])}
          >
            {t("surface_clear")}
          </button>
        )}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(8rem,1fr)] items-stretch gap-2.5">
        <div className="flex items-center justify-center rounded-xl bg-[#f1f6fa] p-1.5">
          <svg
            aria-hidden="true"
            className="max-h-40 w-full max-w-44 select-none"
            viewBox={mapBox.join(" ")}
          >
            <g transform={transform(occlusal.viewBox)}>
              <path
                d={occlusal.outline.join(" ")}
                fill="white"
                stroke="#849ab0"
                strokeWidth={0.55}
              />
              <path
                d={occlusal.detail.join(" ")}
                fill="none"
                stroke="#c4cbd4"
                strokeWidth={0.38}
              />
              {regions.map((code) => {
                const active = value.includes(code);
                const enabled = !disabled && options.includes(code);
                return (
                  <path
                    key={code}
                    data-surface={code}
                    d={occlusal.surfaces[code]}
                    fill={
                      active ? pigment : highlight === code ? soft : "white"
                    }
                    fillOpacity={active || highlight === code ? 1 : 0.55}
                    stroke={highlight === code ? ink : "#70879e"}
                    strokeWidth={highlight === code ? 0.75 : 0.42}
                    className={cn(
                      enabled && "cursor-pointer",
                      !enabled && "opacity-60",
                    )}
                    onClick={() => toggle(code)}
                    onPointerEnter={() => enabled && setHighlight(code)}
                    onPointerLeave={() => setHighlight(undefined)}
                  >
                    <title>{surfaceName(tooth, code)}</title>
                  </path>
                );
              })}
            </g>
            {regions.map((code) => {
              const [x, y] = surfaceLabel(code);
              return (
                <text
                  key={code}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="pointer-events-none font-bold"
                  fontSize={Math.max(
                    1.8,
                    Math.min(occlusal.wheel[2], occlusal.wheel[3]) * 0.28,
                  )}
                  fill={value.includes(code) ? "white" : "#324e66"}
                >
                  {code}
                </text>
              );
            })}
          </svg>
        </div>
        <div className="grid gap-1">
          {regions.map((code) => {
            const active = value.includes(code);
            const label = surfaceName(tooth, code);
            return (
              <button
                type="button"
                key={code}
                aria-label={label}
                aria-pressed={active}
                disabled={!options.includes(code)}
                className={cn(
                  "flex min-h-8 items-center gap-1.5 rounded-lg border px-1.5 text-left disabled:opacity-60",
                  !active && "border-(--dental-line) hover:bg-slate-50",
                )}
                style={
                  active
                    ? {
                        color: ink,
                        borderColor: pigment,
                        backgroundColor: soft,
                      }
                    : undefined
                }
                onPointerEnter={() => setHighlight(code)}
                onPointerLeave={() => setHighlight(undefined)}
                onFocus={() => setHighlight(code)}
                onBlur={() => setHighlight(undefined)}
                onClick={() => toggle(code)}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex size-5 shrink-0 items-center justify-center rounded text-xs font-bold",
                    active
                      ? "text-white"
                      : "bg-slate-100 text-(--dental-secondary)",
                  )}
                  style={active ? { backgroundColor: pigment } : undefined}
                >
                  {code}
                </span>
                {label}
                {active && (
                  <Check
                    aria-hidden="true"
                    className="ml-auto size-3.5 shrink-0"
                    strokeWidth={2.5}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}
