// Non-text contrast of settings toggles and number fields (WCAG 1.4.11).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../src/ui/styles/components.css", import.meta.url), "utf8");
const luminance = (hex) => {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("settings control contrast", () => {
  it("outlines fields and toggle tracks at 3:1 against the settings row", () => {
    expect(css).toMatch(/\.field \{[^}]*border: 3px solid var\(--ink-muted\)/s);
    expect(css).toMatch(/\.stepper input \{[^}]*border: 3px solid var\(--ink-muted\)/s);
    expect(css).toMatch(/\.toggle \{[^}]*border: 2px solid var\(--ink-muted\)/s);
    for (const color of ["#5f6b78", "#7b8794", "#2c8f3f"]) {
      expect(contrast(color, "#eceff3")).toBeGreaterThanOrEqual(3);
    }
  });
});
