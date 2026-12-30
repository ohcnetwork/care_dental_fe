import assert from "node:assert/strict";
import { test } from "node:test";

import { TOOTH_CHART_SCHEMA } from "./group";
import { bindObservationCodes } from "./observations";
import { TEETH } from "./teeth";

function options(key: string) {
  return TOOTH_CHART_SCHEMA.find((field) => field.link_id === key)!
    .answer_option!;
}

test("FDI options have distinct SNOMED CT structures matching arch, side, dentition and position", () => {
  const teeth = options("tooth");
  assert.equal(new Set(teeth.map(({ code }) => code?.code)).size, 52);
  for (const tooth of TEETH) {
    const code = teeth.find(({ value }) => value === tooth.fdi)?.code;
    assert.ok(code);
    assert.equal(code.system, "http://snomed.info/sct");
    const dentition = tooth.dentition === "primary" ? "deciduous" : "permanent";
    const jaw = tooth.arch === "upper" ? "maxillary" : "mandibular";
    const name = tooth.nameKey.slice(6).replaceAll("_", " ");
    assert.equal(
      code.display,
      `Structure of ${dentition} ${jaw} ${tooth.side} ${name} tooth`,
    );
  }
  assert.equal(
    teeth.find(({ value }) => value === "16")?.code?.code,
    "865995000",
  );
  assert.equal(
    teeth.find(({ value }) => value === "81")?.code?.code,
    "67834006",
  );
});

test("surface and finding codes are answer metadata, with no procedure inferred from a plan", () => {
  const ids = (key: string) =>
    Object.fromEntries(
      options(key).map(({ value, code }) => {
        if (code) assert.equal(code.system, "http://snomed.info/sct");
        return [value, code?.code];
      }),
    );
  assert.deepEqual(ids("surfaces"), {
    M: "8483002",
    O: "83473006",
    I: "56671003",
    D: "90933009",
    B: "62579006",
    L: "72203008",
  });
  assert.deepEqual(ids("type"), {
    caries: "80967001",
    filled: "278550007",
    missing: "234948008",
    mobile: "283021003",
    fractured: "36202009",
    crown: undefined,
    rct: undefined,
    extract: undefined,
  });
  assert.ok(TOOTH_CHART_SCHEMA.every((field) => !field.code));
});

test("site observation codes bind the child questions independently of their answer options", () => {
  const schema = TOOTH_CHART_SCHEMA;
  const binding = (code: string) => ({
    system: "http://example.org",
    code,
    display: code,
  });
  const codes = {
    tooth: binding("site"),
    type: binding("finding"),
    surfaces: binding("surface"),
  };
  assert.equal(bindObservationCodes(schema), schema);
  const configured = bindObservationCodes(schema, JSON.stringify(codes));
  assert.deepEqual(configured[0].code, codes.tooth);
  assert.deepEqual(configured[1].code, codes.type);
  assert.deepEqual(configured.at(-1)?.code, codes.surfaces);
  assert.deepEqual(
    configured.map((field) => field.answer_option),
    schema.map((field) => field.answer_option),
  );
  assert.throws(() =>
    bindObservationCodes(
      schema,
      JSON.stringify({ ...codes, tooth: codes.type }),
    ),
  );
  assert.throws(() =>
    bindObservationCodes(schema, JSON.stringify({ type: codes.type })),
  );
  assert.throws(() =>
    bindObservationCodes(
      schema,
      JSON.stringify({ ...codes, tooth: { code: "123" } }),
    ),
  );
  assert.throws(() =>
    bindObservationCodes(
      schema,
      JSON.stringify({ ...codes, wrong: codes.type }),
    ),
  );
});
