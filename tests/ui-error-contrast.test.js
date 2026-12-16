// Error reason text must meet 4.5:1 on the error tint (WCAG 1.4.3).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../src/ui/styles/error.css", import.meta.url), "utf8");
const tokens = readFileSync(new URL("../src/ui/styles/tokens.css", import.meta.url), "utf8");
const luminance = (hex) => {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("error reason contrast", () => {
  it("uses full ink on the error tint at 4.5:1 or better", () => {
    expect(css).toMatch(/\.error-reason \{[^}]*color: var\(--ink\)/s);
    expect(tokens).toContain("--ink: #1a1f26;");
    expect(tokens).toContain("--r-ultimate-tint: #ffe0e4;");
    expect(contrast("#1a1f26", "#ffe0e4")).toBeGreaterThanOrEqual(4.5);
  });
});
