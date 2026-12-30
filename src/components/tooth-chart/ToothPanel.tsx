import { Check, ChevronLeft, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

import { useToothLabel } from "@/hooks/useToothLabel";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import { rowValue } from "@/lib/group";
import { MARKERS, markerById, UNKNOWN_MARKER } from "@/lib/markers";
import { formatToothNumber, type Numbering, type Tooth } from "@/lib/teeth";
import type { GroupRow } from "@/types/host";

import { ConfirmButton } from "./ConfirmButton";
import { FindingCode } from "./FindingCode";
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
  const { markerName, quadrantName } = useToothLabel(numbering);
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
      <div className="flex items-center gap-3 border-b border-(--dental-line) bg-(--dental-soft) px-4 py-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--dental-accent) text-lg font-bold text-white tabular-nums">
          {number}
        </span>
        <h4 aria-live="polite" className="grow text-base leading-5 font-bold">
          {t(tooth.nameKey as never)}
          <span className="mt-0.5 block text-[13px] leading-[18px] font-medium text-(--dental-secondary)">
            {quadrantName(tooth)} ·{" "}
            {t(
              tooth.dentition === "primary"
                ? "dentition_primary"
                : "dentition_permanent",
            )}
          </span>
        </h4>
        <button
          type="button"
          className="rounded-lg p-2 text-(--dental-secondary) hover:bg-white"
          aria-label={t("all_findings")}
          title={t("all_findings")}
          onClick={onClose}
        >
          <X aria-hidden="true" className="size-[18px]" />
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
                  className="inline-flex items-center gap-1 rounded p-1 text-xs font-medium text-(--dental-secondary) hover:bg-slate-100"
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
                  className="flex min-h-12 items-center gap-2 rounded-lg border border-(--dental-line) p-2 text-left text-[13px] leading-4 font-semibold transition-colors hover:border-(--dental-ring) hover:bg-slate-50"
                  onClick={() => {
                    setAdding(false);
                    onAdd(marker.id);
                  }}
                >
                  <FindingCode marker={marker} />
                  {markerName(marker.id)}
                </button>
              ))}
            </div>
            {!row && (
              <button
                type="button"
                onClick={() => onAdd("select")}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-2 py-2.5 text-[13px] font-semibold text-(--dental-secondary) hover:bg-slate-50"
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
                const marker = id
                  ? (markerById(id) ?? UNKNOWN_MARKER)
                  : undefined;
                return (
                  <button
                    key={id ?? "select"}
                    type="button"
                    aria-pressed={row === item}
                    onClick={() => onSelect(id)}
                    className={cn(
                      "flex min-h-9 items-center gap-1.5 rounded-lg border pr-2.5 pl-1.5 text-sm font-semibold",
                      row === item
                        ? "border-slate-300 shadow-xs"
                        : "border-transparent text-(--dental-secondary) hover:bg-slate-50",
                    )}
                    style={
                      row === item
                        ? { borderColor: marker?.stroke, color: marker?.text }
                        : undefined
                    }
                  >
                    <FindingCode marker={marker} />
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
                  className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-lg px-1.5 text-[13px] font-semibold text-(--dental-accent) hover:bg-(--dental-soft)"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {t("add_finding")}
                </button>
              )}
            </div>
            <fieldset disabled={!editable} className="min-w-0">
              <FindingEditor row={row} />
            </fieldset>
            <div className="flex items-center justify-between gap-2 border-t border-(--dental-line) pt-3">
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
                className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-(--dental-accent) px-5 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-110"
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
