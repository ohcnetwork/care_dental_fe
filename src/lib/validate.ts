import { getI18n } from "react-i18next";

import en from "../../public/locale/en.json";
import type {
  QuestionValidationError,
  RegisteredGroupDefinition,
} from "../types/host";
import { PLUGIN_SLUG } from "./constants";
import { TOOTH_CHART_SCHEMA } from "./group";
import { supportsSurfaces, surfacesFor } from "./surfaces";
import { toothByFdi } from "./teeth";

export const validateToothChart: NonNullable<
  RegisteredGroupDefinition["validate"]
> = (question, responses, path) => {
  // Validate the finding before its details, regardless of saved child order.
  const children = TOOTH_CHART_SCHEMA.flatMap(({ link_id: key }) => {
    const child = question.questions?.find(
      (saved) => saved.link_id === `${question.link_id}__${key}`,
    );
    return child ? [{ key, child }] : [];
  });
  const seen = new Set<string>();
  return (responses[question.id]?.sub_results ?? []).flatMap(
    (row, rowIndex) => {
      const errors: QuestionValidationError[] = [];
      const values: Record<string, string> = {};
      for (const { key, child } of children) {
        const response = row.find((answer) => answer.question_id === child.id);
        const report = (message: ErrorKey) =>
          errors.push({
            question_id: child.id,
            response_path: [...path, { questionId: question.id, rowIndex }],
            error: translate(message),
          });
        if (
          key === "tooth" &&
          response?.note != null &&
          typeof response.note !== "string"
        )
          report("error_text");
        const answers = response?.values ?? [];
        if (!answers.length) continue; // Required fields are checked by CARE.
        if (key === "surfaces") {
          const tooth = toothByFdi(values.tooth);
          const allowed = new Set<unknown>(
            tooth && supportsSurfaces(values.type)
              ? surfacesFor(tooth).filter((s) =>
                  child.answer_option?.some(({ value }) => value === s),
                )
              : [],
          );
          // Removing accepted options also rejects duplicate surfaces.
          if (!answers.every(({ value }) => allowed.delete(value)))
            report("error_surfaces");
          continue;
        }
        const value = answers[0].value;
        const choice = child.type === "choice";
        if (
          answers.length !== 1 ||
          typeof value !== "string" ||
          (choice &&
            !child.answer_option?.some((option) => option.value === value))
        ) {
          report(choice ? "error_choice" : "error_text");
        } else if (key === "finding") {
          if (values.type) report("error_conflicting_markers");
          else values.type = value;
        } else if (
          key !== "tooth" &&
          key !== "type" &&
          values.type !== "crown"
        ) {
          report("error_crown_only");
        } else values[key] = value;
      }
      const identity = JSON.stringify([values.tooth, values.type]);
      if (!errors.length && values.tooth) {
        if (seen.has(identity))
          errors.push({
            question_id: question.id,
            response_path: path,
            error: translate("error_duplicate_finding"),
          });
        seen.add(identity);
      }
      return errors;
    },
  );
};

type ErrorKey =
  | "error_choice"
  | "error_conflicting_markers"
  | "error_duplicate_finding"
  | "error_crown_only"
  | "error_surfaces"
  | "error_text";

function translate(key: ErrorKey): string {
  return (
    getI18n()?.t(key, { ns: PLUGIN_SLUG, defaultValue: en[key] }) || en[key]
  );
}
