/**
 * The chart's legend: the findings a clinician can mark on a tooth. A fixed,
 * conventional set — the ids are what the chart stores, so they must stay
 * stable; light fills pair with dark ink for readable badges. The same
 * codes and colors are used on the teeth and in the inspector.
 */
export interface Marker {
  id: string;
  /** Glyph drawn on the tooth. */
  short: string;
  fill: string;
  stroke: string;
  text: string;
}

export const MARKERS: readonly Marker[] = [
  {
    id: "caries",
    short: "C",
    fill: "#ffe4e6",
    stroke: "#c3314e",
    text: "#9c1b38",
  },
  {
    id: "filled",
    short: "F",
    fill: "#dbeafe",
    stroke: "#2965c9",
    text: "#1e4c9e",
  },
  {
    id: "missing",
    short: "X",
    fill: "#e6ebf1",
    stroke: "#596b81",
    text: "#38485d",
  },
  {
    id: "crown",
    short: "Cr",
    fill: "#ffefc6",
    stroke: "#b86b0a",
    text: "#824706",
  },
  {
    id: "rct",
    short: "R",
    fill: "#ece6ff",
    stroke: "#7245c9",
    text: "#5931a4",
  },
  {
    id: "fractured",
    short: "Fx",
    fill: "#ffeadb",
    stroke: "#cc531d",
    text: "#993809",
  },
  {
    id: "mobile",
    short: "M",
    fill: "#d2f3f4",
    stroke: "#047a87",
    text: "#075d69",
  },
  {
    id: "extract",
    short: "E",
    fill: "#fce1ef",
    stroke: "#ba2878",
    text: "#8e1d5b",
  },
];

const BY_ID = new Map(MARKERS.map((marker) => [marker.id, marker]));

export function markerById(id: string): Marker | undefined {
  return BY_ID.get(id);
}

/** Legend order doubles as display priority when a tooth carries several
 *  findings; an id the legend doesn't know sorts last. */
export function markerPriority(id: string): number {
  const index = MARKERS.findIndex((marker) => marker.id === id);
  return index === -1 ? MARKERS.length : index;
}

/** A finding this legend doesn't know — data authored by a newer legend, or
 *  hand-edited. Drawn neutrally so it is visible without being mistaken for
 *  a known finding. */
export const UNKNOWN_MARKER: Marker = {
  id: "unknown",
  short: "?",
  fill: "#edf0f4",
  stroke: "#67738a",
  text: "#36465a",
};
