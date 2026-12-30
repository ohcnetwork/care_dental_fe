import assert from "node:assert/strict";
import { test } from "node:test";

import manifest from "../manifest";
import type { Question, QuestionnaireResponse } from "../types/host";

type SavedRow = [tooth: string, finding?: string, material?: string];

function form(values: SavedRow[]) {
  const definition = manifest.registeredQuestionGroups![0];
  const question: Question = {
    id: "chart",
    link_id: "chart",
    text: "Dental",
    type: "group",
    repeats: true,
    questions: definition.schema.map((child) => ({
      ...child,
      id: child.link_id,
      link_id: `chart__${child.link_id}`,
      questions: undefined,
    })),
  };
  const responses: Record<string, QuestionnaireResponse> = {
    chart: {
      question_id: "chart",
      link_id: "chart",
      structured_type: null,
      values: [],
      sub_results: values.map((values) =>
        question.questions!.map((child, index) => ({
          question_id: child.id,
          link_id: child.link_id,
          structured_type: null,
          values:
            values[index] === undefined
              ? []
              : [{ type: "string", value: values[index] }],
        })),
      ),
    },
  };
  const path = [{ questionId: "outer", rowIndex: 1 }];
  return {
    question,
    responses,
    path,
    validate: () => definition.validate!(question, responses, path),
  };
}

test("manifest validator accepts plain teeth and different findings on the same tooth", () => {
  assert.deepEqual(form([]).validate(), []);
  const fixture = form([["16"], ["21", "caries"], ["21", "mobile"]]);
  const before = structuredClone(fixture.responses);
  assert.deepEqual(fixture.validate(), []);
  assert.deepEqual(fixture.responses, before);
});

test("crown materials are optional, independent of child order, and compatible with older forms", () => {
  const fixture = form([
    ["16", "crown", "metal"],
    ["16", "caries"],
    ["15", "crown", "zirconia"],
    ["14", "crown"],
    ["13", "crown", "pfm"],
    ["55", "crown", "stainless_steel"],
    ["11", "crown", "resin_composite"],
    ["21", "crown", "ceramic"],
  ]);
  fixture.question.questions!.reverse();
  fixture.responses.chart.sub_results![0][0].note = "Review later";
  assert.deepEqual(fixture.validate(), []);
  const old = form([["16", "crown"]]);
  old.question.questions = old.question.questions!.slice(0, 2);
  old.responses.chart.sub_results![0].splice(2);
  assert.deepEqual(old.validate(), []);
});

test("the retired material value is valid only on forms that offered it", () => {
  const fixture = form([["16", "crown", "zirconium"]]);
  assert.equal(fixture.validate()[0].question_id, "crown_material");
  const material = fixture.question.questions!.find(
    (child) => child.id === "crown_material",
  )!;
  material.answer_option = ["ceramic", "zirconium", "metal"].map((value) => ({
    value,
  }));
  assert.deepEqual(fixture.validate(), []);
});

test("different materials still count as duplicate crowns on one tooth", () => {
  const duplicate = form([
    ["16", "crown", "ceramic"],
    ["16", "crown", "metal"],
  ]);
  assert.equal(duplicate.validate()[0].question_id, "chart");
});

test("multi-surface findings validate per tooth, finding and saved option list", () => {
  const fixture = form([
    ["16", "caries"],
    ["16", "filled"],
    ["51", "caries"],
    ["12", "crown"],
    ["11"],
  ]);
  const rows = fixture.responses.chart.sub_results!;
  const set = (index: number, ...values: unknown[]) => {
    rows[index].find((answer) => answer.question_id === "surfaces")!.values =
      values.map((value) => ({ type: "string", value }));
  };
  set(0, "M", "O", "D");
  set(1, "L", "B");
  set(2, "M", "I");
  assert.deepEqual(fixture.validate(), []);
  for (const [index, ...values] of [
    [1, "I"],
    [1, "D", "D"],
    [1, "unknown"],
    [1, 42],
    [2, "O"],
    [3, "M"],
    [4, "D"],
  ] as const) {
    set(index, ...values);
    const errors = fixture.validate();
    assert.equal(errors.length, 1);
    assert.equal(errors[0].question_id, "surfaces");
    assert.deepEqual(errors[0].response_path, [
      ...fixture.path,
      { questionId: "chart", rowIndex: index },
    ]);
    set(index);
  }
  const field = fixture.question.questions!.find(
    (child) => child.id === "surfaces",
  )!;
  field.answer_option = [{ value: "M" }, { value: "O" }];
  assert.equal(fixture.validate()[0].question_id, "surfaces");
});

test("invalid or misplaced details identify the correct row and child", () => {
  const invalid: [SavedRow, string][] = [
    [["11", "crown", "unknown"], "crown_material"],
    [["11", "caries", "metal"], "crown_material"],
    [["11", undefined, "ceramic"], "crown_material"],
    [["11", "filled", "zirconia"], "crown_material"],
  ];
  for (const [row, child] of invalid) {
    const fixture = form([["12"], row]);
    const errors = fixture.validate();
    assert.equal(errors.length, 1);
    assert.equal(errors[0].question_id, child);
    assert.deepEqual(errors[0].response_path, [
      ...fixture.path,
      { questionId: "chart", rowIndex: 1 },
    ]);
  }
  const limited = form([["16", "crown", "ceramic"]]);
  limited.question.questions!.find(
    (child) => child.id === "crown_material",
  )!.answer_option = [{ value: "metal" }];
  assert.equal(limited.validate()[0].question_id, "crown_material");
});

test("notes must be text, with at most one material per crown", () => {
  const fixture = form([["16", "crown"]]);
  const [tooth, , material] = fixture.responses.chart.sub_results![0];
  material.values = ["ceramic", "metal"].map((value) => ({
    type: "string",
    value,
  }));
  assert.equal(fixture.validate()[0].question_id, "crown_material");
  material.values = [];
  Object.assign(tooth, { note: ["malformed"] });
  assert.equal(fixture.validate()[0].question_id, "tooth");
});

test("invalid choices target the child and duplicates target the chart", () => {
  for (const [values, field] of [
    [["99"], "tooth"],
    [["16", "bad"], "type"],
  ] as const) {
    const fixture = form([[...values]]);
    assert.equal(fixture.validate()[0].question_id, field);
    assert.deepEqual(fixture.validate()[0].response_path, [
      ...fixture.path,
      { questionId: "chart", rowIndex: 0 },
    ]);
  }
  for (const values of [
    [["16"], ["16"]],
    [
      ["16", "caries"],
      ["16", "caries"],
    ],
  ] as [string, string?][][]) {
    const fixture = form(values);
    assert.equal(fixture.validate()[0].question_id, "chart");
    assert.deepEqual(fixture.validate()[0].response_path, fixture.path);
  }
});

test("saved options and single-value cardinality are enforced", () => {
  const fixture = form([["16", "caries"]]);
  fixture.question.questions![1].answer_option = [{ value: "mobile" }];
  assert.equal(fixture.validate()[0].question_id, "type");
  const multiple = form([["16"]]);
  multiple.responses.chart.sub_results![0][0].values.push({
    type: "string",
    value: "21",
  });
  assert.equal(multiple.validate()[0].question_id, "tooth");
  const old = form([["16"]]);
  old.question.questions = old.question.questions!.slice(0, 1);
  assert.deepEqual(old.validate(), []);
});

test("coded findings validate their surfaces, exclude procedures and share identity with legacy entries", () => {
  const fixture = form([["16"], ["16", "filled"]]);
  const [first, second] = fixture.responses.chart.sub_results!;
  function write(row: typeof first, key: string, ...values: string[]) {
    row.find((answer) => answer.question_id === key)!.values = values.map(
      (value) => ({ type: "string", value }),
    );
  }
  write(first, "finding", "caries");
  write(first, "surfaces", "M", "O", "D");
  assert.deepEqual(fixture.validate(), []);
  write(second, "type", "caries");
  assert.equal(fixture.validate()[0].question_id, "chart");
  write(second, "type", "extract");
  write(second, "finding", "filled");
  assert.equal(fixture.validate()[0].question_id, "finding");
  write(second, "type");
  write(second, "finding", "extract");
  assert.equal(fixture.validate()[0].question_id, "finding");
});
