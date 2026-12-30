import type { Tooth } from "./teeth";

export const SURFACES = ["M", "O", "I", "D", "B", "L"] as const;
export type Surface = (typeof SURFACES)[number];

/** CARE UI's chart order. Incisors and canines have an incisal edge. */
export function surfacesFor(tooth: Tooth): Surface[] {
  const anterior =
    tooth.toothClass === "incisor" || tooth.toothClass === "canine";
  return ["M", anterior ? "I" : "O", "D", "B", "L"];
}

export function supportsSurfaces(mark?: string): mark is "caries" | "filled" {
  return mark === "caries" || mark === "filled";
}

export type FindingSurfaces = Partial<
  Record<"caries" | "filled", readonly Surface[]>
>;
