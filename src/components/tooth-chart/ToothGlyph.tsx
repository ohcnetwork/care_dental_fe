import { memo, useId } from "react";

import { geometryFor } from "@/lib/geometry";
import { markerById, UNKNOWN_MARKER } from "@/lib/markers";
import type { Tooth } from "@/lib/teeth";

const SELECTED = "var(--dental-ring)";
const OUTLINE = "var(--board-edge)";

/** The chart records whole-tooth findings. Keep the five regions of the
 * biting surface together so we never imply a specific surface was treated. */
export const ToothGlyph = memo(function ToothGlyph({
  tooth,
  marks,
  involved,
  crownStage,
}: {
  tooth: Tooth;
  marks?: readonly string[];
  involved: boolean;
  crownStage?: string;
}) {
  const enamel = useId();
  const { side, occlusal, transform } = geometryFor(tooth);
  const primary = marks?.length
    ? (markerById(marks[0]) ?? UNKNOWN_MARKER)
    : null;
  const has = (id: string) => marks?.includes(id);
  const color = (id: string) => markerById(id)!.stroke;
  const missing = has("missing");
  const crown = has("crown");
  const preparing = crownStage === "preparation";
  const stroke = missing
    ? "var(--board-gap)"
    : (primary?.stroke ?? (involved ? SELECTED : OUTLINE));
  const fill = primary?.fill ?? (involved ? "var(--dental-soft)" : "#fff");
  const cross = missing || has("extract");
  const outline = {
    fill,
    stroke,
    strokeWidth: involved ? 1.5 : 0.95,
    strokeDasharray: missing ? "3 2" : undefined,
  };

  return (
    <>
      <svg
        aria-hidden="true"
        viewBox={side.viewBox.join(" ")}
        preserveAspectRatio={
          tooth.arch === "upper" ? "xMidYMax meet" : "xMidYMin meet"
        }
        className="dental-tooth block h-[min(4.25rem,calc(var(--tooth-size)*1.75))] w-full @min-[580px]:h-[calc(var(--tooth-size)*1.75)]"
      >
        <defs>
          <linearGradient id={enamel} x1="0" x2="1" y1="0" y2="0">
            <stop stopColor={stroke} stopOpacity={0.36} />
            <stop offset="0.24" stopColor={fill} />
            <stop offset="0.57" stopColor={fill} />
            <stop offset="0.85" stopColor={stroke} stopOpacity={0.19} />
            <stop offset="1" stopColor={stroke} stopOpacity={0.42} />
          </linearGradient>
        </defs>
        <g transform={transform(side.viewBox)}>
          <g opacity={missing ? 0.45 : 1}>
            <path d={side.outline} {...outline} />
            {!missing && (
              <>
                <path d={side.outline} fill={`url(#${enamel})`} />
                <path d={side.pulp.join(" ")} fill="var(--board-pulp)" />
                <path
                  d={side.detail.join(" ")}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={0.58}
                  strokeWidth={0.7}
                />
                {has("rct") && side.rootCanal && (
                  <path d={side.rootCanal} fill={color("rct")} />
                )}
                {crown && side.crown && (
                  <path
                    d={side.crown}
                    fill="#f6af39"
                    fillOpacity={
                      preparing ? 0.14 : crownStage === "placement" ? 0.86 : 0.4
                    }
                    stroke={color("crown")}
                    strokeWidth={1.6}
                    strokeDasharray={preparing ? "3 2" : undefined}
                  />
                )}
                {has("fractured") && (
                  <path
                    d={side.fracture.join(" ")}
                    fill="none"
                    stroke={color("fractured")}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                )}
              </>
            )}
          </g>
          {cross && (
            <path
              d={side.cross}
              stroke={missing ? "var(--board-gap)" : color("extract")}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={missing ? undefined : "5 4"}
            />
          )}
        </g>
      </svg>
      <svg
        aria-hidden="true"
        viewBox={occlusal.viewBox.join(" ")}
        className="dental-tooth mt-0.5 block h-[min(2rem,calc(var(--tooth-size)*0.78))] w-full @min-[580px]:h-[calc(var(--tooth-size)*0.78)]"
      >
        <g transform={transform(occlusal.viewBox)} opacity={missing ? 0.5 : 1}>
          <path d={occlusal.outline.join(" ")} {...outline} />
          {!missing && (
            <>
              <path
                d={occlusal.detail.join(" ")}
                fill="none"
                stroke="#c4cbd4"
                strokeWidth={0.6}
              />
              <path
                d={Object.values(occlusal.surfaces).join(" ")}
                fill={stroke}
                fillOpacity={has("caries") || has("filled") ? 0.34 : 0.055}
                stroke={stroke}
                strokeWidth={0.76}
              />
              {crown && (
                <path
                  d={occlusal.outline.join(" ")}
                  fill="none"
                  stroke={color("crown")}
                  strokeWidth={2}
                  strokeDasharray={preparing ? "3 2" : undefined}
                />
              )}
            </>
          )}
        </g>
      </svg>
    </>
  );
});
