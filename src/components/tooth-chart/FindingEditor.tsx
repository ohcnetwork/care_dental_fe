import { useCrownOptions } from "@/hooks/useCrownOptions";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/cn";
import { rowValue, updateDetail } from "@/lib/group";
import type { GroupRow } from "@/types/host";

const textClass =
  "mt-1.5 block w-full resize-y rounded-md border border-gray-300 bg-white px-2.5 py-2 text-sm font-normal text-gray-900 placeholder:text-gray-500 focus:border-[var(--color-primary-600,#059669)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary-600,#059669)] disabled:bg-gray-100";

/** Write directly into the host row so switching teeth never discards a draft. */
export function FindingEditor({ row }: { row: GroupRow }) {
  const { t } = useTranslation();
  const options = useCrownOptions();
  const isCrown = rowValue(row, "type") === "crown";
  const shade = row.fields.shade_notes;
  return (
    <div className="grid gap-3 text-xs font-medium text-gray-700 @xl:grid-cols-2">
      {isCrown &&
        !row.fields.crown_stage &&
        !row.fields.crown_material &&
        !shade && (
          <p className="text-xs font-normal text-gray-600">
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
              <div className="flex flex-wrap gap-1.5">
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
                        "min-h-9 flex-1 rounded-md border px-2 py-1.5 font-medium disabled:cursor-default disabled:opacity-70",
                        active
                          ? "border-[var(--color-primary-700,#047857)] bg-[var(--color-primary-50,#ecfdf5)] text-[var(--color-primary-800,#065f46)] ring-1 ring-[var(--color-primary-700,#047857)] ring-inset"
                          : "border-gray-300 bg-white hover:border-gray-400",
                      )}
                    >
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
          rows={isCrown ? 2 : 3}
          disabled={row.fields.tooth?.disabled}
          placeholder={t("note_placeholder")}
          value={rowValue(row, "note") ?? ""}
          onChange={(event) => updateDetail(row, "note", event.target.value)}
        />
      </label>
    </div>
  );
}
