import en from "../../public/locale/en.json";
import type {
  GroupInputProps,
  GroupQuestionDefinition,
  GroupRow,
  QuestionnaireResponse,
} from "../types/host";
import { parseEntries, type ToothChartEntry } from "./chart";
import { MARKERS } from "./markers";
import { TEETH } from "./teeth";

export const CROWN_STAGES = ["preparation", "placement"] as const;
export const CROWN_MATERIALS = ["ceramic", "zirconium", "metal"] as const;

export const TOOTH_CHART_SCHEMA: readonly GroupQuestionDefinition[] = [
  {
    link_id: "tooth",
    text: en.tooth,
    type: "choice",
    required: true,
    answer_option: TEETH.map(({ fdi }) => ({ value: fdi, display: fdi })),
  },
  {
    link_id: "type",
    text: en.finding_type,
    type: "choice",
    answer_option: MARKERS.map(({ id }) => ({
      value: id,
      display: en[`marker_${id}` as keyof typeof en],
    })),
  },
  // CARE evaluates enable_when against the root response on submission.
  // Apply the crown condition within each row in the editor and validator.
  {
    link_id: "crown_stage",
    text: en.crown_stage,
    type: "choice",
    answer_option: CROWN_STAGES.map((value) => ({
      value,
      display: en[`crown_${value}`],
    })),
  },
  {
    link_id: "crown_material",
    text: en.crown_material,
    type: "choice",
    answer_option: CROWN_MATERIALS.map((value) => ({
      value,
      display: en[`material_${value}`],
    })),
  },
  { link_id: "shade_notes", text: en.shade_notes, type: "text" },
];

type Fields = GroupInputProps["fields"];
type DetailKey = "note" | "crown_stage" | "crown_material" | "shade_notes";

export function rowValue(row: GroupRow, key: string): string | undefined {
  const field = row.fields[key === "note" ? "tooth" : key];
  if (!field || field.hidden) return;
  const value =
    key === "note" ? field.response.note : field.response.values[0]?.value;
  return typeof value === "string" ? value : undefined;
}

/** Keep notes on the required answer so older charts and plain selections can use them. */
export function updateDetail(row: GroupRow, key: DetailKey, value: string) {
  if (!rowValue(row, "tooth") || row.fields.tooth?.disabled) return;
  if (key === "note") {
    row.onChange({ tooth: { note: value } });
    return;
  }
  const field = row.fields[key];
  if (
    rowValue(row, "type") !== "crown" ||
    !field ||
    field.hidden ||
    field.disabled
  )
    return;
  if (
    value &&
    field.question.type === "choice" &&
    !field.question.answer_option?.some((option) => option.value === value)
  )
    return;
  row.onChange({ [key]: stringAnswer(value) });
}

export function chartTeeth(fields: Fields) {
  const field = fields.tooth;
  if (!field || field.hidden) return [];
  const options = new Set(
    field.question.answer_option?.map(({ value }) => value),
  );
  return TEETH.filter(({ fdi }) => options.has(fdi));
}

export function chartEntries(rows: readonly GroupRow[]): ToothChartEntry[] {
  return parseEntries(
    rows.map((row) => {
      const type = rowValue(row, "type");
      return { tooth: rowValue(row, "tooth"), marks: type ? [type] : [] };
    }),
  );
}

export function toothIsEditable(
  fields: Fields,
  rows: readonly GroupRow[],
  tooth: string,
  brush = "select",
) {
  const toothField = fields.tooth;
  const typeField = fields.type;
  if (!toothField || toothField.disabled || toothField.hidden) return false;
  if (
    brush !== "select" &&
    (!typeField ||
      typeField.disabled ||
      typeField.hidden ||
      !typeField.question.answer_option?.some(({ value }) => value === brush))
  )
    return false;
  return rows
    .filter((row) => rowValue(row, "tooth") === tooth)
    .every(
      (row) =>
        !row.fields.tooth?.disabled &&
        !row.fields.tooth?.hidden &&
        (!row.fields.type ||
          (!row.fields.type.disabled && !row.fields.type.hidden)),
    );
}

function stringAnswer(value?: string): Partial<QuestionnaireResponse> {
  return { values: value ? [{ type: "string", value }] : [] };
}

/** A plain selection can carry its note into the first finding. Never transfer
 * notes or crown details from a removed finding to a different finding. */
export function updateChartRows(
  fields: Fields,
  rows: readonly GroupRow[],
  next: readonly ToothChartEntry[],
  addRow: GroupInputProps["addRow"],
  previous: readonly ToothChartEntry[] = chartEntries(rows),
) {
  for (const { fdi } of chartTeeth(fields)) {
    if (!toothIsEditable(fields, rows, fdi)) continue;
    const entry = next.find(({ tooth }) => tooth === fdi);
    const before = previous.find(({ tooth }) => tooth === fdi);
    const marks = entry?.marks ?? [];
    const previousMarks = before?.marks ?? [];
    if (
      !!entry === !!before &&
      marks.length === previousMarks.length &&
      marks.every((mark, index) => mark === previousMarks[index])
    )
      continue;
    const desired: (string | undefined)[] = entry
      ? fields.type && entry.marks?.length
        ? entry.marks
        : [undefined]
      : [];
    const current = rows.filter((row) => rowValue(row, "tooth") === fdi);
    const obsolete = current.filter(
      (row) => !desired.includes(rowValue(row, "type")),
    );
    for (const type of desired) {
      if (current.some((row) => rowValue(row, "type") === type)) continue;
      if (type && !fields.type) continue;
      const plainIndex = obsolete.findIndex(
        (row) => row.fields.type && !rowValue(row, "type"),
      );
      if (plainIndex !== -1) {
        const [plain] = obsolete.splice(plainIndex, 1);
        plain.onChange({ type: stringAnswer(type) });
      } else {
        addRow({
          tooth: stringAnswer(fdi),
          ...(fields.type ? { type: stringAnswer(type) } : {}),
        });
      }
    }
    for (const row of obsolete) row.remove();
  }
}
