import assert from "node:assert/strict";
import { test } from "node:test";

import { MARKERS, UNKNOWN_MARKER } from "./markers";

const markers = [...MARKERS, UNKNOWN_MARKER];

// WCAG relative luminance for opaque sRGB colors.
function luminance(hex: string): number {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  const [r, g, b] = [1, 3, 5].map((start) => {
    const c = parseInt(hex.slice(start, start + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test("marker codes are non-empty and unique without color", () => {
  const codes = markers.map(({ short }) => short.trim());
  assert.ok(codes.every(Boolean));
  assert.equal(new Set(codes).size, codes.length);
});

test("marker codes and outlines meet WCAG contrast against their fill", () => {
  for (const { id, text, stroke, fill } of markers) {
    assert.ok(contrast(text, fill) >= 4.5, `${id} code needs 4.5:1 contrast`);
    assert.ok(contrast(stroke, fill) >= 3, `${id} outline needs 3:1 contrast`);
  }
});
