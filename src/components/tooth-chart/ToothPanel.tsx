import { Check, ChevronLeft, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import { rowValue } from "@/lib/group";
import { MARKERS, markerById } from "@/lib/markers";
import { formatToothNumber, type Numbering, type Tooth } from "@/lib/teeth";
import type { GroupRow } from "@/types/host";

import { ConfirmButton } from "./ConfirmButton";
import { FindingEditor } from "./FindingEditor";

interface ToothPanelProps {
  tooth: Tooth;
  rows: GroupRow[];
  mark?: string;
  numbering: Numbering;
  available: string[];
  editable: boolean;
  onAdd: (mark: string) => void;
  onSelect: (mark?: string) => void;
  onRemove: (mark?: string) => void;
  onClose: () => void;
}

export function ToothPanel({
  tooth,
  rows,
  mark,
  numbering,
  available,
  editable,
  onAdd,
  onSelect,
  onRemove,
  onClose,
}: ToothPanelProps) {
  const { t } = useTranslation();
  const { markerName, toothName } = useToothLabel(numbering);
  const number = formatToothNumber(tooth, numbering);
  const [adding, setAdding] = useState(false);
  const row = rows.find((item) => rowValue(item, "type") === mark) ?? rows[0];
  const current = row && rowValue(row, "type");
  const markers = MARKERS.filter(
    (item) =>
      available.includes(item.id) &&
      !rows.some((other) => rowValue(other, "type") === item.id),
  );
  const removeLabel = current
    ? t("remove_mark_from_tooth", { mark: markerName(current), tooth: number })
    : t("remove_tooth", { tooth: number });

  return (
    <section
      aria-label={t("tooth_number", { number })}
      className="@container print:hidden"
    >
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary-100,#d1fae5)] text-base font-semibold text-[var(--color-primary-800,#065f46)] tabular-nums">
          {number}
        </span>
        <h4 aria-live="polite" className="grow text-sm font-semibold">
          {toothName(tooth)}
        </h4>
        <button
          type="button"
          className="rounded-md p-2 text-gray-500 hover:bg-gray-100"
          aria-label={t("all_findings")}
          title={t("all_findings")}
          onClick={onClose}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="space-y-4 p-4">
        {adding || !row ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <h5 className="text-sm font-semibold">{t("add_finding")}</h5>
              {row && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded p-1 text-xs font-medium text-gray-600 hover:bg-gray-100"
                  onClick={() => setAdding(false)}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                  {t("back")}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 @xl:grid-cols-4">
              {markers.map((marker) => (
                <button
                  type="button"
                  key={marker.id}
                  className="flex min-h-12 items-center gap-2 rounded-lg border border-gray-200 p-2 text-left text-xs font-medium hover:border-gray-400 hover:bg-gray-50"
                  onClick={() => {
                    setAdding(false);
                    onAdd(marker.id);
                  }}
                >
                  <span
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-md font-semibold"
                    style={{ color: marker.text, backgroundColor: marker.fill }}
                    aria-hidden="true"
                  >
                    {marker.short}
                  </span>
                  {markerName(marker.id)}
                </button>
              ))}
            </div>
            {!row && (
              <button
                type="button"
                onClick={() => onAdd("select")}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-gray-300 px-2 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                <Plus className="size-4" aria-hidden="true" />
                {t("mark_only")}
              </button>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {rows.map((item) => {
                const id = rowValue(item, "type");
                const marker = id && markerById(id);
                return (
                  <button
                    key={id ?? "select"}
                    type="button"
                    aria-pressed={row === item}
                    onClick={() => {
                      onSelect(id);
                    }}
                    className={cn(
                      "flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold",
                      row === item
                        ? "border-gray-300 bg-gray-100 text-gray-900"
                        : "border-transparent text-gray-600 hover:bg-gray-50",
                    )}
                  >
                    {marker && (
                      <span
                        aria-hidden="true"
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: marker.stroke }}
                      />
                    )}
                    {id ? markerName(id) : t("selected")}
                  </button>
                );
              })}
              {!!markers.length && editable && (
                <button
                  type="button"
                  onClick={() => {
                    setAdding(true);
                  }}
                  className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-[var(--color-primary-800,#065f46)] hover:bg-gray-100"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {t("add_finding")}
                </button>
              )}
            </div>
            <fieldset disabled={!editable} className="min-w-0">
              <FindingEditor row={row} />
            </fieldset>
            <div className="flex items-center justify-between gap-2">
              {editable && (
                <ConfirmButton
                  key={current ?? "select"}
                  description={removeLabel}
                  confirmation={t("confirm_remove")}
                  onConfirm={() => onRemove(current)}
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  {t("remove")}
                </ConfirmButton>
              )}
              <button
                type="button"
                onClick={onClose}
                className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-md bg-[var(--color-primary-800,#065f46)] px-3 py-2 text-xs font-medium text-white hover:brightness-110"
              >
                <Check aria-hidden="true" className="size-4" />
                {t("done")}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
