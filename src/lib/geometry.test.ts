import assert from "node:assert/strict";
import { test } from "node:test";

import { geometryFor } from "./geometry";
import { TEETH, toothByFdi } from "./teeth";

test("all 52 teeth have side and biting views with five surface regions", () => {
  const templates = new Set();
  for (const tooth of TEETH) {
    const { side, occlusal } = geometryFor(tooth);
    templates.add(side);
    for (const view of [side, occlusal]) {
      assert.ok(view.viewBox[2] > 0 && view.viewBox[3] > 0);
      assert.ok(view.outline.length);
    }
    assert.ok(
      side.crown && side.rootCanal && side.cross && side.fracture.length,
    );
    const centre = tooth.position <= 3 ? "I" : "O";
    assert.deepEqual(
      Object.keys(occlusal.surfaces).sort(),
      ["B", "D", centre, "L", "M"].sort(),
    );
  }
  assert.equal(templates.size, 26);
});

test("matching left and right teeth share anatomy but mirror around the viewBox centre", () => {
  const box = [-2, 1, 46, 82];
  for (const [right, left, length] of [
    [1, 2, 8],
    [4, 3, 8],
    [5, 6, 5],
    [8, 7, 5],
  ]) {
    const flip =
      right === 4 || right === 8 ? "translate(0 84) scale(1 -1)" : "";
    for (let position = 1; position <= length; position++) {
      const a = geometryFor(toothByFdi(`${right}${position}`)!);
      const b = geometryFor(toothByFdi(`${left}${position}`)!);
      assert.equal(a.side, b.side);
      assert.equal(a.occlusal, b.occlusal);
      assert.equal(a.transform(box), flip);
      assert.equal(
        b.transform(box),
        `translate(42 0) scale(-1 1) ${flip}`.trim(),
      );
    }
  }
});
