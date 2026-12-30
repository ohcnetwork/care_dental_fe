import assert from "node:assert/strict";
import { test } from "node:test";

import type { GroupRow } from "../types/host";
import {
  chartEntries,
  rowValue,
  TOOTH_CHART_SCHEMA,
  updateChartRows,
  updateDetail,
} from "./group";
import { canUndoPaint, paintStroke, undoPaint } from "./paint";

function chart() {
  const rows: GroupRow[] = [];
  function makeRow(updates: Parameters<GroupRow["onChange"]>[0] = {}) {
    const row: GroupRow = {
      fields: Object.fromEntries(
        TOOTH_CHART_SCHEMA.map(({ link_id: id, ...question }) => [
          id,
          {
            question: { ...question, id, link_id: id, questions: undefined },
            response: {
              question_id: id,
              link_id: id,
              structured_type: null,
              values: [],
              ...updates[id],
            },
            disabled: false,
            hidden: false,
            errors: [],
          },
        ]),
      ),
      onChange(patches) {
        for (const [key, patch] of Object.entries(patches))
          Object.assign(row.fields[key]!.response, patch);
      },
      remove: () => rows.splice(rows.indexOf(row), 1),
    };
    return row;
  }
  const fields = makeRow().fields;
  const paint = (brush: string, ...codes: string[]) => {
    const { next, undo } = paintStroke(chartEntries(rows), rows, codes, brush);
    updateChartRows(fields, rows, next, (updates) =>
      rows.push(makeRow(updates)),
    );
    assert.ok(undo);
    return undo;
  };
  return { rows, paint };
}

test("painting is additive and undo restores promoted selections and preserves other findings", () => {
  const { rows, paint } = chart();
  paint("select", "11");
  updateDetail(rows[0], "note", "Prior note");
  paint("crown", "12");
  paint("caries", "13");
  const before = chartEntries(rows);
  const undo = paint("caries", "11", "12", "12", "13", "14");
  assert.equal(rows.length, 5);
  assert.equal(rowValue(rows[0], "type"), "caries");
  updateDetail(rows[1], "crown_material", "metal");
  updateDetail(rows[2], "note", "An existing finding");
  assert.ok(canUndoPaint(undo, rows));
  undoPaint(undo, rows);
  assert.deepEqual(chartEntries(rows), before);
  assert.equal(rowValue(rows[0], "note"), "Prior note");
  assert.equal(rowValue(rows[1], "crown_material"), "metal");
  assert.equal(rowValue(rows[2], "note"), "An existing finding");
  assert.equal(canUndoPaint(undo, rows), false);
});

test("undo removes only newly selected teeth and empty strokes have no undo", () => {
  const { rows, paint } = chart();
  paint("filled", "21");
  const undo = paint("select", "21", "51");
  const entries = chartEntries(rows);
  assert.deepEqual(paintStroke(entries, rows, ["21", "51", "99"], "select"), {
    next: entries,
    undo: null,
  });
  undoPaint(undo, rows);
  assert.deepEqual(chartEntries(rows), [{ tooth: "21", marks: ["filled"] }]);
});

test("an edited, locked, missing or ambiguous target prevents the entire undo", () => {
  const changes: ((rows: GroupRow[]) => void)[] = [
    (rows) => updateDetail(rows[1], "note", "Review next visit"),
    (rows) => updateDetail(rows[1], "crown_stage", "preparation"),
    (rows) => updateDetail(rows[1], "crown_material", "ceramic"),
    (rows) => updateDetail(rows[1], "shade_notes", "A2"),
    (rows) => {
      rows[1].fields.tooth!.disabled = true;
    },
    (rows) => {
      rows[1].fields.type!.hidden = true;
    },
    (rows) => rows.pop(),
    (rows) => rows.push(rows[1]),
  ];
  for (const change of changes) {
    const { rows, paint } = chart();
    const undo = paint("crown", "31", "32");
    change(rows);
    const before = rows.slice();
    assert.equal(canUndoPaint(undo, rows), false);
    undoPaint(undo, rows);
    assert.deepEqual(rows, before);
  }
});

test("a promoted selection cannot be undone after its note changes", () => {
  const { rows, paint } = chart();
  paint("select", "51");
  updateDetail(rows[0], "note", "Before");
  const undo = paint("mobile", "51");
  updateDetail(rows[0], "note", "After");
  assert.equal(canUndoPaint(undo, rows), false);
  undoPaint(undo, rows);
  assert.equal(rowValue(rows[0], "type"), "mobile");
  assert.equal(rowValue(rows[0], "note"), "After");
});
