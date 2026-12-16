// Predict upcoming chest contents from a savegame export.
//
//   node tools/predict.mjs <savegame.json> [cardId] [count] [options]
//
// With no cardId, lists every chest/egg found in the save.

import { readFileSync } from "node:fs";
import { parseSavegame } from "../src/save/parse.js";
import { predictChain } from "../src/loot/simulate.js";
import { CHEST_ID_MAP, EGG_RARITY_MAP } from "../src/loot/tables.js";
import { validateInteger, validateLevel, validateVaultPercentage } from "../src/validation.js";

const USAGE = "usage: node tools/predict.mjs <savegame.json> [cardId] [count] [--vault <0-100>] [--level <1-100>] [--json]";
const HELP = `${USAGE}

  cardId         chest or egg to predict; omit to list the save's chests
  count          openings to predict, 1 to 10000 (default 5)
  --vault <n>    adventure vault percentage, so key drops are shown (default 0)
  --level <n>    adventure replay level (default: the save's unlocked level)
  --json         print machine-readable JSON instead of text
  -h, --help     show this help

chest ids: ${[...Object.values(CHEST_ID_MAP), ...Object.values(EGG_RARITY_MAP)].join(", ")}

example: node tools/predict.mjs savegame.json adventure_Zeus 3 --vault 20 --level 39`;

// Empty strings would otherwise read as zero.
const number = (value) => (value?.trim() ? Number(value) : NaN);

function parseArgs(argv) {
  const args = { positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") args.help = true;
    else if (arg === "--json") args.json = true;
    else if (arg === "--vault" || arg === "--level") args[arg.slice(2)] = argv[++i] ?? "";
    // Negative numbers stay positional so the count check can reject them.
    else if (/^--?[a-z]/i.test(arg)) throw new Error(`unknown option: ${arg}\n${USAGE}`);
    else args.positional.push(arg);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(HELP);
    return 0;
  }
  const [file, cardId, countArg] = args.positional;
  if (!file) {
    console.error(USAGE);
    return 1;
  }

  const states = parseSavegame(readFileSync(file, "utf8"));

  if (!cardId) {
    if (args.json) {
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
  const state = states[cardId];

  const count = countArg === undefined ? 5 : validateInteger(Number(countArg), "count", 1, 10000);
  if (!cardId.startsWith("adventure_") && (args.vault !== undefined || args.level !== undefined)) {
    throw new Error("--vault and --level apply to adventure chests only");
  }
  const chain = predictChain(state.initialSeed, cardId, count, {
    level: args.level === undefined ? state.level : validateLevel(number(args.level)),
    vaultPercentage: args.vault === undefined ? 0 : validateVaultPercentage(number(args.vault))
  });

  if (args.json) {
    console.log(JSON.stringify(chain, null, 2));
    return;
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
