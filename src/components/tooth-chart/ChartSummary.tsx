import { X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import { summarize, type ToothChartEntry } from "@/lib/chart";
import { UNKNOWN_MARKER, markerById } from "@/lib/markers";
import { formatToothNumber, toothByFdi, type Numbering } from "@/lib/teeth";
import { cn } from "@/lib/utils";

interface ChartSummaryProps {
  entries: readonly ToothChartEntry[];
  numbering: Numbering;
  readOnly: boolean;
  isEditable: (tooth: string) => boolean;
  onHover: (tooth: string | null) => void;
  onRemoveMark: (tooth: string, mark: string) => void;
  onRemoveTooth: (tooth: string) => void;
}

/**
 * The chart read out as text: one line per finding in legend order, each
 * tooth a chip that can be removed on its own; plain selections last. This
 * is also what the answer looks like wherever the chart is shown read-only
 * — the numbers are the record, the drawing is the aid.
 */
export function ChartSummary({
  entries,
  numbering,
  readOnly,
  isEditable,
  onHover,
  onRemoveMark,
  onRemoveTooth,
}: ChartSummaryProps) {
  const { t } = useTranslation();
  const { markerName, toothName } = useToothLabel(numbering);
  const groups = summarize(entries);

  if (groups.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        {readOnly ? "—" : t("no_teeth_marked")}
      </p>
    );
  }

  return (
    <ul className="space-y-1.5">
      {groups.map((group) => {
        const marker = group.mark
          ? (markerById(group.mark) ?? UNKNOWN_MARKER)
          : undefined;
        const label = group.mark ? markerName(group.mark) : t("selected");
        return (
          <li
            key={group.mark ?? "__selected"}
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"
          >
            <span className="text-foreground inline-flex min-w-24 items-center gap-1.5 font-medium">
              <span
                aria-hidden="true"
                className={cn(
                  "size-2.5 shrink-0 rounded-full",
                  !marker && "bg-primary-600",
                )}
                style={marker && { backgroundColor: marker.stroke }}
              />
              {label}
              <span className="text-muted-foreground font-normal">
                {t("teeth_count", { count: group.teeth.length })}
              </span>
            </span>
            <span className="flex flex-wrap gap-1">
              {group.teeth.map((code) => {
                const tooth = toothByFdi(code);
                if (!tooth) return null;
                const number = formatToothNumber(tooth, numbering);
                const removeLabel = group.mark
                  ? t("remove_mark_from_tooth", { mark: label, tooth: number })
                  : t("remove_tooth", { tooth: number });
                return (
                  <Badge
                    key={code}
                    variant="outline"
                    size="sm"
                    title={toothName(tooth)}
                    onPointerEnter={() => onHover(code)}
                    onPointerLeave={() => onHover(null)}
                    className={cn(
                      "bg-background h-6 gap-0.5 overflow-visible ps-1.5 tabular-nums",
                      readOnly ? "pe-1.5" : "pe-0.5",
                      !marker && "border-primary-600",
                    )}
                    style={marker && { borderColor: marker.stroke }}
                  >
                    {number}
                    {!readOnly && isEditable(code) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={removeLabel}
                        onClick={() =>
                          group.mark
                            ? onRemoveMark(code, group.mark)
                            : onRemoveTooth(code)
                        }
                        className="text-muted-foreground size-5"
                      >
                        <X aria-hidden="true" className="size-3" />
                      </Button>
                    )}
                  </Badge>
                );
              })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
