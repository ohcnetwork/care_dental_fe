import { Check } from "lucide-react";

import { useCrownOptions } from "@/hooks/useCrownOptions";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import {
  rowSurfaces,
  rowValue,
  surfaceOptions,
  updateDetail,
  updateSurfaces,
} from "@/lib/group";
import { supportsSurfaces } from "@/lib/surfaces";
import type { Tooth } from "@/lib/teeth";
import type { GroupRow } from "@/types/host";

import { SurfacePicker } from "./SurfacePicker";

const textClass =
  "mt-1.5 block w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-(--dental-ink) placeholder:text-slate-500 shadow-xs hover:border-slate-400 focus:border-(--dental-ring) focus:outline-none focus:ring-2 focus:ring-(--dental-soft) disabled:bg-slate-100";

/** Write directly into the host row so switching teeth never discards a draft. */
export function FindingEditor({
  row,
  tooth,
  editable,
}: {
  row: GroupRow;
  tooth: Tooth;
  editable: boolean;
}) {
  const { t } = useTranslation();
  const options = useCrownOptions();
  const mark = rowValue(row, "type");
  const isCrown = mark === "crown";
  const field = row.fields.surfaces;
  const surfaces = surfaceOptions(field, tooth.fdi, mark);
  const shade = row.fields.shade_notes;
  return (
    <div className="grid gap-3 text-[13px] font-semibold @2xl:grid-cols-2">
      {supportsSurfaces(mark) &&
        !field?.hidden &&
        (surfaces.length ? (
          <SurfacePicker
            tooth={tooth}
            mark={mark}
            value={rowSurfaces(row)}
            options={surfaces}
            disabled={!editable || field?.disabled}
            onChange={(next) => updateSurfaces(row, next)}
          />
        ) : (
          <p className="text-sm font-normal text-(--dental-secondary)">
            {t("legacy_surface_hint")}
          </p>
        ))}
      {isCrown &&
        !row.fields.crown_stage &&
        !row.fields.crown_material &&
        !shade && (
          <p className="text-sm font-normal text-(--dental-secondary)">
            {t("legacy_crown_hint")}
          </p>
        )}
      {isCrown &&
        (["crown_stage", "crown_material"] as const).map((key) => {
          const field = row.fields[key];
          if (!field || field.hidden) return null;
          return (
            <fieldset key={key} disabled={field.disabled} className="min-w-0">
              <legend className="mb-1.5">{t(key)}</legend>
              <div className="flex gap-1.5">
                {options[key].map(({ value, label, shortLabel }) => {
                  if (
                    !field.question.answer_option?.some(
                      (option) => option.value === value,
                    )
                  )
                    return null;
                  const active = rowValue(row, key) === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      aria-label={label}
                      onClick={() =>
                        updateDetail(row, key, active ? "" : value)
                      }
                      className={cn(
                        "flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-center font-semibold [overflow-wrap:anywhere] disabled:cursor-default disabled:opacity-70",
                        active
                          ? "border-(--dental-ring) bg-(--dental-soft) text-(--dental-accent) ring-1 ring-(--dental-ring) ring-inset"
                          : "border-slate-300 bg-white text-(--dental-secondary) hover:border-(--dental-ring)",
                      )}
                    >
                      {active && (
                        <Check
                          className="hidden size-3.5 shrink-0 @min-[305px]:block"
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                      )}
                      {shortLabel}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      {isCrown && shade && !shade.hidden && (
        <label>
          {t("shade_notes")}
          <textarea
            className={textClass}
            rows={2}
            disabled={shade.disabled}
            placeholder={t("shade_placeholder")}
            value={rowValue(row, "shade_notes") ?? ""}
            onChange={(event) =>
              updateDetail(row, "shade_notes", event.target.value)
            }
          />
        </label>
      )}
      <label>
        {t("notes")}
        <textarea
          className={textClass}
          rows={isCrown || supportsSurfaces(mark) ? 2 : 3}
          disabled={row.fields.tooth?.disabled}
          placeholder={t("note_placeholder")}
          value={rowValue(row, "note") ?? ""}
          onChange={(event) => updateDetail(row, "note", event.target.value)}
        />
      </label>
    </div>
  );
}
