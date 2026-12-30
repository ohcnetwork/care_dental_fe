import assert from "node:assert/strict";
import { test } from "node:test";

import manifest from "../manifest";

const schema = manifest.registeredQuestionGroups![0].schema;

test("CARE receives four LOINC question codes and unchanged scalar answer options", () => {
  const expected = {
    tooth: ["32884-9", "Identification {Tooth}"],
    finding: ["32478-0", "Physical findings of Teeth and gum"],
    surfaces: ["32889-8", "Surface [Identifier] Tooth"],
    crown_material: ["34048-9", "Dental material used/Proposed"],
  };
  const actual = Object.fromEntries(
    schema.flatMap(({ link_id, code, answer_option }) => {
      assert.ok(!answer_option?.some((option) => "code" in option));
      if (!code) return [];
      assert.equal(code.system, "http://loinc.org");
      return [[link_id, [code.code, code.display]]];
    }),
  );
  assert.deepEqual(actual, expected);
});

test("physical findings exclude treatments and extraction advice", () => {
  const observed = schema.find((field) => field.link_id === "finding")!;
  assert.deepEqual(
    observed.answer_option?.map((option) => option.value),
    ["caries", "filled", "missing", "fractured", "mobile"],
  );
  assert.ok(schema.find((field) => field.link_id === "surfaces")?.repeats);
});
