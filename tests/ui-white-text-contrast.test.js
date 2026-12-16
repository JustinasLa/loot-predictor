// Small white text must meet 4.5:1 on its face (WCAG 1.4.3).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(new URL(`../src/ui/styles/${path}`, import.meta.url), "utf8");
const luminance = (hex) => {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("small white text contrast", () => {
  it("uses accessible faces for opened badges, route pills and the footer", () => {
    const components = read("components.css");
    const find = read("find.css");
    const welcome = read("welcome.css");
    expect(components).toMatch(/\.badge--opened \{[^}]*background: #156a9f/s);
    expect(components).toMatch(/\.badge--opened \{[^}]*-webkit-text-stroke: 4px var\(--primary-lip\)/s);
    expect(find).toMatch(/\.route-pill:has\(input:checked\) \.route-pill-text \{[^}]*background: #156a9f/s);
    expect(find).toMatch(/\.route-pill:has\(input:checked\) \.route-pill-text \{[^}]*-webkit-text-stroke: 4px var\(--primary-lip\)/s);
    expect(welcome).toMatch(/\.app-footer \{[^}]*color: var\(--hud-ink\); background: var\(--hud\)/s);
    expect(contrast("#156a9f", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#14181f", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });
});
