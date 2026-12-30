import { Check } from "lucide-react";

import { useCrownOptions } from "@/hooks/useCrownOptions";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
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
  const material = row.fields.crown_material;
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
      {isCrown && !material && (
        <p className="text-sm font-normal text-(--dental-secondary)">
          {t("legacy_crown_hint")}
        </p>
      )}
      {isCrown && material && !material.hidden && (
        <fieldset disabled={material.disabled} className="min-w-0">
          <legend className="mb-1.5">
            {t("crown_material")}
            <span className="ms-2 text-xs font-normal text-(--dental-secondary)">
              {t("optional")}
            </span>
          </legend>
          <div className="grid grid-cols-2 gap-1.5">
            {options.map(({ value, label }) => {
              if (
                !material.question.answer_option?.some(
                  (option) => option.value === value,
                )
              )
                return null;
              const active = rowValue(row, "crown_material") === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  title={
                    value === "pfm" ? t("material_pfm_description") : undefined
                  }
                  onClick={() =>
                    updateDetail(row, "crown_material", active ? "" : value)
                  }
                  className={cn(
                    "flex min-h-10 min-w-0 items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-center font-semibold [overflow-wrap:anywhere] disabled:cursor-default disabled:opacity-70",
                    active
                      ? "border-(--dental-ring) bg-(--dental-soft) text-(--dental-accent) ring-1 ring-(--dental-ring) ring-inset"
                      : "border-slate-300 bg-white text-(--dental-secondary) hover:bg-slate-50",
                  )}
                >
                  {active && (
                    <Check
                      className="hidden size-3.5 shrink-0 @min-[305px]:block"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <label>
        {t("notes")}
        <textarea
          className={textClass}
          rows={supportsSurfaces(mark) ? 2 : 3}
          disabled={row.fields.tooth?.disabled}
          placeholder={t("note_placeholder")}
          value={rowValue(row, "note") ?? ""}
          onChange={(event) => updateDetail(row, "note", event.target.value)}
        />
      </label>
    </div>
  );
}
