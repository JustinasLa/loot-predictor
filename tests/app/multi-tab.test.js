// @vitest-environment jsdom
// Two open tabs share one tracker: a tab takes the other's newer save
// instead of writing its own stale copy over it.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../src/solver/xp-path.js", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, findOptimalXpPath: vi.fn(actual.findOptimalXpPath) };
});
vi.mock("../../src/solver/find-items.js", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, findAllPathsAsync: vi.fn(actual.findAllPathsAsync), findItemLinearAsync: vi.fn(actual.findItemLinearAsync) };
});

import { $, KEY, stored, input, chest, init, restored, setupApp, xpRoute } from "../helpers/app-harness.js";
import { predictChain } from "../../src/loot/simulate.js";

setupApp();

// Each test imports a fresh app onto the same window; drop the earlier
// tests' storage listeners so only this test's app hears the event.
const listeners = [];
beforeEach(() => {
  const add = window.addEventListener.bind(window);
  vi.spyOn(window, "addEventListener").mockImplementation((type, listener, options) => {
    if (type === "storage") listeners.push(listener);
    add(type, listener, options);
  });
});
afterEach(() => {
  for (const listener of listeners.splice(0)) window.removeEventListener("storage", listener);
});

/** Writes `value` the way another tab would, then tells this tab. */
function otherTab(value, key = KEY) {
  const json = value === null ? null : JSON.stringify(value);
  if (json === null) localStorage.removeItem(key);
  else localStorage.setItem(key, json);
  window.dispatchEvent(new StorageEvent("storage", { key, newValue: json }));
}

/** The tracker another tab has after marking `times` openings on Big Box. */
function marked(times, ui = { cardId: "big", count: "5" }) {
  const state = restored({ ui });
  const opens = predictChain(42, "big", times);
  state.live.big = {
    ...state.live.big, seed: opens.at(-1).nextSeed, opened: times,
    history: opens.map((open, i) => ({ ...open, open: i + 1 })).reverse(),
  };
  return state;
}

describe("another open tab", () => {
  it("shows the other tab's marks and never writes the stale tracker back", async () => {
    await init(restored());
    const newer = marked(3);
    otherTab(newer);
    expect($("#history-count").textContent).toBe("(3)");
    expect($("#seed").value).toBe(String(newer.live.big.seed));
    // Taking the change doesn't echo a write back to the other tab.
    expect(stored().ui.count).toBe("5");
    input("#count", 7);
    expect(stored().live.big).toEqual(newer.live.big);
    expect(stored().ui.count).toBe("7");
  });

  it("ignores other keys, and a change that leaves the tracker as it is", async () => {
    await init(restored({ ui: { cardId: "adventure_Zeus" } }));
    await xpRoute();
    otherTab({ unrelated: true }, "something-else");
    otherTab({ ...stored(), ui: { cardId: "big", count: "9" } });
    expect($("#xp-out button")).not.toBeNull();
    expect($("#current-chest-name").textContent).not.toBe("Big Box");
  });

  it("moves to another box when the other tab loaded a save without this one", async () => {
    await init(restored({ ui: { cardId: "adventure_Zeus" } }));
    const other = restored({ ui: { cardId: "big" } });
    other.saved = { big: other.saved.big };
    other.live = { big: other.live.big };
    otherTab(other);
    expect($("#current-chest-name").textContent).toBe("Big Box");
    expect($('#box-rail-list [data-card-id="adventure_Zeus"]')).toBeNull();
    chest("big");
    expect(Object.keys(stored().live)).toEqual(["big"]);
  });

  it.each([
    ["the other tab removed the save", restored(), null],
    ["this tab has nothing loaded", undefined, restored()],
  ])("reloads when %s", async (_, start, other) => {
    await init(start);
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });
    otherTab(other);
    expect(reload).toHaveBeenCalledOnce();
  });
});
