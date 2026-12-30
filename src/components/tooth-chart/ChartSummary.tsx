import { ChevronRight } from "lucide-react";

import { ToothIcon } from "@/components/ToothIcon";
import { useCrownOptions } from "@/hooks/useCrownOptions";
import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import { rowValue } from "@/lib/group";
import { UNKNOWN_MARKER, markerById } from "@/lib/markers";
import { formatToothNumber, toothByFdi, type Numbering } from "@/lib/teeth";
import type { GroupRow } from "@/types/host";

interface ChartSummaryProps {
  rows: readonly GroupRow[];
  numbering: Numbering;
  readOnly: boolean;
  onHover: (tooth: string | null) => void;
  onSelect: (tooth: string, mark?: string) => void;
}

export function ChartSummary({
  rows,
  numbering,
  readOnly,
  onHover,
  onSelect,
}: ChartSummaryProps) {
  const { t } = useTranslation();
  const { markerName, toothName } = useToothLabel(numbering);
  const options = useCrownOptions();
  const findings = rows
    .flatMap((row) => {
      const code = rowValue(row, "tooth");
      const tooth = code && toothByFdi(code);
      return tooth ? [{ row, tooth, mark: rowValue(row, "type") }] : [];
    })
    .sort((a, b) =>
      formatToothNumber(a.tooth, numbering).localeCompare(
        formatToothNumber(b.tooth, numbering),
        undefined,
        { numeric: true },
      ),
    );

  if (!findings.length)
    return (
      <div className="flex grow flex-col items-center justify-center gap-2 px-6 py-10 text-center">
        <ToothIcon className="size-8 text-gray-400" />
        <p className="text-sm font-medium text-gray-800">
          {t("no_teeth_marked")}
        </p>
        {!readOnly && (
          <p className="max-w-60 text-sm text-gray-500">{t("empty_hint")}</p>
        )}
      </div>
    );

  return (
    <ul
      className={cn(
        "divide-y divide-gray-100 print:max-h-none print:overflow-visible",
        !readOnly && "overflow-y-auto",
      )}
    >
      {findings.map(({ row, tooth, mark }, index) => {
        const number = formatToothNumber(tooth, numbering);
        const isCrown = mark === "crown";
        const stage = isCrown && rowValue(row, "crown_stage");
        const material = isCrown && rowValue(row, "crown_material");
        const stageName =
          stage &&
          options.crown_stage.find((item) => item.value === stage)?.label;
        const label = stageName || (mark ? markerName(mark) : t("selected"));
        const marker = mark ? (markerById(mark) ?? UNKNOWN_MARKER) : undefined;
        const note = rowValue(row, "note");
        const shade = mark === "crown" && rowValue(row, "shade_notes");
        const materialName =
          material &&
          (options.crown_material.find((item) => item.value === material)
            ?.label ??
            material);
        const content = (
          <>
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-md bg-gray-100 text-sm font-semibold tabular-nums"
              title={toothName(tooth)}
            >
              {number}
            </span>
            <span className="min-w-0 grow space-y-1 text-xs [overflow-wrap:anywhere] text-gray-600">
              <span className="flex items-center gap-2 text-sm font-medium text-gray-900">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      marker?.stroke ?? "var(--color-primary-600, #059669)",
                  }}
                />
                {label}
              </span>
              {materialName && (
                <span className="block font-medium">{materialName}</span>
              )}
              {shade && (
                <span className="block whitespace-pre-wrap">
                  {t("shade_notes")} · {shade}
                </span>
              )}
              {note && (
                <span className="block whitespace-pre-wrap">{note}</span>
              )}
            </span>
          </>
        );
        return (
          <li
            key={index}
            onPointerEnter={() => onHover(tooth.fdi)}
            onPointerLeave={() => onHover(null)}
            className="break-inside-avoid"
          >
            {readOnly ? (
              <div className="flex items-center gap-3 px-4 py-2">{content}</div>
            ) : (
              <button
                type="button"
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 focus-visible:outline-offset-[-2px]"
                onClick={() => onSelect(tooth.fdi, mark)}
              >
                {content}
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-gray-400 print:hidden"
                />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
