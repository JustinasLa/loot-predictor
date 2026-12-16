// Predict upcoming chest contents from a savegame export.
//
//   node tools/predict.mjs <savegame.json> [cardId] [count] [options]
//
// With no cardId, lists every chest/egg found in the save.

import { readFileSync } from "node:fs";
import { parseSavegame } from "../src/save/parse.js";
import { predictChain } from "../src/loot/simulate.js";
import { validateInteger, validateLevel, validateVaultPercentage } from "../src/validation.js";

const USAGE = "usage: node tools/predict.mjs <savegame.json> [cardId] [count] [--vault <0-100>] [--level <1-100>] [--json]";
const SUPPORTED_CHEST_IDS = [
  "small", "big", "clan", "pet",
  "event_SeaPort", "event_Space", "event_Mine", "event_MiddleAges", "event_Alchemist",
  "adventure_Zeus", "adventure_Pirate",
  "egg_Rare", "egg_Epic", "egg_Legendary", "egg_Ultimate",
];

function helpText() {
  return [
    USAGE,
    "       node tools/predict.mjs --help",
    "",
    "Predict upcoming chest contents from a savegame export.",
    "With no cardId, lists every chest/egg found in the save.",
    `Supported chest IDs: ${SUPPORTED_CHEST_IDS.join(", ")}`,
    "Options:",
    "  --vault <0-100>  vault key drop percentage (adventure chests only; default 0)",
    "  --level <1-100>  replay level (adventure chests only; default save level)",
    "  --json           print the predicted chain as JSON",
    "Example:",
    "  node tools/predict.mjs savegame.json big 5",
  ].join("\n");
}

function parseArgs(args) {
  const positional = [];
  const options = { vaultPercentage: 0, vaultProvided: false, level: undefined, levelProvided: false, json: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--json") {
      options.json = true;
      continue;
    }
    if (arg === "--vault" || arg === "--level" || arg.startsWith("--vault=") || arg.startsWith("--level=")) {
      let name = arg;
      let value;
      if (arg.includes("=")) {
        name = arg.slice(0, arg.indexOf("="));
        value = arg.slice(arg.indexOf("=") + 1);
      } else {
        value = args[++i];
      }
      if (value === undefined) throw new Error(`missing value for ${name}`);
      if (name === "--vault") {
        options.vaultPercentage = validateVaultPercentage(Number(value));
        options.vaultProvided = true;
      } else {
        options.level = validateLevel(Number(value));
        options.levelProvided = true;
      }
      continue;
    }
    if (arg.startsWith("--") || (positional.length === 0 && arg.startsWith("-") && arg !== "-")) {
      return { unknownOption: arg };
    }
    positional.push(arg);
  }
  return { positional, options };
}

function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg === "-h" || arg === "--help")) {
    console.log(helpText());
    return 0;
  }
  const parsed = parseArgs(args);
  if (parsed.unknownOption) {
    console.error(`unknown option: ${parsed.unknownOption}`);
    console.error(USAGE);
    return 1;
  }
  const { positional, options } = parsed;
  const [file, cardId, countArg] = positional;
  if (!file) {
    console.error(USAGE);
    return 1;
  }

  const states = parseSavegame(readFileSync(file, "utf8"));

  if (!cardId) {
    if (options.json) {
      console.log(JSON.stringify(states, null, 2));
      return 0;
    }
    console.log("chests found in save:\n");
    for (const [id, st] of Object.entries(states)) {
      const lvl = st.level ? `  level=${st.level}` : "";
      const opened = st.openedCount != null ? `  opened=${st.openedCount}` : "";
      console.log(`  ${id.padEnd(20)} seed=${String(st.initialSeed).padStart(11)}${opened}${lvl}`);
    }
    console.log("\nrerun with a cardId to predict, e.g.:");
    console.log(`  node tools/predict.mjs "${file}" big 5`);
    return 0;
  }

  if (!Object.hasOwn(states, cardId)) {
    console.error(`no such chest in save: ${cardId}`);
    console.error(`available: ${Object.keys(states).join(", ")}`);
    return 1;
  }
  if ((options.vaultProvided || options.levelProvided) && !cardId.startsWith("adventure_")) {
    console.error("--vault and --level are only valid for adventure chests");
    return 1;
  }
  const state = states[cardId];

  const count = countArg === undefined ? 5 : validateInteger(Number(countArg), "count", 1, 10000);
  const chain = predictChain(state.initialSeed, cardId, count, {
    level: options.level ?? state.level,
    vaultPercentage: options.vaultPercentage
  });

  if (options.json) {
    console.log(JSON.stringify(chain, null, 2));
    return 0;
  }

  console.log(`${cardId}  seed=${state.initialSeed}  next ${count} opens\n`);
  for (const open of chain) {
    console.log(`open #${open.open}  (seed ${open.seed})`);
    for (const item of open.items) console.log(`    ${item.name}`);
    if (open.keyRoll !== undefined) console.log(`    [keyRoll ${open.keyRoll}]`);
    console.log(`    -> nextSeed ${open.nextSeed}`);
  }
}

let exitCode;
try {
  exitCode = main();
} catch (error) {
  console.error(error.message);
  exitCode = 1;
}
if (exitCode !== undefined) process.exit(exitCode);
