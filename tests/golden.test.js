import { describe, expect, it } from "vitest";
import { predictChain } from "../src/loot/simulate.js";
import { CHEST_ID_MAP, EGG_RARITY_MAP } from "../src/loot/tables.js";
import golden from "./golden-chains.json";

// Exact draws captured from the engine port. A refactor that changes draw
// order for any chest, pool or adventure level fails here even at full coverage.
describe("golden chains", () => {
  it("cover every supported chest and egg", () => {
    const covered = new Set(golden.map(({ cardId }) => cardId));
    expect([...Object.values(CHEST_ID_MAP), ...Object.values(EGG_RARITY_MAP)].filter((id) => !covered.has(id))).toEqual([]);
  });

  it.each(golden.map((entry) => [entry.cardId, entry.seed, entry.level ?? "-", entry]))(
    "%s from seed %s at level %s", (cardId, seed, level, { opens, ...opts }) => {
      const chain = predictChain(seed, cardId, opens.length, opts);
      expect(chain.map((open) => ({
        items: open.items.map((item) => item.name),
        ...(open.keyRoll !== undefined && { keyRoll: open.keyRoll }),
        nextSeed: open.nextSeed
      }))).toEqual(opens);
    });
});
