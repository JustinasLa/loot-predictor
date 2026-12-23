# Contributing

Thanks for helping with Loot Lookout. This page lists the rules every pull request must follow. The [design spec](docs/DESIGN.md) describes the UI as shipped, and the [technical docs](docs/TECHNICAL.md) cover how predictions work and how to run the project.

By contributing, you agree that your contribution is licensed under the project's [MIT License](LICENSE). Do not add game artwork or other material you have no right to share; see [asset sources](docs/ASSETS.md).

## Before you open a pull request

Use Node.js 24 LTS, 24.15 or later (22.22.2+ and 26+ also work).

    npm ci
    npm run test:coverage
    npm run build

Both commands must pass. CI runs the same checks.

- **Coverage is 100%, per file.** Every JavaScript file under `src/` and the CLI under `tools/` must reach 100% statements, branches, functions and lines (`perFile` thresholds in `vitest.config.js`). A new file needs its own tests.
- **One topic per PR.** Explain what changed and why. If the change touches the UI, say which DESIGN.md sections it affects.
- **Keep the docs true.** If code and DESIGN.md disagree, fix the code or change the spec in the same PR and explain why. Copy changes update DESIGN.md §5.
- **Check the UI at two sizes.** For UI changes, look at 390x844 and 1280x800 and check the result against the anti-slop rules below.
- **Don't change prediction behaviour by accident.** RNG, loot tables, solvers and save parsing are covered by golden tests (`tests/golden.test.js`). A change there needs a reason and evidence.

## Anti-slop rules

These are hard rules. A reviewer rejects the PR if any is broken.

1. No SaaS landing-page hero: no split hero with marketing copy beside an illustration, no feature grids, and no "how it works 01 / 02 / 03" step cards.
2. No beige, cream-paper or forest-green palette. The page is sky blue. Panels are white. Colour comes from the game art and the rarity tiles.
3. No small uppercase letter-spaced eyebrow labels. The only uppercase text in the app is the **NEXT** ribbon on the first opening card.
4. No cutesy taglines or filler copy. Banned examples include "A little less guessing", "Big chef energy", "Your next great find", "Let's find the good stuff" and "Your loot, a little clearer". Any similar phrase is also banned.
5. No decorations: no tilted or floating card collages, sparkle glyphs (✨, ★ used as decoration), concentric circles, orbit rings, blobs, noise textures or glassmorphism.
6. No paragraphs. A label has 6 words or fewer. An empty state or status message is one line. The Help sheet and the Start screen's save steps are the only places with more than one line, and even there each row is one sentence next to a picture.
7. Use real art, not icon fonts. Boxes, items, eggs, keys and pet food always use the real sprites in `public/assets/items/*.webp`. For pure controls (back, close, gear, search, plus, minus, check, star), use chunky filled SVG glyphs. No thin-stroke line icon sets and no emoji.
8. No blurred "soft UI" shadows as the main depth cue. Depth comes from a solid bottom lip (`0 6px 0 <darker same hue>`). A faint ambient shadow may sit under the lip.
9. No black comic outlines. Borders and text strokes use a darker shade of the element's own hue (`--display-stroke` for small white text on blue).
10. One primary action per view, and it must be the biggest and most saturated thing on that view.
11. Do not invent game facts. Show only rarity, names and quantities that come from the data.

## Test contracts

The app tests drive the real markup, so these must hold:

- **Ids.** Keep every id that `src/app/*.js` wires. The `is-hidden` class is the show/hide mechanism.
- **Labels.** Every numeric input has a real `<label>`, because `numberField` reads `labels[0]` and error messages use its text.
- **Structure.**
  - One direct child per box tile in the rail grids, per item in `#find-items`, and per card in `#out`.
  - `#out.children.length` equals the "Boxes to show" count.
- **Buttons in result containers.** Do not add buttons inside `#out` cards, `#find-out` or `#xp-out` beyond the one mark button per card or step. Extra actions go in sibling containers (`#find-actions`, `#xp-actions`). Use `<details>` for disclosure.
- **Preset mark buttons.** `.open-btn[data-open]` buttons keep names matching `/mark|track|simulate/i` that contain their number.
- **Route safety.** The "settings changed" guard in `src/app/routes.js` must never be weakened: detached buttons and routes solved for an older seed or other settings must never change a box.
- **Copy.** Copy that tests assert may change only if the test is updated in the same PR, and DESIGN.md §5 too.

Tests build the page through `tests/helpers/html.js`; app tests share `tests/helpers/app-harness.js`.

## Shared files

Most files belong to one area of the app (see the [Layout](docs/TECHNICAL.md#layout) list). These are shared, so change them with care and say why in the PR:

- `src/ui/styles/tokens.css`, `base.css` and `components.css`. Feature CSS adds scoped modifiers in its own file; it does not restyle shared components globally.
- `src/ui/components/*`, `src/ui/render/dom.js` and the `src/ui/render.js` barrel.
- `src/app/state.js`, `src/app/dom.js` and `src/app/routes.js`.
- `src/ui/shell.js`, `src/app.js` and `src/ui/styles.css`. `src/app.js` only calls `init*()`; behaviour goes in the area's own `src/app/<module>.js`. Cross-module calls go through exported functions: add an export to your own module rather than reaching into another.
- `tests/helpers/*`, `tests/app/route-safety.test.js` and `tests/app/numeric.test.js`.
