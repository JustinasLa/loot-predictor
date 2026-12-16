// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

vi.mock("../../src/solver/xp-path.js", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, findOptimalXpPath: vi.fn(actual.findOptimalXpPath) };
});
vi.mock("../../src/solver/find-items.js", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, findAllPathsAsync: vi.fn(actual.findAllPathsAsync), findItemLinearAsync: vi.fn(actual.findItemLinearAsync) };
});

import { $, stored, init, restored, xpRoute, eggRoute, setupApp } from "../helpers/app-harness.js";

setupApp();

describe("undoing route steps", () => {
  it("undoes a Find route step from its toast", async () => {
    await init(restored({ ui: { cardId: "egg_Rare" } }));
    await eggRoute();
    const before = structuredClone(stored().live.egg_Rare);
    $("#find-out button").click();
    expect(stored().live.egg_Rare.opened).toBeGreaterThan(before.opened);
    expect($("#toast-region").textContent).toContain("Undo");
    $("#toast-region .toast-undo").click();
    expect(stored().live.egg_Rare).toEqual(before);
    expect($("#find-selected").textContent).toBe("1 picked");
    expect($("#toast-region").textContent).toBe("Undone.");
  });

  it("undoes an XP route step and restores its done position", async () => {
    await init(restored({ ui: { cardId: "adventure_Zeus" } }));
    await xpRoute();
    const before = structuredClone(stored().live.adventure_Zeus);
    $("#xp-out button").click();
    expect(stored().live.adventure_Zeus.opened).toBe(before.opened + 1);
    expect($("#toast-region").textContent).toContain("Undo");
    $("#toast-region .toast-undo").click();
    expect(stored().live.adventure_Zeus).toEqual(before);
    expect($("#xp-out button").textContent).toBe("I opened it!");
    expect($("#toast-region").textContent).toBe("Undone.");
  });
});
