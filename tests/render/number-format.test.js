// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { countLabel, formatNumber, openingCard, renderFindResult, renderXpPath } from "../../src/ui/render.js";
import { item, step } from "../fixtures.js";

// Pretend the browser runs in German: a bare toLocaleString() groups with ".".
const realToLocaleString = Number.prototype.toLocaleString;
const useGermanDefault = () => vi.spyOn(Number.prototype, "toLocaleString")
  .mockImplementation(function (locale = "de-DE", options) { return realToLocaleString.call(this, locale, options); });

afterEach(() => vi.restoreAllMocks());

describe("number formatting", () => {
  it("groups every count the same way whatever the browser locale", () => {
    useGermanDefault();
    expect((12345).toLocaleString()).toBe("12.345");
    expect(formatNumber(12345)).toBe("12,345");
    expect(formatNumber(1234.56, { minimumFractionDigits: 1, maximumFractionDigits: 1 })).toBe("1,234.6");
    expect(countLabel(1500, "open")).toBe("1,500 opens");

    const container = document.createElement("div");
    renderFindResult(container, { found: false, opens: 12345, missing: ["A"] }, []);
    expect(container.querySelector(".find-banner-text").textContent).toBe("Not in the next 12,345 opens.");

    const card = openingCard({ open: 1, xp: 1200, items: [item()] }, { number: 1, count: 1 });
    expect(card.querySelector(".xp-pill").textContent).toBe("+1,200 XP");

    renderXpPath(container, { xp: 2400, path: [{ ...step(), xp: 1200 }] }, { xp: 1200, opens: 1 });
    expect(container.textContent).toContain("+1,200 XP");
  });
});
