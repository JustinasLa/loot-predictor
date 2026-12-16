import { describe, expect, it } from "vitest";
import { predictChain } from "../src/loot/simulate.js";
import { CHEST_ID_MAP, EGG_RARITY_MAP } from "../src/loot/tables.js";
import { GOLDEN_CHAINS, GOLDEN_SCENARIOS } from "./golden-chains.fixture.js";

describe("golden prediction chains", () => {
  it("pins exact items and next seeds for every card and adventure level", () => {
    for (const scenario of GOLDEN_SCENARIOS) {
      const actual = predictChain(
        scenario.startSeed,
        scenario.cardId,
        scenario.count,
        scenario.options,
      );
      expect(actual, scenario.name).toEqual(GOLDEN_CHAINS[scenario.name]);
    }
  });

  it("covers every chest and egg card plus multi-item mythic adventures", () => {
    const cardIds = [
      ...new Set([...Object.values(CHEST_ID_MAP), ...Object.values(EGG_RARITY_MAP)]),
    ];
    for (const cardId of cardIds) {
      expect(
        GOLDEN_SCENARIOS.some((scenario) => scenario.cardId === cardId),
        cardId,
      ).toBe(true);
    }
    expect(
      GOLDEN_SCENARIOS.filter((scenario) => scenario.options.vaultPercentage > 0)
        .map((scenario) => scenario.options.level),
    ).toEqual(expect.arrayContaining([4, 24, 39, 59, 100]));
    expect(
      GOLDEN_SCENARIOS.some((scenario) =>
        predictChain(scenario.startSeed, scenario.cardId, scenario.count, scenario.options)
          .some((open) => open.items.some((item) => item.baseName === "PetFood")),
      ),
    ).toBe(true);
  });
});
