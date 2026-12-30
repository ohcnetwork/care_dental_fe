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

  return { side, occlusal, transform };
}
