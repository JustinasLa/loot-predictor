# Loot Lookout

> See what's in your next Eatventure box.

Loot Lookout is a loot predictor for Eatventure. Load your save and it shows, in order, the exact items each of your boxes, eggs and adventure chests will drop, with the real game art, names and rarity colours.

Everything runs in the browser. Your save is read on your own device, never uploaded, and never changed. Try it at [justinasla.github.io/loot-predictor](https://justinasla.github.io/loot-predictor/), or tap **Try demo** to explore without a save.

![Next drops for the Big Box](docs/screenshots/next-desktop.png)

## Features

- **Next drops** — every upcoming opening, in order, with the real item art on rarity-coloured tiles.
- **One-tap tracking** — tap **I opened it!** after opening a box in the game to stay in step, with **Undo** for mistakes.
- **Find an item** — tap the pictures of the items you want and see how many openings away they are.
- **XP planner** — for Zeus and Pirate adventures, picks the level for each opening that earns the most XP, vault keys included.
- **Every box** — Big, Small, Pet and Club boxes, eggs, event boxes and adventure chests.
- **Private by design** — the tracker is stored only in your browser, and **Remove from this device** clears it.
- **Built for phones** — the layout follows the phone you play on, and works just as well on desktop.

| Find an item | XP planner |
| --- | --- |
| <img src="docs/screenshots/find-phone.png" width="300" alt="Find: a penguin found in 8 opens from an Epic Egg, with the next opening's card"> | <img src="docs/screenshots/xp-phone.png" width="300" alt="XP planner for Zeus' Feast: 4 keys, top level 25, a plan worth 40 more XP"> |

## Getting your save

Loot Lookout needs your Eatventure save file: the file the game keeps your progress in. You copy it to the phone or computer you open Loot Lookout on, then tap **Load my save** and pick it.

- **What it looks like.** A `.json` text file. It starts with a base64 hash, then the game's JSON, so it may not look like JSON when you open it. That's expected: Loot Lookout skips the hash.
- **What it reads.** Only the box, egg and adventure seeds (and adventure levels) inside the save. If the file has none, you see "No boxes found in this save."
- **Where to find it.** This project does not document where Eatventure stores the file on Android or iOS, or how to copy it off your phone. That depends on your device and how you back up the game.
- **Privacy.** The file is read in your browser, never uploaded and never changed. Loot Lookout keeps the box seeds, what you mark as opened and your settings in your browser's storage, until you tap **Remove from this device**.

If loading fails:

| Message | What it means |
| --- | --- |
| That's not an Eatventure save. | The file isn't an Eatventure save. Tap **How?** for the steps. |
| No boxes found in this save. | It is a save, but it has no boxes, eggs or adventure chests Loot Lookout knows. |
| Couldn't open that file. | The browser couldn't read the file. Try copying it again. |

No save to hand? Tap **Try demo** to explore with a made-up one.

## License

Loot Lookout's code is released under the [MIT License](LICENSE). Copyright (c) 2026 Justinas Launikonis.

The license covers this project's original code and documentation only. Eatventure and its game artwork in `public/assets/items/` belong to Lessmore GmbH and their respective rights holders, and are not covered by it; see [asset sources and attribution](docs/ASSETS.md).

Want to help? Read [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Created by [Justinas Launikonis](https://github.com/JustinasLa).

Game artwork from [Eatventure](https://apps.apple.com/us/app/eatventure/id1600871388) by Lessmore GmbH, via the [1vcian/ev](https://github.com/1vcian/ev) reference implementation. Item names were checked against [Eatventure Tools](https://eatventuretools.app/) and the [Eatventure Wiki](https://eatventure.fandom.com/wiki/Clothing).

Loot Lookout is an unofficial fan tool, not affiliated with Eatventure or Lessmore.

## Documentation

[Technical documentation](docs/TECHNICAL.md): how predictions work, running locally, tests, the CLI and library use.

The [design spec](docs/DESIGN.md) covers the UI, [CONTRIBUTING.md](CONTRIBUTING.md) the rules for pull requests, and [asset sources](docs/ASSETS.md) record where every image comes from.
