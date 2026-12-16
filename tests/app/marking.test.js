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

import { $, $$, stored, dispatch, input, chest, markOpened, init, upload, restored, setupApp, xpRoute, eggRoute } from "../helpers/app-harness.js";
import { predictChain } from "../../src/loot/simulate.js";

setupApp();

describe("marking openings", () => {
  it("loads a save, advances the live seed, resets it and persists the baseline", async () => {
    await init();
    await upload();
    $("#history-section").open = true;
    expect($("#user-filename").title).toBe("synthetic.json");
    expect($("#current-chest-name").textContent).toBe("Big Box");
    expect($("#open-status").textContent).toBe("Nothing opened yet.");
    const expected = predictChain(42, "big", 2);
    markOpened(2);
    expect(stored().live.big.seed).toBe(expected[1].nextSeed);
    expect(stored().saved.big.initialSeed).toBe(42);
    expect(stored().live.big.history.map((open) => open.open)).toEqual([2, 1]);
    expect($("#history-count").textContent).toBe("(2)");
    expect($("#history .open-title").textContent).toBe("Opened #2");
    dispatch("#user-menu-trigger");
    dispatch("#reset-ask");
    expect($("#reset-confirm").textContent).toContain("Back to your save? Opened list clears.");
    dispatch("#reset");
    expect(stored().live.big).toMatchObject({ seed: 42, opened: 0, history: [] });
    expect($("#toast-region").textContent).toBe("Box reset.");
    expect($("#history-count").textContent).toBe("");
    expect($("#history").textContent).toBe("Nothing opened yet.");
    expect($("#history .empty img").getAttribute("src")).toContain("SmallChestIcon");
  });

  it("marks many from Settings, then closes the sheet to show the cards and the toast", async () => {
    await init(restored());
    $("#history-section").open = true;
    const trigger = $("#settings-trigger");
    const sheet = $("#settings-sheet");
    expect($("#mark-many-title").textContent).toBe("Mark many opened");
    expect($("#open-custom").labels[0].textContent).toBe("How many?");
    for (const button of document.querySelectorAll(".open-btn")) {
      expect(button.textContent).toMatch(/mark/i);
      expect(button.textContent).toContain(button.dataset.open);
    }
    trigger.click();
    expect(sheet.classList.contains("is-hidden")).toBe(false);
    dispatch('.open-btn[data-open="5"]');
    expect(sheet.classList.contains("is-hidden")).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect($("#toast-region").textContent).toBe("Marked 5 openedUndo");
    expect($("#history-count").textContent).toBe("(5)");
    expect($("#open-status").textContent).toBe("5 opened so far.");

    trigger.click();
    dispatch('[data-step-for="open-custom"][data-step="1"]');
    expect($("#open-custom").value).toBe("26");
    dispatch("#open-custom-go");
    expect(sheet.classList.contains("is-hidden")).toBe(true);
    expect($("#toast-region").textContent).toBe("Marked 26 openedUndo");
    expect(stored().live.big.opened).toBe(31);
    expect($$("#history .open-box.is-past")).toHaveLength(31);
    expect($("#history .open-title").textContent).toBe("Opened #31");
  });

  it("confirms each mark with a toast that hides itself", async () => {
    vi.useFakeTimers();
    try {
      await init(restored());
      markOpened(1);
      expect($("#toast-region").textContent).toBe("Marked 1 openedUndo");
      dispatch('.open-btn[data-open="5"]');
      expect($("#toast-region").textContent).toBe("Marked 5 openedUndo");
      expect($("#toast-region").children).toHaveLength(1);
      // Toasts with Undo stay up long enough to reach the button.
      vi.advanceTimersByTime(4999);
      expect($("#toast-region").textContent).not.toBe("");
      vi.advanceTimersByTime(1);
      expect($("#toast-region").textContent).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("undoes the last mark from the toast, restoring seed, count and history", async () => {
    await init(restored());
    markOpened(1);
    const before = stored().live.big;
    dispatch('.open-btn[data-open="5"]');
    expect(stored().live.big.opened).toBe(6);
    expect($("#toast-region .toast-art").getAttribute("src")).toMatch(/BigChestIcon\.webp$/);
    $("#toast-region .toast-undo").click();
    expect(stored().live.big).toEqual(before);
    expect($("#history-count").textContent).toBe("(1)");
    expect($("#toast-region").textContent).toBe("Undone.");
  });

  it("ignores a stale Undo once the box has moved on", async () => {
    await init(restored());
    markOpened(1);
    const undo = $("#toast-region .toast-undo");
    markOpened(1);
    const after = stored().live.big;
    undo.click();
    expect(stored().live.big).toEqual(after);
    expect($("#toast-region").textContent).toBe("Can't undo: this box changed since.");
  });

  it.each([
    ["a seed edit", () => input("#seed", 123)],
    ["a box reset", () => { dispatch("#user-menu-trigger"); dispatch("#reset-ask"); dispatch("#reset"); }],
  ])("says why Undo can't apply after %s", async (_, change) => {
    await init(restored());
    markOpened(1);
    const undo = $("#toast-region .toast-undo");
    change();
    const after = stored().live.big;
    undo.click();
    expect(stored().live.big).toEqual(after);
    expect($("#toast-region").textContent).toBe("Can't undo: this box changed since.");
  });

  it("takes the Undo down when another box is picked, so it can't change a box out of sight", async () => {
    await init(restored());
    markOpened(1);
    expect($("#toast-region .toast-undo")).not.toBeNull();
    chest("small");
    expect($("#toast-region").textContent).toBe("");
    expect(stored().live.big.opened).toBe(1);
    // Picking the same box again, or after the Undo is gone, leaves newer toasts alone.
    markOpened(1);
    chest("small");
    expect($("#toast-region .toast-undo")).not.toBeNull();
    $("#toast-region .toast-undo").click();
    chest("big");
    expect($("#toast-region").textContent).toBe("Undone.");
    expect(stored().live.small.opened).toBe(0);
  });

  it("undoes a Find route step, restoring seed, count and history and clearing the route", async () => {
    await init(restored({ ui: { cardId: "egg_Rare" } }));
    const before = stored().live.egg_Rare;
    await eggRoute();
    const steps = $$("#find-out button");
    steps.at(-1).click();
    expect(stored().live.egg_Rare.opened).toBe(steps.length);
    expect($("#toast-region").textContent).toBe(`Marked ${steps.length} openedUndo`);
    expect($("#find-out").textContent).toBe("All found!");
    $("#toast-region .toast-undo").click();
    expect(stored().live.egg_Rare).toEqual(before);
    expect(stored().targets.egg_Rare).toEqual(["Pet_GoldenRetriever"]);
    expect($('#find-items [data-base-name="Pet_GoldenRetriever"]').getAttribute("aria-pressed")).toBe("true");
    expect($("#history-count").textContent).toBe("");
    expect($("#find-out").textContent).toBe("");
    expect($("#toast-region").textContent).toBe("Undone.");
  });

  it("undoes an XP route step, restoring seed, count and history and clearing the plan", async () => {
    await init(restored({ ui: { cardId: "adventure_Zeus" } }));
    const before = stored().live.adventure_Zeus;
    await xpRoute();
    $("#xp-out button").click();
    expect(stored().live.adventure_Zeus.opened).toBe(1);
    expect($("#toast-region").textContent).toBe("Marked 1 openedUndo");
    $("#toast-region .toast-undo").click();
    expect(stored().live.adventure_Zeus).toEqual(before);
    expect($("#history-count").textContent).toBe("");
    expect($("#xp-out").textContent).toBe("");
    expect($("#toast-region").textContent).toBe("Undone.");
  });

  it("opens through an upcoming card, accepts integer seeds and validates custom counts", async () => {
    await init(restored());
    $("#out").querySelectorAll("button")[1].click();
    expect(stored().live.big.opened).toBe(2);
    input("#seed", 123);
    expect(stored().live.big.seed).toBe(123);
    expect(stored().live.big.history).toHaveLength(2);
    input("#seed", 1.5);
    expect(stored().live.big.seed).toBe(123);
    for (const value of [0, -1, 1.5]) { input("#open-custom", value); dispatch("#open-custom-go"); }
    expect(stored().live.big.opened).toBe(2);
    input("#open-custom", 3);
    dispatch("#open-custom-go");
    expect(stored().live.big.opened).toBe(5);
    dispatch('.open-btn[data-open="10"]');
    expect(stored().live.big.opened).toBe(15);
    input("#count", 0);
    expect($("#out").textContent).toContain("Boxes to show must be an integer from 1 to 200");
  });

  it("leaves a collapsed history alone and draws the current list when it opens", async () => {
    await init(restored());
    const history = $("#history");
    const before = history.innerHTML;
    const changes = [];
    new MutationObserver((records) => changes.push(...records)).observe(history, { childList: true, subtree: true });
    markOpened(2);
    await Promise.resolve();
    expect(changes).toHaveLength(0);
    expect(history.innerHTML).toBe(before);
    expect($("#history-count").textContent).toBe("(2)");
    const section = $("#history-section");
    section.open = true;
    await vi.waitFor(() => expect($$("#history .open-box.is-past")).toHaveLength(2));
    expect($("#history .open-title").textContent).toBe("Opened #2");
    section.open = false;
    section.dispatchEvent(new Event("toggle"));
    expect($$("#history .open-box.is-past")).toHaveLength(2);
  });

  it("rejects a custom batch over the field's max instead of clamping it", async () => {
    await init(restored({ ui: { cardId: "egg_Rare", count: "1" } }));
    input("#open-custom", 50000);
    dispatch("#open-custom-go");
    expect(stored().live.egg_Rare.opened).toBe(0);
    expect($("#out").textContent).toContain("How many? must be an integer from 1 to 10000");
    $("#history-section").open = true;
    input("#open-custom", 10000);
    dispatch("#open-custom-go");
    expect(stored().live.egg_Rare.opened).toBe(10000);
    expect(stored().live.egg_Rare.history).toHaveLength(100);
    expect($("#history").querySelectorAll(".open-box")).toHaveLength(100);
    expect($("#history .open-title").textContent).toBe("Opened #10000");
    expect(stored().live.egg_Rare.seed).toBe(predictChain(42, "egg_Rare", 10000).at(-1).nextSeed);
  });
});
