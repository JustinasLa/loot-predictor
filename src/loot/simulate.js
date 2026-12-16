import { UnityRandom } from "../rng/unity-random.js";
import { LOOT_TABLES, ADVENTURE_LOOT_RATES, ITEM_POOLS } from "./tables.js";
import {
  validateSeed, validateInteger, validateLevel, validateVaultPercentage, validateCardId
} from "../validation.js";

// Draw order per chest, exactly as the engine consumes it:
//   per item: draw 1 -> prize type (weighted), draw 2 -> item within pool
//   after all items: one final draw -> the seed persisted for the NEXT open
// That trailing draw is why chests chain: nextSeed feeds the following open.
// Pet boxes skip pool draws because each egg rarity has one possible item.

export function determinePrizeType(roll, table) {
  let cumulativeWeight = 0;
  for (const item of table) {
    cumulativeWeight += item.weight;
    if (roll < cumulativeWeight) return item.result;
  }
  return table[table.length - 1].result;
}

function poolNameFor(prize, eventType) {
  let poolName = prize.rarity;
  if (prize.type === "Pet Egg") poolName += "Egg";
  if (eventType === "Zeus" || eventType === "Pirate") {
    poolName += "_" + eventType;
  } else if (prize.rarity === "Ultimate" && eventType && eventType != "pet_box") {
    poolName += "_" + eventType;
  }
  return poolName;
}

function specificItem(prize, itemRoll, eventType) {
  let itemName = "N/A", baseName = "", actualRarity = prize.rarity;

  if (prize.type === "Pet Food") {
    itemName = `${itemRoll} Pet Food`;
    baseName = "PetFood";
    actualRarity = "Common";
  } else {
    const poolName = poolNameFor(prize, eventType);
    const pool = ITEM_POOLS[poolName] || [];
    baseName = pool[itemRoll] || `${poolName}_NotFound`;
    itemName = `${prize.type}: ${baseName} (${prize.rarity})`;
  }

  return { itemName, itemRoll, baseName, rarity: actualRarity };
}

export function getSpecificItem(rng, prize, eventType = null) {
  if (prize.type === "Pet Food") return specificItem(prize, rng.range(6, 15), eventType);
  if (eventType == "pet_box") return specificItem(prize, 0, eventType);
  const pool = ITEM_POOLS[poolNameFor(prize, eventType)] || [];
  return specificItem(prize, rng.range(0, pool.length), eventType);
}

export function simulateChestOpening(seed, config, eventType = null) {
  if (config === LOOT_TABLES.event) validateCardId(`event_${eventType}`);
  const rng = new UnityRandom(seed);
  const items = [];

  for (let i = 0; i < config.itemsPerChest; i++) {
    const typeRoll = rng.range(0, config.totalWeight);
    const prize = determinePrizeType(typeRoll, config.table);
    const { itemName, itemRoll, baseName, rarity } = getSpecificItem(
      rng,
      prize,
      config.title == "Pet Box" ? "pet_box" : eventType
    );
    items.push({ name: itemName, typeRoll, itemRoll, baseName, rarity });
  }

  if (config.title === "Pet Box") {
    items.push({
      name: "150 Pet Food", typeRoll: "Guaranteed", itemRoll: "150",
      baseName: "PetFood", rarity: "Common"
    });
  }

  return { items, nextSeed: rng.range(0, 2147483648) };
}

export function simulateEggOpening(seed, rarity) {
  validateCardId(`egg_${rarity}`);
  const rng = new UnityRandom(seed);
  const pool = ITEM_POOLS[rarity + "Pet"];
  const itemRoll = rng.range(0, pool.length);
  const baseName = pool[itemRoll];
  const itemName = `Pet: ${baseName} (${rarity})`;
  return {
    items: [{ name: itemName, typeRoll: "N/A", itemRoll, baseName, rarity }],
    nextSeed: rng.range(0, 2147483648)
  };
}

function adventureTable(levelData) {
  const table = [];
  let totalWeight = 0;
  for (const [rarity, rate] of Object.entries(levelData.rates)) {
    const weight = Math.round(rate * 10000);
    table.push({ result: { type: "Equipment", rarity }, weight });
    totalWeight += weight;
  }
  return { table, totalWeight };
}

// One adventure chest consumes two samples per prize (type and item rolls),
// then one for the vault key and one for the next seed. Levels with the same
// prize count consume the same draws, so a seed's samples can be shared by all
// of them instead of re-initializing UnityRandom for every level.
export function drawAdventureSamples(seed, items) {
  validateInteger(items, "items", 1);
  const rng = new UnityRandom(seed);
  const samples = new Array(items * 2 + 2);
  for (let i = 0; i < samples.length; i++) samples[i] = rng.sample();
  return samples;
}

const adventureSampleCache = new Map();

function cacheAdventureSamples(seed, samples) {
  adventureSampleCache.delete(seed);
  adventureSampleCache.set(seed, samples);
  if (adventureSampleCache.size > 8) {
    adventureSampleCache.delete(adventureSampleCache.keys().next().value);
  }
}

// Pre-draw the samples a seed's adventure levels need, so calls for each level
// of the same opening can reuse them instead of initializing UnityRandom again.
export function prepareAdventureChestSamples(seed, items) {
  validateInteger(items, "items", 1);
  const cached = adventureSampleCache.get(seed);
  if (cached && cached.length >= items * 2 + 2) {
    cacheAdventureSamples(seed, cached);
    return cached;
  }
  const samples = drawAdventureSamples(seed, items);
  cacheAdventureSamples(seed, samples);
  return samples;
}

function adventureChestFromSamples(samples, level, eventType, vaultPercentage) {
  const levelData = ADVENTURE_LOOT_RATES[level - 1];
  const { table, totalWeight } = adventureTable(levelData);
  const needed = levelData.items * 2 + 2;
  if (samples.length < needed) throw new RangeError(`adventure samples must have at least ${needed} entries`);
  let cursor = 0;
  const nextSample = () => samples[cursor++];
  const range = (min, max) => min + Math.floor(nextSample() * (max - min));
  const items = [];

  for (let i = 0; i < levelData.items; i++) {
    const typeRoll = range(0, totalWeight);
    const prize = determinePrizeType(typeRoll, table);
    let itemRoll;
    if (prize.type === "Pet Food") itemRoll = range(6, 15);
    else if (eventType == "pet_box") itemRoll = 0;
    else {
      const pool = ITEM_POOLS[poolNameFor(prize, eventType)] || [];
      itemRoll = range(0, pool.length);
    }
    const item = specificItem(prize, itemRoll, eventType);
    items.push({ name: item.itemName, typeRoll, itemRoll, baseName: item.baseName, rarity: item.rarity, level });
  }

  // The key roll is always consumed, regardless of vault percentage.
  const keyRoll = range(0, 100);
  if (keyRoll < vaultPercentage) {
    items.push({
      name: `${eventType} Vault Key`,
      baseName: eventType === "Zeus" ? "ZeusKeyIcon" : "PirateKeyIcon",
      rarity: "Common", typeRoll: "Vault", itemRoll: "Key", level
    });
  }

  return { items, nextSeed: range(0, 2147483648), keyRoll, keyDropsAt: keyRoll + 1 };
}

export function simulateAdventureChestFromSamples(samples, level, eventType, vaultPercentage = 0) {
  validateLevel(level);
  validateCardId(`adventure_${eventType}`);
  validateVaultPercentage(vaultPercentage);
  return adventureChestFromSamples(samples, level, eventType, vaultPercentage);
}

export function simulateAdventureChestOpening(seed, level, eventType, vaultPercentage = 0) {
  validateLevel(level);
  validateCardId(`adventure_${eventType}`);
  validateVaultPercentage(vaultPercentage);
  const levelData = ADVENTURE_LOOT_RATES[level - 1];
  const needed = levelData.items * 2 + 2;
  const cached = adventureSampleCache.get(seed);
  const samples = cached && cached.length >= needed
    ? cached
    : drawAdventureSamples(seed, levelData.items);
  return adventureChestFromSamples(samples, level, eventType, vaultPercentage);
}

// Walk one chest forward `count` times, chaining seed -> nextSeed.
export function predictChain(seed, cardId, count, opts = {}) {
  validateSeed(seed);
  validateCardId(cardId);
  validateInteger(count, "count");
  if (cardId.startsWith("adventure_")) {
    validateLevel(opts.level ?? 1);
    validateVaultPercentage(opts.vaultPercentage ?? 0);
  }
  const out = [];
  let current = seed;

  for (let i = 0; i < count; i++) {
    let result;

    if (cardId.startsWith("egg_")) {
      result = simulateEggOpening(current, cardId.slice(4));
    } else if (cardId.startsWith("adventure_")) {
      const eventType = cardId.slice(10);
      result = simulateAdventureChestOpening(
        current, opts.level ?? 1, eventType, opts.vaultPercentage ?? 0
      );
    } else if (cardId.startsWith("event_")) {
      result = simulateChestOpening(current, LOOT_TABLES.event, cardId.slice(6));
    } else {
      const config = LOOT_TABLES[cardId];
      result = simulateChestOpening(current, config);
    }

    out.push({ open: i + 1, seed: current, ...result });
    current = result.nextSeed;
  }

  return out;
}
