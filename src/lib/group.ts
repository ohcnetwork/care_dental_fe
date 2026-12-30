import en from "../../public/locale/en.json";
import type {
  GroupField,
  GroupInputProps,
  GroupQuestionDefinition,
  GroupRow,
  QuestionnaireResponse,
} from "../types/host";
import { parseEntries, type ToothChartEntry } from "./chart";
import { MARKERS } from "./markers";
import {
  SURFACES,
  supportsSurfaces,
  surfacesFor,
  type Surface,
} from "./surfaces";
import { TEETH, toothByFdi } from "./teeth";
import { DENTAL_LOINC } from "./terminology";

export const CROWN_STAGES = ["preparation", "placement"] as const;
export const CROWN_MATERIALS = ["ceramic", "zirconium", "metal"] as const;

// CARE matches saved choice fields by the complete option list. Keep the
// original "type" options so historical charts still bind after an upgrade.
const markerOptions = MARKERS.map(({ id }) => ({
  value: id,
  display: en[`marker_${id}` as keyof typeof en],
}));
const physicalFindings = new Set([
  "caries",
  "filled",
  "missing",
  "fractured",
  "mobile",
]);

export const TOOTH_CHART_SCHEMA: readonly GroupQuestionDefinition[] = [
  {
    link_id: "tooth",
    text: en.tooth,
    code: DENTAL_LOINC.tooth,
    type: "choice",
    required: true,
    answer_option: TEETH.map(({ fdi }) => ({
      value: fdi,
      display: fdi,
    })),
  },
  {
    link_id: "type",
    text: en.finding_type,
    type: "choice",
    answer_option: markerOptions,
  },
  // CARE evaluates enable_when against the root response on submission.
  // Apply finding-specific conditions within each row in the editor and validator.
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
    code: DENTAL_LOINC.crown_material,
    type: "choice",
    answer_option: CROWN_MATERIALS.map((value) => ({
      value,
      display: en[`material_${value}`],
    })),
  },
  { link_id: "shade_notes", text: en.shade_notes, type: "text" },
  {
    link_id: "finding",
    text: en.physical_finding,
    code: DENTAL_LOINC.finding,
    type: "choice",
    answer_option: markerOptions.filter(({ value }) =>
      physicalFindings.has(value),
    ),
  },
  {
    link_id: "surfaces",
    code: DENTAL_LOINC.surfaces,
    text: en.surfaces,
    type: "choice",
    repeats: true,
    answer_option: SURFACES.map((value) => ({
      value,
      display:
        value === "B" || value === "L"
          ? en[`surface_${value}_option`]
          : en[`surface_${value}`],
    })),
  },
];

type Fields = GroupInputProps["fields"];
type DetailKey = "note" | "crown_stage" | "crown_material" | "shade_notes";

/** Use the coded field only for observed findings on forms that include it.
 * A row always writes a single marker, never a second copy of the same value. */
export function markerKey(mark: string | undefined, hasFinding: boolean) {
  return hasFinding && mark && physicalFindings.has(mark) ? "finding" : "type";
}

export function availableMarkers(fields: Fields) {
  const legacy = fields.type;
  if (!legacy || legacy.disabled || legacy.hidden) return [];
  const observed = fields.finding;
  const markers =
    legacy.question.answer_option?.map(({ value }) => value) ?? [];
  if (!observed) return markers;
  return markers.filter(
    (mark) =>
      !physicalFindings.has(mark) ||
      (!observed.hidden &&
        !observed.disabled &&
        observed.question.answer_option?.some(({ value }) => value === mark)),
  );
}

export function rowValue(row: GroupRow, key: string): string | undefined {
  if (key === "type" && row.fields.finding?.response.values.length)
    return rowValue(row, "finding");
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

export interface SurfaceUpdate {
  tooth: string;
  mark: string;
  surfaces: readonly Surface[];
}

export function surfaceOptions(
  field: GroupField | null | undefined,
  fdi?: string,
  mark?: string,
): Surface[] {
  const tooth = fdi && toothByFdi(fdi);
  if (
    !tooth ||
    !supportsSurfaces(mark) ||
    !field ||
    field.hidden ||
    field.question.type !== "choice" ||
    !field.question.repeats
  )
    return [];
  return surfacesFor(tooth).filter((surface) =>
    field.question.answer_option?.some(({ value }) => value === surface),
  );
}

/** Only explicit surfaces on this finding count, regardless of other rows. */
export function rowSurfaces(row: GroupRow): Surface[] {
  const field = row.fields.surfaces;
  const options = surfaceOptions(
    field,
    rowValue(row, "tooth"),
    rowValue(row, "type"),
  );
  return options.filter((surface) =>
    field?.response.values.some(({ value }) => value === surface),
  );
}

function surfaceAnswer(
  field: GroupField | null,
  { tooth, mark, surfaces }: SurfaceUpdate,
) {
  const options = surfaceOptions(field, tooth, mark);
  if (
    field?.disabled ||
    !options.length ||
    surfaces.some((s) => !options.includes(s))
  )
    return;
  return {
    values: options
      .filter((s) => surfaces.includes(s))
      .map((value) => ({ type: "string", value })),
  };
}

export function updateSurfaces(
  row: GroupRow,
  surfaces: readonly Surface[],
): void {
  const tooth = rowValue(row, "tooth");
  const mark = rowValue(row, "type");
  if (
    !tooth ||
    !mark ||
    row.fields.tooth?.disabled ||
    row.fields.type?.disabled ||
    row.fields.finding?.disabled
  )
    return;
  const answer = surfaceAnswer(row.fields.surfaces, { tooth, mark, surfaces });
  if (answer) row.onChange({ surfaces: answer });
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
  if (!toothField || toothField.disabled || toothField.hidden) return false;
  if (brush !== "select" && !availableMarkers(fields).includes(brush))
    return false;
  return rows
    .filter((row) => rowValue(row, "tooth") === tooth)
    .every(
      (row) =>
        !row.fields.tooth?.disabled &&
        !row.fields.tooth?.hidden &&
        !row.fields.type?.disabled &&
        !row.fields.type?.hidden &&
        !row.fields.finding?.disabled &&
        !row.fields.finding?.hidden,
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
  detail?: SurfaceUpdate,
) {
  const available = availableMarkers(fields);
  for (const { fdi } of chartTeeth(fields)) {
    const entry = next.find(({ tooth }) => tooth === fdi);
    const before = previous.find(({ tooth }) => tooth === fdi);
    const marks = entry?.marks ?? [];
    const previousMarks = before?.marks ?? [];
    const surfaceEdit =
      detail?.tooth === fdi && marks.includes(detail.mark) ? detail : undefined;
    if (!toothIsEditable(fields, rows, fdi, surfaceEdit?.mark)) continue;
    if (
      !surfaceEdit &&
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
    if (
      desired.some(
        (mark) =>
          mark && !previousMarks.includes(mark) && !available.includes(mark),
      )
    )
      continue;
    const current = rows.filter((row) => rowValue(row, "tooth") === fdi);
    const obsolete = current.filter(
      (row) => !desired.includes(rowValue(row, "type")),
    );
    for (const type of desired) {
      const existing = current.find((row) => rowValue(row, "type") === type);
      if (existing) {
        if (surfaceEdit && type === surfaceEdit.mark)
          updateSurfaces(existing, surfaceEdit.surfaces);
        continue;
      }
      const plainIndex = obsolete.findIndex(
        (row) => row.fields.type && !rowValue(row, "type"),
      );
      const plain =
        plainIndex === -1 ? undefined : obsolete.splice(plainIndex, 1)[0];
      const patch: Parameters<GroupRow["onChange"]>[0] = fields.type
        ? {
            [markerKey(type, !!(plain?.fields ?? fields).finding)]:
              stringAnswer(type),
          }
        : {};
      if (surfaceEdit && type === surfaceEdit.mark) {
        const answer = surfaceAnswer(
          (plain?.fields ?? fields).surfaces,
          surfaceEdit,
        );
        if (!answer) continue;
        patch.surfaces = answer;
      }
      if (plain) plain.onChange(patch);
      else addRow({ tooth: stringAnswer(fdi), ...patch });
    }
    for (const row of obsolete) row.remove();
  }
}
