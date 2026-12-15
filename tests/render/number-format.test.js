import { expect, it } from "vitest";
import { formatNumber } from "../../src/ui/render/dom.js";

it("shared number formatter uses consistent English grouping", () => {
  expect(formatNumber(12345)).toBe("12,345");
  expect(formatNumber(-1234)).toBe("-1,234");
  expect(formatNumber(0)).toBe("0");
});
