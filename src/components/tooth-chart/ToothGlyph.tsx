import { memo } from "react";

import { geometryFor } from "@/lib/geometry";
import { markerById, UNKNOWN_MARKER } from "@/lib/markers";
import type { Tooth } from "@/lib/teeth";

const SELECTED = "var(--color-primary-600, #059669)";
const OUTLINE = "#697586";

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
    ? color("missing")
    : (primary?.stroke ?? (involved ? SELECTED : OUTLINE));
  const fill =
    primary?.fill ?? (involved ? "var(--color-primary-100, #d1fae5)" : "#fff");
  const cross = missing || has("extract");
  const outline = {
    fill,
    stroke,
    strokeWidth: involved ? 1.35 : 0.95,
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
        className="block h-[calc(var(--tooth-size)*1.75)] w-full"
      >
        <g transform={transform(side.viewBox)}>
          <g opacity={missing ? 0.45 : 1}>
            <path d={side.outline} {...outline} />
            {!missing && (
              <>
                <path d={side.pulp.join(" ")} fill="#f1c4b8" />
                <path
                  d={side.detail.join(" ")}
                  fill="none"
                  stroke="#abb4c0"
                  strokeWidth={0.7}
                />
                {has("rct") && side.rootCanal && (
                  <path d={side.rootCanal} fill={color("rct")} />
                )}
                {crown && side.crown && (
                  <path
                    d={side.crown}
                    fill={color("crown")}
                    fillOpacity={
                      preparing ? 0.12 : crownStage === "placement" ? 0.8 : 0.32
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
              stroke={color(missing ? "missing" : "extract")}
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
        className="block h-[calc(var(--tooth-size)*0.74)] w-full"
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
                fill={has("caries") || has("filled") ? stroke : "none"}
                fillOpacity={0.32}
                stroke={stroke}
                strokeWidth={0.65}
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
