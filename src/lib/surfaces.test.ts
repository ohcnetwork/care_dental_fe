import assert from "node:assert/strict";
import { test } from "node:test";

import { supportsSurfaces, surfacesFor } from "./surfaces";
import { TEETH } from "./teeth";

test("both dentitions use M, I/O, D, B, L with incisal edges through the canines", () => {
  for (const tooth of TEETH) {
    const center = tooth.position <= 3 ? "I" : "O";
    assert.deepEqual(
      surfacesFor(tooth),
      ["M", center, "D", "B", "L"],
      tooth.fdi,
    );
  }
});

test("only caries and filled findings accept surface details", () => {
  assert.ok(supportsSurfaces("caries"));
  assert.ok(supportsSurfaces("filled"));
  for (const type of [undefined, "select", "crown", "unknown"])
    assert.equal(supportsSurfaces(type), false);
});
