# Technical documentation

How Loot Lookout predicts drops, and how to run, test and reuse it. For the user-facing overview, see the [README](../README.md).

## How it works

- **PRNG**: the engine does not use an LCG. It uses C#'s `System.Random`
  (Knuth subtractive / lagged Fibonacci), which Mono ships and which the
  persisted per-chest `Seed` is fed into. Ported draw for draw in
  `src/rng/unity-random.js`.
- **Draw order**: per item, draw 1 picks the prize type from a weighted table,
  draw 2 picks the item inside that rarity pool. After the last item, one final
  draw produces the seed persisted for the *next* open. That trailing draw is
  why chests chain.
- **Loot tables**: mapped empirically from logged openings (`src/loot/tables.js`).
- **Savegame**: the file is prefixed with a base64 integrity hash before the
  JSON body, so the parser slices from the first `{` to the last `}`.

## Searches

### Best XP path

Adventure chests let you choose a level per open, and the level you pick for
open #1 changes every draw after it. So the best route is a search, not a
per-open choice: a weak first open at a low level can set up a much better
second one. Vault keys refund an opening, so a path can run deeper than the
free-openings budget suggests. With a high vault percentage, refunds can make
that tree endless, so `findOptimalXpPath` stops after 10,000,000 simulated
openings unless `maxNodes` is supplied, marks the result `truncated` and
returns the best route found so far.

### Find an item

Interactive Find searches remain cancellable and stop after 100,000 simulated
openings. A stopped or limited run explicitly marks its results as incomplete;
its routes are the best found so far. A run that does not find every target
returns `partial`: each target it did find, with the opening number and seed
where it first appeared. An adventure search also returns the `closest` route
to those targets. Library callers can set `maxNodes` on the async search APIs,
while the synchronous APIs retain an unlimited node budget unless one is
supplied. Targets must be an array of item IDs the chest can drop (an adventure
chest's vault key counts when the vault percentage is above 0); anything else
throws before any simulation. Targets match item IDs across all listed rarities.

## Run

Use Node.js 24 LTS. The tooling also supports Node.js 22 (22.12 or later)
and Node.js 26 or later.

    npm ci
    npm run dev

## Tests

    npm test
    npm run test:watch
    npm run test:coverage

The suite checks C# PRNG reference draws, loot tables and seed chaining,
savegame parsing, session persistence, both solvers, DOM rendering, app flows,
and the CLI. Save fixtures are synthetic; no real savegame files are needed.

Coverage includes every JavaScript file under `src/` and the CLI under `tools/`.
Golden-chain tests pin exact items and next seeds for every chest and egg card
across three opens, plus adventure checks at levels 4, 24, 39, 59 and 100 with
a vault percentage.
Each file must reach **100% statements, branches, functions, and lines**.
`npm run test:coverage` writes an HTML report to `coverage/index.html` and JSON
reports alongside it. CI runs the same coverage check before building.

## CLI

    node tools/predict.mjs <savegame.json> [cardId] [count] [--vault <0-100>] [--level <1-100>] [--json]

`count` defaults to 5 (at most 10,000). `-h` or `--help` prints usage, the
supported chest IDs and an example; any other unknown option is rejected.

With no `cardId`, it lists every chest and egg in the save:

    $ node tools/predict.mjs savegame.json
    chests found in save:

      small                seed=  102938475  opened=37
      big                  seed=    1839201  opened=12
      adventure_Zeus       seed=  774451920  opened=88  level=42
      adventure_Pirate     seed=   49281773  opened=5  level=17
      egg_Epic             seed=  662310945

With a `cardId`, it walks the chain:

    $ node tools/predict.mjs savegame.json big 3
    big  seed=1839201  next 3 opens

    open #1  (seed 1839201)
        Equipment: Body_Apron_Purple (Epic)
        Equipment: Hat_Cashier (Common)
        Equipment: Hat_Cashier_Blue (Common)
        Equipment: Tool_SoupSpoon (Common)
        Equipment: Body_Apron_Purple (Epic)
        Equipment: Hat_Chef_Black (Epic)
        -> nextSeed 660464753
    open #2  (seed 660464753)
        ...

Adventure chests also report the key roll, which is consumed whether or not the
vault percentage is high enough for a key to drop:

    $ node tools/predict.mjs savegame.json adventure_Zeus 2
    adventure_Zeus  seed=774451920  next 2 opens

    open #1  (seed 774451920)
        Equipment: Ring_Rubber (Common)
        Equipment: Ring_Plaster (Common)
        Equipment: Ring_Plaster (Common)
        Equipment: Ring_Onion (Rare)
        [keyRoll 14]
        -> nextSeed 1814281912

Adventure-only options: `--vault <0-100>` sets the vault percentage, so key
drops show up as `Zeus Vault Key` / `Pirate Vault Key` items (default 0), and
`--level <1-100>` previews a replay level other than the save's unlocked level.

`--json` prints the `predictChain` result (or, with no `cardId`, the parsed
chest states) as JSON for scripting:

    $ node tools/predict.mjs savegame.json adventure_Zeus 3 --vault 20 --level 39 --json

## Library use

```js
import { readFileSync } from "node:fs";
import { parseSavegame } from "./src/save/parse.js";
import { predictChain } from "./src/loot/simulate.js";
import { findItemLinear } from "./src/solver/find-items.js";

const states = parseSavegame(readFileSync("savegame.json", "utf8"));

// Next 5 opens of the big chest.
const chain = predictChain(states.big.initialSeed, "big", 5);

// Cheapest route to a specific item, walking the chain.
const route = findItemLinear(states.big.initialSeed, "big", ["Hat_ChefTall"], {
  limit: 10000
});
```

Chest ids: `small`, `big`, `clan`, `pet`, `adventure_Zeus`, `adventure_Pirate`,
`event_*` (`SeaPort`, `Space`, `Mine`, `MiddleAges`, `Alchemist`), and
`egg_Rare` / `egg_Epic` / `egg_Legendary` / `egg_Ultimate`.

## Layout

- `src/rng/unity-random.js`: PRNG reimplementation
- `src/loot/tables.js`: loot table data, mapped empirically
- `src/loot/items.js`: card-id splitting and the item pools each chest can drop
- `src/loot/simulate.js`: draw order and chest/egg/adventure simulation
- `src/loot/xp.js`: per-item XP values
- `src/save/parse.js`: savegame parsing
- `src/solver/xp-path.js`: max-XP replay search
- `src/solver/find-items.js`: cheapest-path item hunt
- `src/solver/yield-to-host.js`: MessageChannel scheduler that keeps long searches responsive
- `src/storage.js`, `src/validation.js`: session persistence and input checks
- `src/app.js`: entry point; mounts the shell and calls each area's `init*()`
- `src/app/*.js`: UI wiring, one module per area (`chrome`, `navigation`,
  `session`, `predict`, `marking`, `save-menu`, `find`, `xp-planner`,
  `settings`, `help`), plus shared `state`, `dom` and `routes` (route safety)
- `src/register-sw.js`: registers the offline service worker
  (`public/sw.js`) in production builds
- `src/ui/shell.js`, `src/ui/views/*.html`: page markup, one file per area
- `src/ui/render.js`, `src/ui/render/*.js`: DOM rendering, re-exported from
  the `render.js` barrel
- `src/ui/components/*.js`: toast, sheet, stepper and chips
- `src/ui/styles.css`, `src/ui/styles/*.css`: styles, one file per area,
  imported by `styles.css`
- `src/ui/presentation.js`: item IDs to display names and game art
- `src/ui/demo.js`: the synthetic demo save
- `tools/predict.mjs`: CLI

## Notes

The demo and screenshots use a synthetic savegame; their seeds and drops are
examples, not anyone's real save.

See also the [design spec](DESIGN.md), [contributing rules](../CONTRIBUTING.md) and [asset sources and attribution](ASSETS.md).
