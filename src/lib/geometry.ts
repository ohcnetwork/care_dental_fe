import type { Surface } from "./surfaces";
import type { Tooth } from "./teeth";
import { TOOTH_GEOMETRY } from "./toothGeometry";

/** Templates face the patient's right with roots up. Mirror each drawing
 *  around its own viewBox centre (some molars have a negative x origin). */
export function geometryFor(tooth: Tooth) {
  const lower = tooth.arch === "lower";
  const primary = tooth.dentition === "primary";
  const quadrant = primary ? (lower ? 7 : 5) : lower ? 3 : 1;
  const { side, occlusal } = TOOTH_GEOMETRY[`${quadrant}${tooth.position}`];

  function transform([x, y, width, height]: readonly number[]): string {
    const parts: string[] = [];
    if (tooth.side === "left")
      parts.push(`translate(${2 * x + width} 0) scale(-1 1)`);
    if (lower) parts.push(`translate(0 ${2 * y + height}) scale(1 -1)`);
    return parts.join(" ");
  }

  /** Labels sit outside the transformed group so letters stay upright.
   * Each outer label sits midway between the inner and outer ellipses. */
  function surfaceLabel(code: Surface): [number, number] {
    const [cx, cy, rx, ry, innerX, innerY] = occlusal.wheel;
    const [x, y, width, height] = occlusal.viewBox;
    const dx = (rx + innerX) / 2;
    const dy = (ry + innerY) / 2;
    const px = cx + (code === "M" ? dx : code === "D" ? -dx : 0);
    const py = cy + (code === "L" ? dy : code === "B" ? -dy : 0);
    return [
      tooth.side === "left" ? 2 * x + width - px : px,
      lower ? 2 * y + height - py : py,
    ];
  }

  return { side, occlusal, transform, surfaceLabel };
}
