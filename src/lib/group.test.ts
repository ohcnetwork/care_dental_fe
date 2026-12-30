import assert from "node:assert/strict";
import { test } from "node:test";

import type {
  GroupInputProps,
  GroupRow,
  QuestionnaireResponse,
} from "../types/host";
import {
  TOOTH_CHART_SCHEMA,
  chartEntries,
  chartTeeth,
  rowSurfaces,
  rowValue,
  surfaceOptions,
  toothIsEditable,
  updateChartRows,
  updateDetail,
  updateSurfaces,
} from "./group";

type Updates = Record<string, Partial<QuestionnaireResponse>>;
function fieldsFor(): GroupInputProps["fields"] {
  return Object.fromEntries(
    TOOTH_CHART_SCHEMA.map((definition) => {
      const key = definition.link_id;
      return [
        key,
        {
          question: { ...definition, id: key, questions: undefined },
          response: {
            question_id: key,
            link_id: key,
            structured_type: null,
            values: [],
          },
          disabled: false,
          hidden: false,
          errors: [],
        },
      ];
    }),
  );
}
function harness(initial: [string, string?][]) {
  let rows: GroupRow[] = [];
  const addRow = (updates: Updates = {}) => {
    const row: GroupRow = {
      fields: fieldsFor(),
      onChange: (patches) => {
        for (const [key, patch] of Object.entries(patches)) {
          const field = row.fields[key];
          if (field) field.response = { ...field.response, ...patch };
        }
      },
      remove: () => {
        rows = rows.filter((current) => current !== row);
      },
    };
    row.onChange(updates);
    rows.push(row);
  };
  for (const [tooth, type] of initial)
    addRow({
      tooth: { values: [{ type: "string", value: tooth }] },
      type: { values: type ? [{ type: "string", value: type }] : [] },
    });
  return {
    get rows() {
      return rows;
    },
    addRow,
  };
}

test("the original tooth and finding choices remain compatible when adding crown fields", () => {
  assert.deepEqual(
    TOOTH_CHART_SCHEMA.map(({ link_id, type }) => [link_id, type]),
    [
      ["tooth", "choice"],
      ["type", "choice"],
      ["crown_stage", "choice"],
      ["crown_material", "choice"],
      ["shade_notes", "text"],
      ["finding", "choice"],
      ["surfaces", "choice"],
    ],
  );
  assert.ok(
    TOOTH_CHART_SCHEMA.every(
      (field) =>
        !!field.repeats === (field.link_id === "surfaces") &&
        !!field.required === (field.link_id === "tooth"),
    ),
  );
  const fields = fieldsFor();
  assert.equal(chartTeeth(fields).length, 52);
  const options = (key: string) =>
    fields[key]?.question.answer_option?.map(({ value }) => value);
  assert.deepEqual(options("type"), [
    "caries",
    "filled",
    "missing",
    "crown",
    "rct",
    "fractured",
    "mobile",
    "extract",
  ]);
  assert.deepEqual(options("crown_stage"), ["preparation", "placement"]);
  assert.deepEqual(options("surfaces"), ["M", "O", "I", "D", "B", "L"]);
  assert.deepEqual(options("crown_material"), [
    "ceramic",
    "zirconium",
    "metal",
  ]);
});

test("surfaces stay with a single finding and can be cleared without affecting its note", () => {
  const [caries, filled] = harness([
    ["16", "caries"],
    ["16", "filled"],
  ]).rows;
  assert.deepEqual(rowSurfaces(caries), []);
  updateDetail(caries, "note", "Review");
  updateSurfaces(caries, ["D", "O", "M", "D"]);
  updateSurfaces(filled, ["B"]);
  assert.deepEqual(caries.fields.surfaces!.response.values, [
    { type: "string", value: "M" },
    { type: "string", value: "O" },
    { type: "string", value: "D" },
  ]);
  assert.deepEqual(rowSurfaces(caries), ["M", "O", "D"]);
  updateSurfaces(caries, []);
  assert.deepEqual(caries.fields.surfaces!.response.values, []);
  assert.equal(rowValue(caries, "note"), "Review");
  assert.deepEqual(rowSurfaces(filled), ["B"]);
});

test("surface choices honor the saved schema, anatomy and field permissions", () => {
  const [row, crown] = harness([
    ["51", "filled"],
    ["26", "crown"],
  ]).rows;
  const field = row.fields.surfaces!;
  field.question.answer_option = [
    { value: "M" },
    { value: "I" },
    { value: "O" },
  ];
  assert.deepEqual(surfaceOptions(field, "51", "filled"), ["M", "I"]);
  updateSurfaces(row, ["I"]);
  row.onChange = crown.onChange = () => assert.fail("unexpected write");
  updateSurfaces(crown, ["O"]);
  updateSurfaces(row, ["O"]);
  updateSurfaces(row, ["D"]);
  field.disabled = true;
  updateSurfaces(row, []);
  assert.deepEqual(rowSurfaces(row), ["I"]);
  field.disabled = false;
  field.hidden = true;
  updateSurfaces(row, ["M"]);
  assert.deepEqual(rowSurfaces(row), []);
  row.fields.surfaces = null;
  updateSurfaces(row, ["M"]);
  assert.deepEqual(rowSurfaces(row), []);
});

test("one change can promote a selection and add exact surfaces, or create a new finding", () => {
  const state = harness([["52"]]);
  const plain = state.rows[0];
  updateDetail(plain, "note", "Follow up");
  const next = [{ tooth: "52", marks: ["caries"] }];
  const detail = { tooth: "52", mark: "caries", surfaces: ["I", "M"] as const };
  updateChartRows(
    fieldsFor(),
    state.rows,
    next,
    state.addRow,
    chartEntries(state.rows),
    detail,
  );
  assert.equal(state.rows[0], plain);
  assert.deepEqual(rowSurfaces(plain), ["M", "I"]);
  assert.equal(rowValue(plain, "note"), "Follow up");
  updateChartRows(
    fieldsFor(),
    state.rows,
    [{ tooth: "52", marks: ["caries", "filled"] }],
    state.addRow,
    next,
    { tooth: "52", mark: "filled", surfaces: ["L"] },
  );
  assert.deepEqual(rowSurfaces(state.rows[1]), ["L"]);
  assert.deepEqual(rowSurfaces(plain), ["M", "I"]);
});

test("unavailable surface writes never remove the original plain selection", () => {
  const state = harness([["51"]]);
  const fields = fieldsFor();
  fields.surfaces = state.rows[0].fields.surfaces = null;
  const next = [{ tooth: "51", marks: ["caries"] }];
  updateChartRows(
    fields,
    state.rows,
    next,
    state.addRow,
    chartEntries(state.rows),
    { tooth: "51", mark: "caries", surfaces: ["M"] },
  );
  assert.deepEqual(chartEntries(state.rows), [{ tooth: "51" }]);
  updateChartRows(fields, state.rows, next, state.addRow);
  assert.deepEqual(chartEntries(state.rows), next);
  assert.deepEqual(rowSurfaces(state.rows[0]), []);
});

test("notes survive the first finding and crown details stay on their own row", () => {
  const state = harness([["11"]]);
  const crown = state.rows[0];
  updateDetail(crown, "note", "Review in a week");
  assert.equal(crown.fields.tooth!.response.note, "Review in a week");
  assert.equal(rowValue(crown, "tooth"), "11");
  const change = (...marks: string[]) =>
    updateChartRows(
      fieldsFor(),
      state.rows,
      [{ tooth: "11", marks }],
      state.addRow,
    );
  change("crown");
  updateDetail(crown, "crown_stage", "preparation");
  updateDetail(crown, "crown_material", "zirconium");
  updateDetail(crown, "shade_notes", "A2\nMatch adjacent incisor");
  change("caries", "crown");
  const caries = state.rows[1];
  updateDetail(caries, "note", "Monitor");
  assert.equal(rowValue(crown, "note"), "Review in a week");
  assert.equal(rowValue(crown, "crown_stage"), "preparation");
  assert.equal(rowValue(crown, "crown_material"), "zirconium");
  assert.equal(rowValue(crown, "shade_notes"), "A2\nMatch adjacent incisor");
  change("caries", "filled");
  assert.equal(state.rows.length, 2);
  assert.equal(rowValue(state.rows[0], "note"), "Monitor");
  const filled = state.rows[1];
  assert.equal(rowValue(filled, "type"), "filled");
  for (const key of ["note", "crown_stage", "crown_material", "shade_notes"])
    assert.equal(rowValue(filled, key), undefined);
});

test("crown details can be updated and cleared without clearing the finding", () => {
  const [row] = harness([["21", "crown"]]).rows;
  updateDetail(row, "crown_stage", "preparation");
  updateDetail(row, "crown_stage", "placement");
  updateDetail(row, "crown_material", "metal");
  updateDetail(row, "shade_notes", "A3");
  updateDetail(row, "note", "Follow up");
  assert.deepEqual(row.fields.crown_stage!.response.values, [
    { type: "string", value: "placement" },
  ]);
  for (const key of ["crown_stage", "crown_material", "shade_notes"] as const) {
    updateDetail(row, key, "");
    assert.deepEqual(row.fields[key]!.response.values, []);
  }
  updateDetail(row, "note", "");
  assert.equal(row.fields.tooth!.response.note, "");
  assert.deepEqual(chartEntries([row]), [{ tooth: "21", marks: ["crown"] }]);
});

test("detail edits respect saved field availability, choice options and row state", () => {
  const [row, other, legacy] = harness([
    ["11", "crown"],
    ["11", "filled"],
    ["51"],
  ]).rows;
  row.fields.crown_stage!.disabled = true;
  row.fields.shade_notes!.hidden = true;
  row.fields.crown_material!.question.answer_option = [{ value: "ceramic" }];
  row.onChange = other.onChange = () => assert.fail("unexpected write");
  updateDetail(row, "crown_stage", "placement");
  updateDetail(row, "shade_notes", "A2");
  updateDetail(row, "crown_material", "metal");
  updateDetail(other, "crown_stage", "placement");
  row.fields.crown_stage = null;
  updateDetail(row, "crown_stage", "preparation");
  row.fields.tooth!.disabled = true;
  updateDetail(row, "note", "Read only");
  updateDetail(row, "crown_material", "ceramic");
  legacy.fields.type = null;
  updateDetail(legacy, "note", "Tooth-only note");
  assert.equal(rowValue(legacy, "note"), "Tooth-only note");
  legacy.fields.tooth!.hidden = true;
  assert.equal(rowValue(legacy, "note"), undefined);
});

test("findings on the same tooth occupy separate rows and replace a plain selection", () => {
  const state = harness([["11"]]);
  const first = state.rows[0];
  updateChartRows(
    fieldsFor(),
    state.rows,
    [{ tooth: "11", marks: ["caries", "mobile"] }, { tooth: "21" }],
    state.addRow,
  );
  assert.equal(state.rows.length, 3);
  assert.equal(state.rows[0], first);
  assert.deepEqual(chartEntries(state.rows), [
    { tooth: "11", marks: ["caries", "mobile"] },
    { tooth: "21" },
  ]);
  assert.ok(
    state.rows.every(({ fields }) => fields.type!.response.values.length <= 1),
  );
  updateChartRows(
    fieldsFor(),
    state.rows,
    [{ tooth: "11", marks: ["mobile"] }],
    state.addRow,
  );
  assert.equal(state.rows.length, 1);
  assert.deepEqual(chartEntries(state.rows), [
    { tooth: "11", marks: ["mobile"] },
  ]);
  updateChartRows(fieldsFor(), state.rows, [], state.addRow);
  assert.equal(state.rows.length, 0);
});

test("nullable finding bindings retain tooth selection without writing a missing child", () => {
  const fields = fieldsFor();
  fields.type = null;
  const state = harness([["11"]]);
  state.rows[0].fields.type = null;
  assert.equal(toothIsEditable(fields, state.rows, "11"), true);
  assert.equal(toothIsEditable(fields, state.rows, "11", "caries"), false);
  const added: Updates[] = [];
  updateChartRows(
    fields,
    state.rows,
    [{ tooth: "11" }, { tooth: "21" }],
    (updates = {}) => added.push(updates),
  );
  assert.deepEqual(added, [
    { tooth: { values: [{ type: "string", value: "21" }] } },
  ]);
  state.rows[0].fields.tooth!.disabled = true;
  updateChartRows(fields, state.rows, [], state.addRow);
  assert.equal(state.rows.length, 1);
  fields.tooth = null;
  assert.deepEqual(chartTeeth(fields), []);
});

test("drag commits do not re-add earlier teeth before row props refresh", () => {
  const added: Updates[] = [];
  const fields = fieldsFor();
  const first = [{ tooth: "11", marks: ["caries"] }];
  const next = [...first, { tooth: "12", marks: ["caries"] }];
  updateChartRows(fields, [], first, (updates = {}) => added.push(updates), []);
  updateChartRows(
    fields,
    [],
    next,
    (updates = {}) => added.push(updates),
    first,
  );
  assert.equal(added.length, 2);
  assert.deepEqual(
    added.map((row) => row.tooth.values?.[0].value),
    ["11", "12"],
  );
});

test("new rows write one marker to the appropriate CARE question, including on older forms", () => {
  const state = harness([]);
  const fields = fieldsFor();
  const marks = [
    "caries",
    "filled",
    "missing",
    "fractured",
    "mobile",
    "crown",
    "rct",
    "extract",
  ];
  const next = marks.map((mark, i) => ({
    tooth: String(11 + i),
    marks: [mark],
  }));
  updateChartRows(fields, state.rows, next, state.addRow);
  assert.deepEqual(chartEntries(state.rows), next);
  state.rows.forEach((row, index) => {
    const physical = index < 5;
    assert.deepEqual(
      row.fields.finding!.response.values.map((v) => v.value),
      physical ? [marks[index]] : [],
    );
    assert.deepEqual(
      row.fields.type!.response.values.map((v) => v.value),
      physical ? [] : [marks[index]],
    );
  });
  fields.finding = null;
  const added: Updates[] = [];
  updateChartRows(fields, [], next, (updates = {}) => added.push(updates));
  assert.deepEqual(
    added.map((row) => row.type.values![0].value),
    marks,
  );
  assert.ok(added.every((row) => !("finding" in row)));
});

test("locked physical findings cannot be routed to the legacy field or discard a plain selection", () => {
  const fields = fieldsFor();
  const state = harness([["16"]]);
  fields.finding!.disabled = true;
  assert.equal(toothIsEditable(fields, state.rows, "16", "caries"), false);
  updateChartRows(
    fields,
    state.rows,
    [{ tooth: "16", marks: ["caries"] }],
    state.addRow,
  );
  assert.deepEqual(chartEntries(state.rows), [{ tooth: "16" }]);
});
