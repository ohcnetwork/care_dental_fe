import { ChevronRight } from "lucide-react";

import { ToothIcon } from "@/components/ToothIcon";
import { useCrownOptions } from "@/hooks/useCrownOptions";
import { useSurfaceName } from "@/hooks/useSurfaceName";
import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import { rowSurfaces, rowValue } from "@/lib/group";
import { UNKNOWN_MARKER, markerById, markerPriority } from "@/lib/markers";
import {
  formatToothNumber,
  toothByFdi,
  type Numbering,
  type Tooth,
} from "@/lib/teeth";
import type { GroupRow } from "@/types/host";

import { FindingCode } from "./FindingCode";

interface ChartSummaryProps {
  rows: readonly GroupRow[];
  numbering: Numbering;
  readOnly: boolean;
  onHover: (tooth: string | null) => void;
  onSelect: (tooth: string, mark?: string) => void;
}

function groupByTooth(rows: readonly GroupRow[], numbering: Numbering) {
  const grouped = new Map<Tooth, GroupRow[]>();
  for (const row of rows) {
    const code = rowValue(row, "tooth");
    const tooth = code && toothByFdi(code);
    if (!tooth) continue;
    const group = grouped.get(tooth) ?? [];
    group.push(row);
    grouped.set(tooth, group);
  }
  // Keep the first finding consistent with the color shown on the chart.
  for (const group of grouped.values()) {
    group.sort(
      (a, b) =>
        markerPriority(rowValue(a, "type") ?? "") -
        markerPriority(rowValue(b, "type") ?? ""),
    );
  }
  return [...grouped].sort(([a], [b]) =>
    formatToothNumber(a, numbering).localeCompare(
      formatToothNumber(b, numbering),
      undefined,
      { numeric: true },
    ),
  );
}

export function ChartSummary({
  rows,
  numbering,
  readOnly,
  onHover,
  onSelect,
}: ChartSummaryProps) {
  const { t } = useTranslation();
  const { toothName } = useToothLabel(numbering);
  const groups = groupByTooth(rows, numbering);

  if (!groups.length)
    return (
      <div className="flex grow flex-col items-center justify-center gap-2 px-6 py-10 text-center">
        <span className="mb-1 rounded-2xl bg-(--dental-soft) p-3 text-(--dental-accent)">
          <ToothIcon className="size-7" />
        </span>
        <p className="text-sm font-semibold">{t("no_teeth_marked")}</p>
        {!readOnly && (
          <p className="max-w-60 text-sm text-(--dental-secondary)">
            {t("empty_hint")}
          </p>
        )}
      </div>
    );

  return (
    <ul
      aria-label={t("findings")}
      tabIndex={readOnly ? 0 : undefined}
      className={cn(
        "min-h-0 divide-y divide-slate-100 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--dental-ring) print:max-h-none print:overflow-visible",
        readOnly && "@max-4xl:max-h-[clamp(14rem,45dvh,26rem)]",
      )}
    >
      {groups.map(([tooth, group]) => {
        const number = formatToothNumber(tooth, numbering);
        return (
          <li
            key={tooth.fdi}
            onPointerEnter={() => onHover(tooth.fdi)}
            onPointerLeave={() => onHover(null)}
            className={cn(
              "group relative flex break-inside-avoid items-start gap-3 px-4",
              readOnly
                ? "py-2.5"
                : "py-3.5 focus-within:bg-slate-50 hover:bg-slate-50",
            )}
          >
            <span className="flex size-10 shrink-0 items-center justify-center self-center rounded-xl bg-slate-100 text-base font-bold tabular-nums group-hover:bg-(--dental-soft) group-hover:text-(--dental-accent)">
              {number}
            </span>
            <div className="min-w-0 grow text-[13px] [overflow-wrap:anywhere] text-(--dental-secondary)">
              <h5 className="mb-1 text-sm font-semibold text-(--dental-ink)">
                {toothName(tooth)}
              </h5>
              <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5">
                {group.map((row, index) => (
                  <FindingLine
                    key={index}
                    row={row}
                    first={index === 0}
                    tooth={tooth}
                    numbering={numbering}
                    onSelect={
                      readOnly ? undefined : (mark) => onSelect(tooth.fdi, mark)
                    }
                  />
                ))}
              </div>
            </div>
            {!readOnly && (
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 self-center text-slate-400 group-hover:text-(--dental-accent) print:hidden"
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function FindingLine({
  row,
  first,
  tooth,
  numbering,
  onSelect,
}: {
  row: GroupRow;
  first: boolean;
  tooth: Tooth;
  numbering: Numbering;
  onSelect?: (mark?: string) => void;
}) {
  const { t } = useTranslation();
  const { markerName } = useToothLabel(numbering);
  const number = formatToothNumber(tooth, numbering);
  const surfaceName = useSurfaceName();
  const surfaces = rowSurfaces(row);
  const surfaceText = surfaces.map((s) => surfaceName(tooth, s)).join(", ");
  const options = useCrownOptions();
  const mark = rowValue(row, "type");
  const isCrown = mark === "crown";
  const stage = isCrown && rowValue(row, "crown_stage");
  const material = isCrown && rowValue(row, "crown_material");
  const stageName =
    stage && options.crown_stage.find((item) => item.value === stage)?.label;
  const label = stageName || (mark ? markerName(mark) : t("selected"));
  const marker = mark ? (markerById(mark) ?? UNKNOWN_MARKER) : undefined;
  const note = rowValue(row, "note");
  const shade = isCrown && rowValue(row, "shade_notes");
  const materialName =
    material &&
    (options.crown_material.find((item) => item.value === material)?.label ??
      material);
  const content = (
    <span
      className="inline-flex items-center gap-1.5 font-semibold"
      style={{ color: marker?.text ?? "var(--dental-accent)" }}
    >
      <FindingCode marker={marker} />
      {label}
      {surfaceText && (
        <span
          className="rounded px-1.5 py-0.5 text-xs font-bold tracking-wide"
          style={{ backgroundColor: marker?.fill }}
          title={surfaceText}
        >
          {surfaces.join("")}
        </span>
      )}
    </span>
  );
  return (
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1",
        (note || shade) && "w-full",
        !first && "relative",
      )}
    >
      {!onSelect ? (
        content
      ) : (
        <button
          type="button"
          aria-label={`${number} ${label}`}
          aria-description={surfaceText || undefined}
          // The first button covers the tooth row. Subsequent buttons cover
          // only their own finding, including its notes and material.
          className="rounded-md text-left underline-offset-2 after:absolute after:inset-0 hover:underline"
          onClick={() => onSelect(mark)}
        >
          {content}
        </button>
      )}
      {surfaceText && (
        <span
          className={cn("w-full text-xs", onSelect && "hidden print:block")}
        >
          {surfaceText}
        </span>
      )}
      {materialName && <span className="font-medium">· {materialName}</span>}
      {shade && (
        <p className="w-full whitespace-pre-wrap">
          {t("shade_label")} · {shade}
        </p>
      )}
      {note && <p className="w-full whitespace-pre-wrap">{note}</p>}
    </div>
  );
}
