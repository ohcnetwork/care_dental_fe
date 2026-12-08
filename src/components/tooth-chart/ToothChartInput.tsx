import { Eraser } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { useTranslation } from "@/hooks/useTranslation";
import {
  inferDentition,
  removeMark,
  removeTooth,
  type Brush,
  type DentitionView,
  type ToothChartEntry,
} from "@/lib/chart";
import { NUMBERING_STORAGE_KEY } from "@/lib/constants";
import {
  chartEntries,
  chartTeeth,
  updateChartRows,
  toothIsEditable,
} from "@/lib/group";
import { PLUG_ROOT_CLASS } from "@/lib/plug-root";
import type { Numbering } from "@/lib/teeth";
import { cn } from "@/lib/utils";
import "@/style/index.css";
import type { GroupInputProps } from "@/types/host";

import { BrushBar } from "./BrushBar";
import { ChartSummary } from "./ChartSummary";
import { Segmented } from "./Segmented";
import { ToothChart } from "./ToothChart";

function readNumbering(): Numbering {
  try {
    return localStorage.getItem(NUMBERING_STORAGE_KEY) === "universal"
      ? "universal"
      : "fdi";
  } catch {
    return "fdi";
  }
}

function useNumberingPreference(): [Numbering, (next: Numbering) => void] {
  const [numbering, setNumbering] = useState<Numbering>(readNumbering);
  const update = (next: Numbering) => {
    setNumbering(next);
    try {
      localStorage.setItem(NUMBERING_STORAGE_KEY, next);
    } catch {
      // A blocked storage only loses the preference for next time.
    }
  };
  return [numbering, update];
}

/** The chart renders ordinary answers from the registered group's children. */
export default function ToothChartInput({
  fields,
  rows,
  addRow,
  disabled,
}: GroupInputProps) {
  const { t } = useTranslation();
  const entries = useMemo(() => chartEntries(rows), [rows]);
  const lastCommit = useRef(entries);
  lastCommit.current = entries;
  const teeth = useMemo(() => chartTeeth(fields), [fields]);
  const readOnly = disabled || teeth.length === 0;
  const [brush, setBrush] = useState<Brush>("select");
  const [numbering, setNumbering] = useNumberingPreference();
  const [hovered, setHovered] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // The rows on screen: whatever the viewer picked, widened to whatever
  // the recorded teeth need — a primary tooth can never be hidden.
  const inferred = inferDentition(entries);
  const [view, setView] = useState<DentitionView>(inferred ?? "permanent");
  const showPermanent =
    view !== "primary" || inferred === "permanent" || inferred === "mixed";
  const showPrimary =
    view !== "permanent" || inferred === "primary" || inferred === "mixed";

  useEffect(() => {
    if (!confirmClear) return;
    const timer = window.setTimeout(() => setConfirmClear(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  const commit = (next: ToothChartEntry[]) => {
    if (disabled) return;
    const previous = lastCommit.current;
    lastCommit.current = next;
    updateChartRows(fields, rows, next, addRow, previous);
  };

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of entries) {
      for (const mark of entry.marks ?? []) {
        map.set(mark, (map.get(mark) ?? 0) + 1);
      }
    }
    return map;
  }, [entries]);

  const numberingControl = (
    <Segmented
      size={readOnly ? "xs" : "sm"}
      aria-label={t("numbering")}
      value={numbering}
      onChange={setNumbering}
      options={[
        { value: "fdi", label: t("numbering_fdi") },
        { value: "universal", label: t("numbering_universal") },
      ]}
    />
  );

  return (
    // `PLUG_ROOT_CLASS` is the scope the production stylesheet is nested
    // under (scripts/postcss-scope-plugin.ts) — every element the chart
    // renders lives below this root, so the plugin's utilities can never
    // touch the host page.
    <Card
      className={cn(PLUG_ROOT_CLASS, "space-y-3", readOnly ? "p-2" : "p-3")}
    >
      {readOnly ? (
        <div className="flex justify-end">{numberingControl}</div>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <BrushBar brush={brush} onChange={setBrush} counts={counts} />
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              aria-label={t("dentition")}
              value={view}
              onChange={setView}
              options={[
                { value: "permanent", label: t("dentition_permanent") },
                { value: "mixed", label: t("dentition_mixed") },
                { value: "primary", label: t("dentition_primary") },
              ]}
            />
            {numberingControl}
            {entries.length > 0 && (
              <Button
                type="button"
                variant={confirmClear ? "destructive" : "outline"}
                size="xs"
                onClick={() => {
                  if (!confirmClear) {
                    setConfirmClear(true);
                    return;
                  }
                  setConfirmClear(false);
                  commit([]);
                }}
                onBlur={() => setConfirmClear(false)}
                className="h-7 px-2"
              >
                <Eraser aria-hidden="true" className="size-3.5" />
                {confirmClear
                  ? `${t("clear_all")} · ${t("teeth_count", { count: entries.length })}?`
                  : t("clear_all")}
              </Button>
            )}
          </div>
        </div>
      )}

      <div
        className={cn(
          "bg-muted-background rounded-md",
          readOnly && "bg-muted-background/60",
        )}
      >
        <ToothChart
          entries={entries}
          teeth={teeth}
          isEditable={(tooth) => toothIsEditable(fields, rows, tooth, brush)}
          brush={brush}
          numbering={numbering}
          showPermanent={showPermanent}
          showPrimary={showPrimary}
          readOnly={readOnly}
          hovered={hovered}
          onHover={setHovered}
          onChange={commit}
        />
      </div>

      <ChartSummary
        entries={entries}
        numbering={numbering}
        readOnly={readOnly}
        onHover={setHovered}
        isEditable={(tooth) => toothIsEditable(fields, rows, tooth)}
        onRemoveMark={(tooth, mark) => commit(removeMark(entries, tooth, mark))}
        onRemoveTooth={(tooth) => commit(removeTooth(entries, tooth))}
      />
    </Card>
  );
}
