import assert from "node:assert/strict";
import { test } from "node:test";

import { geometryFor } from "./geometry";
import { surfacesFor } from "./surfaces";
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
    for (const region of [side.caries, side.filling]) {
      assert.ok(region.M && region.D && region.B && region.O);
    }
    assert.deepEqual(
      Object.keys(occlusal.surfaces).sort(),
      surfacesFor(tooth).sort(),
    );
  }
  assert.equal(templates.size, 26);
});

test("mesial labels face the midline and buccal labels face outwards on each arch", () => {
  for (const tooth of TEETH) {
    const { occlusal, surfaceLabel } = geometryFor(tooth);
    const [x, y, width, height] = occlusal.viewBox;
    for (const code of surfacesFor(tooth)) {
      const [px, py] = surfaceLabel(code);
      assert.ok(px > x && px < x + width && py > y && py < y + height);
    }
    const [cx, cy] = surfaceLabel(tooth.position <= 3 ? "I" : "O");
    const right = tooth.side === "right";
    const upper = tooth.arch === "upper";
    assert.equal(surfaceLabel("M")[0] > cx, right);
    assert.equal(surfaceLabel("D")[0] < cx, right);
    assert.equal(surfaceLabel("B")[1] < cy, upper);
    assert.equal(surfaceLabel("L")[1] > cy, upper);
  }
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
