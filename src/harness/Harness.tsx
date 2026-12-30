import { useState } from "react";

import { ToothIcon } from "@/components/ToothIcon";
import ToothChartBuilder from "@/components/tooth-chart/ToothChartBuilder";
import ToothChartInput from "@/components/tooth-chart/ToothChartInput";
import { TOOTH_CHART_TYPE } from "@/lib/constants";
import { markerKey, TOOTH_CHART_SCHEMA } from "@/lib/group";
import type {
  GroupInputProps,
  Question,
  QuestionnaireResponse,
} from "@/types/host";

const initialQuestion: Question = {
  id: "harness-question",
  link_id: "dental_chart",
  text: "Dental examination",
  type: "group",
  repeats: true,
  structured_type: TOOTH_CHART_TYPE,
  questions: TOOTH_CHART_SCHEMA.map((field) => ({
    ...field,
    id: `harness-${field.link_id}`,
    link_id: `dental_chart__${field.link_id}`,
    questions: undefined,
  })),
};

const hasFinding = initialQuestion.questions!.some(
  (child) => child.link_id === "dental_chart__finding",
);

function newRow(
  updates: Parameters<GroupInputProps["addRow"]>[0] = {},
): QuestionnaireResponse[] {
  return initialQuestion.questions!.map((question) => ({
    question_id: question.id,
    link_id: question.link_id,
    structured_type: null,
    values: [],
    ...updates[question.link_id.slice(initialQuestion.link_id.length + 2)],
  }));
}

export function Harness() {
  const [question, setQuestion] = useState(initialQuestion);
  const [responses, setResponses] = useState<QuestionnaireResponse[][]>(() =>
    [
      ["16", "caries"],
      ["16", "mobile"],
      ["26", "filled"],
      ["36", "missing"],
      ["11", undefined],
      ["46", "crown"],
    ].map(([tooth, type]) =>
      newRow({
        ...(type === "caries" || type === "filled"
          ? {
              surfaces: {
                values: (type === "caries" ? ["M", "O"] : ["O", "D"]).map(
                  (value) => ({ type: "string", value }),
                ),
              },
            }
          : {}),
        ...(type === "crown"
          ? {
              crown_stage: { values: [{ type: "string", value: "placement" }] },
              crown_material: {
                values: [{ type: "string", value: "ceramic" }],
              },
              shade_notes: {
                values: [
                  { type: "string", value: "A2, matched to adjacent premolar" },
                ],
              },
            }
          : {}),
        tooth: { values: [{ type: "string", value: tooth }] },
        [markerKey(type, hasFinding)]: {
          values: type ? [{ type: "string", value: type }] : [],
        },
      }),
    ),
  );
  const [readOnly, setReadOnly] = useState(false);
  const fieldsFor = (row: QuestionnaireResponse[]) =>
    Object.fromEntries(
      question.questions!.map((child) => [
        child.link_id.slice(question.link_id.length + 2),
        {
          question: child,
          response: row.find(({ question_id }) => question_id === child.id)!,
          disabled: readOnly,
          hidden: false,
          errors: [],
        },
      ]),
    );
  const rows: GroupInputProps["rows"] = responses.map((saved) => ({
    fields: fieldsFor(saved),
    onChange: (updates) =>
      setResponses((current) =>
        current.map((row) =>
          row !== saved
            ? row
            : row.map((response) => ({
                ...response,
                ...updates[response.link_id.slice(question.link_id.length + 2)],
              })),
        ),
      ),
    remove: () =>
      setResponses((current) => current.filter((row) => row !== saved)),
  }));
  const addRow: GroupInputProps["addRow"] = (updates) =>
    setResponses((current) => [...current, newRow(updates)]);

  return (
    <main className="mx-auto max-w-[78rem] space-y-5 px-2 py-5 font-sans text-[#182e43] sm:p-6 lg:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-[14px] bg-[#09675f] text-white shadow-sm">
            <ToothIcon className="size-7" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              {question.text}
            </h1>
            <p className="text-sm text-slate-500">
              Sample chart · Changes reset on reload
            </p>
          </div>
        </div>
        <label className="relative flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-600 print:hidden">
          <input
            className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            type="checkbox"
            checked={readOnly}
            onChange={(event) => setReadOnly(event.target.checked)}
          />
          <span className="h-5 w-9 rounded-full bg-slate-300 p-0.5 transition-colors peer-checked:bg-[#09675f] peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-800 peer-focus-visible:ring-offset-2">
            <span
              className={`block size-4 rounded-full bg-white shadow-sm transition-transform ${readOnly ? "translate-x-4" : ""}`}
            />
          </span>
          Read-only view
        </label>
      </header>
      <ToothChartInput
        question={question}
        fields={fieldsFor(newRow())}
        rows={rows}
        addRow={addRow}
        onChange={() => {}}
        disabled={readOnly}
      />
      <details className="print:hidden">
        <summary className="cursor-pointer text-sm font-medium text-gray-600">
          Questionnaire response
        </summary>
        <div className="my-3">
          <ToothChartBuilder
            question={question}
            onChange={(patch) =>
              setQuestion((current) => ({ ...current, ...patch }))
            }
          />
        </div>
        <pre className="overflow-auto rounded-md bg-gray-900 p-3 text-xs text-gray-100">
          {JSON.stringify(
            { question_id: question.id, values: [], sub_results: responses },
            null,
            2,
          )}
        </pre>
      </details>
    </main>
  );
}
