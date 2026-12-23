# Loot Lookout: Design Spec (v2 "Game UI")

Status: describes the UI as shipped. If code and this spec disagree, fix the code or change the spec in the same PR and explain why. How to contribute, including the anti-slop rules and test contracts, is in [CONTRIBUTING.md](../CONTRIBUTING.md).

The brief, in the owner's words: "a full UI overhaul to actually look presentable, include actual items from the game", and "a toddler must understand how to use this". An earlier attempt was rejected as "AI slop".

---

## 0. North star

The app should look like a screen inside Eatventure: bright sky-blue, chunky white panels, fat buttons that press down, and real item and chest art on saturated rarity tiles. Pictures carry the meaning. Words are labels, not explanations.

A first-time user should manage the whole flow without reading a sentence:
1. Tap **Load my save** (or **Try demo**).
2. See a box picture and the items that come out next.
3. After opening that box in the game, tap **I opened it!**.

Everything else is secondary and lives one tap away: Find, XP, Settings and the Save menu.

---

## 1. Design rules

The anti-slop rules (no SaaS hero, no beige, no eyebrow labels, no filler copy, no decorations, no paragraphs, real art only, solid lips for depth, outlines in the element's own hue, one primary action per view, no invented game facts) are in [CONTRIBUTING.md](../CONTRIBUTING.md#anti-slop-rules). Every UI change must follow them.

---

## 2. Visual tokens

These live in `src/ui/styles/tokens.css` as CSS custom properties. A few are also exposed to Tailwind v4 through `@theme` (`--font-ui` and the main colours as `--color-*`).

### 2.1 Colour

```css
/* page */
--bg-top:#5cc0ff;            /* sky gradient start */
--bg-bottom:#2a8cff;         /* sky gradient end */
--page-bg: linear-gradient(180deg, var(--bg-top) 0%, var(--bg-bottom) 100%) fixed;

/* HUD (top bar), like the game's dark top bar */
--hud:#14181f;
--hud-ink:#ffffff;
--hud-pill:#fefff0;          /* cream currency-style pill */
--hud-pill-ink:#1a252c;

/* surfaces */
--panel:#ffffff;
--panel-row:#eceff3;         /* rows inside panels */
--panel-sunk:#f3f5f8;        /* past/opened cards */
--divider:#e3e7ec;

/* text */
--ink:#1a1f26;
--ink-muted:#5f6b78;         /* passes 4.5:1 on white */
--ink-on-color:#ffffff;
--display-stroke:#003c97;    /* stroke for big white display text and small white text on blue */

/* buttons: face / lip (border, bottom lip and text stroke use the lip colour) */
--primary:#4bbeff;  --primary-lip:#1a7fc0;      /* game blue: navigation and secondary actions */
--go:#4bc25d;       --go-lip:#23802f;           /* green: "I opened it!", "Find it!", "Plan XP", "Load my save" */
--gold:#ffd746;     --gold-lip:#e0a21c;  --gold-ink:#5a3a00;  /* highlights, NEXT ribbon, "Yours!" */
--danger:#ff554b;   --danger-lip:#c42a20;       /* remove save, error box */
--ghost:#ffffff;    --ghost-lip:#b9bfc6;  --ghost-border:#d5d9de;

/* rarity: face / dark lip / light tint */
--r-common:#a7b0bd;    --r-common-dk:#6b7686;    --r-common-tint:#eef1f5;
--r-rare:#3fcf6a;      --r-rare-dk:#1f9a45;      --r-rare-tint:#dcf8e4;
--r-epic:#a64dff;      --r-epic-dk:#7426c9;      --r-epic-tint:#f0e2ff;
--r-legendary:#ffc21a; --r-legendary-dk:#d98a00; --r-legendary-tint:#fff3c9;
--r-ultimate:#ff4d5e;  --r-ultimate-dk:#c8243a;  --r-ultimate-tint:#ffe0e4;
--r-mythic:#29bffa;    --r-mythic-dk:#0b86c4;    --r-mythic-tint:#d8f3ff;
/* "None" (resource / pet food list entries) uses common */

/* box backings (box tiles, box header, XP heading) */
--box-small:#7cc8f0;  --box-big:#ffd76a;   --box-clan:#c9d2e3;  --box-pet:#e9c58f;
--box-mine:#ff9d6c;   --box-seaport:#5fd6d6; --box-space:#2f4f9e; --box-middleages:#b07a4a;
--box-alchemist:#5fd39b; --box-zeus:#2f7fe0; --box-pirate:#f2c45a;
--box-unknown:#a7b0bd;
```

**Rarity mapping.** Rare is green, not blue. This matches the game's egg sprites and the community tool. Epic is purple, Legendary gold, Ultimate red, Mythic sky blue and Common grey. CSS reads `[data-rarity="Common|Rare|Epic|Legendary|Ultimate|Mythic|None"]` and sets `--c` / `--dk` / `--tint`. For combined rarities such as "Legendary / Ultimate", the renderer writes the **first** rarity into `data-rarity`.

**Box backings.** CSS reads `[data-box="<tone>"]` and sets `--box`. The tones are the `--box-*` names above. Eggs use `egg-<rarity>` tones (`egg-common` … `egg-mythic`), which take the rarity face colour, like the egg sprites themselves. Anything else is `unknown`.

**Contrast.**
- White text on a coloured face carries a 4px `-webkit-text-stroke` and a `0 2px 0` text shadow in that face's lip colour (`paint-order: stroke fill`). This covers `.btn`, the selected tab, pressed chips, `.banner--go`, `.xp-pill`, the `#k` disc and the XP progress chip.
- Small white text on `--primary` (the `.badge--opened` badge and the selected route pill) uses a 3px `--display-stroke` outline instead: white on `#003c97` is 10.03:1, white on `--primary-lip` only 4.34:1.
- Body text is always `--ink` or `--ink-muted` on white or `--panel-row`. Error reasons use `--ink` on the error tint (13.44:1).
- Text on the sky gradient sits on a dark chip: the Start footer is `--hud-ink` on `--hud` (17.79:1).
- Form controls reach 3:1 against white and `--panel-row`: field borders and the off toggle track are `--ink-muted`, the on track is `--go-lip`.

### 2.2 Typography

- Font: **Baloo 2** variable, bundled locally through `@fontsource-variable/baloo-2` (imported in `src/app.js`). No third-party font requests at runtime.
- `--font-ui: "Baloo 2 Variable", "Baloo 2", ui-rounded, system-ui, sans-serif;`
- Line height is 1.15 for labels and headings and 1.35 for body text and one-line messages.
- Counts and numbers use `font-variant-numeric: tabular-nums`. Every number is formatted with `formatNumber` (en-US grouping, e.g. `12,345`) to match the English copy.

| Token | Size / weight | Use |
|---|---|---|
| `--t-display` | 44px / 800 (phone 36px) | Big result numbers ("+340 XP", "Found in 7 opens!") |
| `--t-title` | 30px / 800 (phone 26px) | Box name in the header, Start headline |
| `--t-h2` | 24px / 800 | Panel and sheet headings ("Pick a box", "What do you want?") |
| `--t-btn-lg` | 22px / 800 | Large buttons |
| `--t-btn` | 18px / 800 | Buttons, tabs, card titles |
| `--t-body` | 17px / 600 | Messages, rows |
| `--t-label` | 15px / 700 | Item names under tiles, box names under tiles |
| `--t-small` | 13px / 700 | Badges, seed details |

Display text (the app title in the HUD and big result numbers on coloured banners):
```css
.display-text{ color:#fff; -webkit-text-stroke:3px var(--display-stroke); paint-order:stroke fill; text-shadow:0 4px 0 var(--display-stroke); font-weight:800; }
```
On the green Find banner the stroke and shadow use `--go-lip` instead.

### 2.3 Spacing, radii, depth

```css
--s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px; --s6:32px; --s7:48px;
--radius-btn:14px; --radius-tile:16px; --radius-card:22px; --radius-sheet:28px; --radius-pill:999px;
--lip:6px;                       /* button bottom lip */
--lip-tile:5px;
--shadow-ambient: 0 10px 20px rgb(0 0 0 / .16);
--shadow-panel: 0 8px 0 rgb(0 0 0 / .10), 0 16px 30px rgb(0 0 0 / .16);
--focus: 0 0 0 4px #fff, 0 0 0 7px #1a1f26;   /* visible on blue and on white */
--tap-min:48px;
--ease-press: transform .06s ease-out, box-shadow .06s ease-out;

/* layout */
--hud-h:64px;                    /* 56px on phone */
--rail-w:300px;                  /* 240px on tablet */
```

On the dark HUD the dark half of `--focus` disappears, so HUD buttons use a gold ring (`0 0 0 3px var(--hud), 0 0 0 6px var(--gold)`).

### 2.4 Motion

- Button press: `translateY(var(--lip))` and the lip collapses. 60ms.
- Toast: slides up 12px and fades in over 150ms. Stays 2.5s, or 5s when it has an Undo button. Hover or focus holds it; when both leave, the full countdown restarts. Fades out over 150ms.
- After marking opened, the removed cards collapse (height and opacity, 180ms) and the new card 1's ribbon drops in (240ms).
- Sheets slide up (phone) or in from the right (wide screens) over 180ms.
- Box hero on the Start screen: one bounce on load (translateY -8px and back, 500ms). It does not loop.
- Box tile art lifts 3px on hover.
- Legendary, Ultimate and Mythic item tiles get a `repeating-conic-gradient` light burst behind the sprite, rotating once every 8s. This is the only looping animation, apart from busy spinners. History cards turn it off.
- `@media (prefers-reduced-motion: reduce)`: every animation and transition is off. Instant state changes only.

---

## 3. Components

Shared components live in `src/ui/styles/components.css`, with small helpers in `src/ui/components/*.js`. Feature CSS may add scoped modifiers in its own file but does not restyle these globally.

### 3.1 Buttons (`.btn`)

```css
.btn{ --face-c:var(--primary); --lip-c:var(--primary-lip);
  font:800 var(--t-btn)/1 var(--font-ui); color:#fff; min-height:52px; padding:12px 20px;
  border-radius:var(--radius-btn); border:3px solid var(--lip-c); background:var(--face-c);
  box-shadow:0 var(--lip) 0 var(--lip-c), var(--shadow-ambient);
  -webkit-text-stroke:4px var(--lip-c); paint-order:stroke fill; text-shadow:0 2px 0 var(--lip-c);
  display:inline-flex; align-items:center; justify-content:center; gap:10px; transition:var(--ease-press);
  margin-bottom:var(--lip); white-space:nowrap; }
.btn:hover{ filter:brightness(1.06); }
.btn:active{ transform:translateY(var(--lip)); box-shadow:0 0 0 var(--lip-c); }
.btn:focus-visible{ outline:none; box-shadow:0 var(--lip) 0 var(--lip-c), var(--focus); }
.btn:disabled{ --face-c:#c9cfd6; --lip-c:#a4acb5; color:#f4f6f8; text-shadow:none; -webkit-text-stroke:0; cursor:not-allowed; }
```

| Variant | Face / lip | Used for |
|---|---|---|
| `.btn--go` | `--go` / `--go-lip` | The primary action of a view: Load my save, I opened it!, Find it!, Plan XP. Also Mark opened and the Reset confirm. |
| `.btn--primary` | `--primary` / `--primary-lip` | Secondary actions: Try demo, Show 5 more, Change items, Show all, Look further, Try again, Pick more, Load another save, Mark 5/10 opened, stepper buttons, HUD buttons |
| `.btn--ghost` | `#fff` / `--ghost-lip`, ink `--ink`, border `--ghost-border`, no text stroke | I opened up to #N, Cancel, Stop, Pick fewer items, Reset this box, Change box, the sheet close X |
| `.btn--danger` | `--danger` / `--danger-lip` | Remove from this device, Remove |

Sizes:
- `.btn--lg`: min-height 64px, `--t-btn-lg`, padding 16px 28px.
- `.btn--sm`: min-height 44px, 16px font, `--lip:4px`.
- `.btn--block`: full width.
- `.btn--mini`: a non-interactive picture of a button (`pointer-events:none`, 14px, `--lip:3px`), used in the Help sheet and the Start screen's save steps.

Icon buttons (`.icon-btn`):
- A 48x48 square with radius 12px, built on the same variants. In the HUD: radius 14px, `--lip:4px`, 26px glyph.
- Glyph is a filled SVG at 24px with a `0 2px 0` drop shadow.
- Must have an `aria-label`.

An icon inside a button sits before the label (26px SVG, or a 28px sprite where a game sprite exists).

### 3.2 Panel / card (`.panel`)

- White, radius `--radius-card`, padding 16px (20px from 768px), `box-shadow: var(--shadow-panel)`.
- Rows inside a panel use `.panel-row`: `--panel-row` background, radius 12px, padding 10px 12px, no border.
- `.panel-title`: `--t-h2`, 12px below.

### 3.3 Box tile (`.box-tile`), used by the box picker

- A button holding the box art, the name and any badges. 3 per row on phone, 2 per row in the desktop and tablet rail.
- Art (`.box-art`): a square with radius 14px, a radial gradient of the box's `--box` colour and an inset darker lip. The sprite fills 76% of it with `filter: drop-shadow(0 4px 0 rgb(0 0 0 / .22))`.
- Below: the name in `--t-label`, at most 2 lines, centred.
- The tile itself is white with radius 16px, a 3px border `#e3e7ec` and a lip `0 5px 0 #c3cad2`.
- Selected state (`.is-active` with `aria-current="true"`): border becomes 4px `--primary`, lip becomes `--primary-lip`, and a 28px round check badge (white check on `--go`, white 3px border) overlaps the art's top-right corner.
- Badges (`.box-badges`) come after the name in the DOM, so the tile's accessible name reads them ("Zeus' Feast Lv 25 3 opened"). CSS places them over the art's bottom-left corner:
  - `.badge--level` "Lv 25": dark `#1a1f26` pill, white 13px/800.
  - `.badge--opened` "3 opened": `--primary` pill with a `--primary-lip` lip and a 3px `--display-stroke` text outline.
- Egg tiles add a row of up to 3 of the pets the egg hatches (26px sprites, silent).
- Unknown art: `--box-unknown` backing with the first letter of the name, 44px/800 white. Never a broken image.

### 3.4 Item tile (`.item-tile[data-rarity]`), the hero component

```css
.item-tile{ position:relative; aspect-ratio:1; border-radius:var(--radius-tile);
  background:radial-gradient(circle at 50% 42%, color-mix(in srgb,var(--c) 50%,#fff) 0%, var(--c) 62%, var(--dk) 100%);
  border:3px solid var(--dk); box-shadow:0 var(--lip-tile) 0 var(--dk), inset 0 2px 0 rgb(255 255 255 / .35);
  display:grid; place-items:center; }
.item-tile img{ width:84%; height:84%; object-fit:contain; filter:drop-shadow(0 4px 0 rgb(0 0 0 / .22)); }
```
- Sizes: on phone, always 3 per row. On desktop, at least 104px, auto-fill, at most 6 per row. History tiles are up to 68px; mini tiles (`.item-tile--mini`) are 48px.
- Name sits **under** the tile: `--t-label`, `--ink`, centred, at most 2 lines with an ellipsis.
- Rarity word: in a `.item-rarity` element that is **visually hidden** (`.sr-only`); items with rarity "None" read "Resource". The tile also gets `title="<Name> · <Rarity>"`. Colour carries rarity for sighted users.
- Quantity (pet food only): `.item-quantity` sits bottom-right inside the tile and reads `x150` in white 22px/800 with `-webkit-text-stroke:5px #3a2a1a; paint-order:stroke fill`. It is `aria-hidden`; an `.sr-only` "Quantity 150" follows it.
- Vault key drops: a gold `.badge` "Key" at the top-left.
- Wanted item (Find routes): `.item-row[data-hit="yes"]` gets a 4px `--gold` ring (`outline:4px solid var(--gold); outline-offset:2px`) and a gold pill badge "Yours!" overlapping the top edge.
- Legendary, Ultimate and Mythic: a `::before` light burst behind the sprite (see Motion), off under reduced motion.
- White sprites (chef hats, pearls, white apron) still read well because tiles are never white.
- Image fallback: the coloured tile with the name's initials (`.item-fallback`).
- Find picker tiles (`.item-chip`, `aria-pressed`): a picked item gets the 4px gold ring, a 30px green check badge at the top-right and its name in `--gold-ink`.

### 3.5 Opening card (`.open-box`)

A `.panel` (`<article>`) that represents one opening. The box header already names the box, so a card only carries what changes.

**Header row (`.open-head`):**
- Card 1: a gold **NEXT** ribbon sitting on the top border (`aria-hidden`; the card title "Next box" is `.sr-only`).
- Later cards: a round number disc `.open-number` reading "#2" (at least 44px, `--primary` face, 3px `--primary-lip` border, outlined white text, `aria-label="Opening 2"`).
- Adventure openings add a "Lv 24" pill (`.open-level`: dark `#1a1f26`, white 20px/800, 36px tall; 22px and 40px on card 1). XP plan steps also add a green "+85 XP" pill (`.xp-pill`).
- Seed details sit in a closed `<details class="prediction-details"><summary>Prediction details</summary>…</details>`, reading "Seed 123 · Next seed 456 · Key roll 14". It is `display:none` unless Settings "Show seed details" is on (`body[data-details="on"]`), so its summary is out of the Tab order too. The summary is at least 48px tall.

**Body:** an item tile grid (`ul.item-grid > li.item-row`).

**Footer:** exactly one `.open-card-btn` button.
- Card 1: `.btn--go .btn--lg .btn--block` reading **I opened it!** (`title="Marks this box opened"`).
- Card k: `.btn--ghost .btn--sm` reading **I opened up to #k** (`title="Marks k boxes opened"`). Full width on phone.
- After a click that replaces the cards, keyboard focus moves to the new first card's button.

**Card 1 styling:** a 4px `--gold` border, an 8px `--gold-lip` lip and the ribbon. Cards 2 and later have the default panel style.

**Past cards (`.is-past`, in the Opened history):**
- `--panel-sunk` background, a 3px `--divider` border, no lip.
- Tiles up to 68px with `filter: saturate(.6)`, no light burst.
- Title "Opened #12" in `--ink-muted`. No button.

**Find routes** reuse the same cards. After the first card, consecutive cards with no wanted item fold into one `<details>` ("Show 3 more boxes").

**Constraint:** no other `<button>` may be added inside an opening card, Find route step or XP step. Use `<details>` for disclosure.

### 3.6 Tabs (`.seg-tabs`)

- A white pill bar (radius 999px, padding 6px, lip `0 5px 0 #c3cad2`) holding up to three tabs: **Next**, **Find**, **XP**. From 768px the bar is at most 520px wide, left-aligned.
- Each tab is a pill button at least 48px tall, with a 26px glyph (in `--primary`) and a word.
- Selected tab: `--primary` face, white text outlined in `--primary-lip`, white glyph, inner lip `inset 0 -4px 0 var(--primary-lip)`.
- Unselected: transparent, `--ink`; `--panel-row` on hover.
- WAI-ARIA tablist semantics: arrow keys, Home and End move between visible tabs. The XP tab exists only for adventure boxes; otherwise it gets `is-hidden`, and the app falls back to Next.

### 3.7 Sheets (`.sheet`), for Settings, Save menu and Help

- A `.sheet-layer` holding a backdrop `.sheet-backdrop` (`rgb(10 20 40 / .45)`) and a `div.sheet[role=dialog][aria-modal=true][aria-labelledby]`. Shown and hidden with `is-hidden` on the layer. Do not use `<dialog>.showModal()`, because jsdom support is unreliable.
- **Phone (under 768px):** a bottom sheet, full width, top radius `--radius-sheet`, max-height 88dvh, scrollable, with padding-bottom `calc(16px + env(safe-area-inset-bottom))`. A grab handle bar (40x5px, `#d5d9de`) sits on top.
- **768px and up:** a right drawer, 420px wide, full height, left radius `--radius-sheet`. Its padding keeps clear of the notch and home indicator: `max(20px, safe-area-inset-top)`, `max(20px, safe-area-inset-right)` and `calc(24px + safe-area-inset-bottom)`.
- Header (`.sheet-head`): sticky while the sheet scrolls, with a centred title in `--t-h2` and a neutral square close X (`.icon-btn.btn--ghost.sheet-close`, `aria-label="Close"`) at top-right.
- Behaviour, from `src/ui/components/sheet.js`:
  - `openSheet(id, trigger)` moves focus to the first focusable element (the close X) and traps Tab inside. Controls inside a closed `<details>` are skipped; its `<summary>` still counts.
  - While a sheet is open, `.skip-link`, `.hud` and `#main-content` are `inert`.
  - Escape, a backdrop click, the X or any `[data-sheet-action]` button calls `closeSheet(id)`, which returns focus to the trigger.
  - The trigger's `aria-expanded` is kept in sync.

### 3.8 Toast (`.toast`)

- One region `#toast-region` (`role=status`, `aria-live=polite`), fixed at bottom-centre above the safe area, and above the sticky action bar when one shows.
- The toast is a dark `#1a1f26` pill, white 18px/700. On the left: a 28px green check disc, or a 32px picture (the box art for marking toasts). Max width 92vw.
- An optional action button (`.toast-undo`) sits on the right: a white pill, 16px/800, at least 48px tall.
- API: `showToast(text, doc, { art, action })` from `src/ui/components/toast.js`, where `action` is `{ label, onClick }`. A new toast replaces the current one. It auto-hides after 2500ms, or 5000ms with an action. Hover or focus holds it. It returns the toast element, whose `dismiss()` takes it down unless a newer toast replaced it.

### 3.9 Stepper (`.stepper`)

- Layout: `[–] [ 25 ] [+]`.
  - Minus and plus are `.icon-btn.btn--primary`, 48px, `--lip:4px`.
  - The middle is the real `<input type=number>`, 72x48px, centred 22px/800, on `--panel-row` with a 3px `--ink-muted` border and no spin buttons.
  - A visible `<label>` sits above or beside it (numeric inputs must keep a real `<label>`).
- Wired by `initSteppers(root)` from `src/ui/components/stepper.js`. The buttons carry `data-step-for="<inputId>"` and `data-step="-1|1"`.
- On click, the value is stepped (an empty field starts from `min`), clamped to the input's `min`/`max`, set, and then `input` and `change` events are dispatched, so existing handlers run unchanged.
- Buttons get `aria-label="Decrease <label>"` / `"Increase <label>"`, without the label's trailing `?` or `:` ("Decrease How many").

**Fields and toggles.** `.field` is a 48px-tall number box, 800 18px centred, with a 3px `--ink-muted` border (96px wide; 120px in a Settings row; 150px for `.field--wide`). `.toggle` is a 56x32px switch: an `--ink-muted` track when off, `--go-lip` when on, with a 24px white knob and a larger invisible hit area. An invalid Settings field (`aria-invalid="true"`) gets a `--danger` border on the `--r-ultimate-tint` background.

### 3.10 Chips (`.chip`)

- Pill buttons, 44px tall, white with a 3px border `#d5d9de`, a lip `0 4px 0 #c3cad2` and 16px/800 text.
- Pressed state (`aria-pressed=true`): `--primary` face, `--primary-lip` border and lip, white text outlined in `--primary-lip`.
- Rarity chips show a 14px dot in the rarity colour before the word.
- `bindChipsToSelect(groupEl, selectEl)` from `src/ui/components/chips.js` keeps a chip row in sync with a visually hidden `<select>`, which stays the source of truth.

### 3.11 Empty state (`.empty`)

- Centred inside the panel: one line in `--t-body`/700 ink.
- The history and XP empty states add a 72px sprite above it (`opacity:.55`, `filter:grayscale(.3)`).
- Never more than one line of text. An action, if any, sits below as a single button.

### 3.12 Status, spinner, banner and error

- `.status-line`: one line, `--t-body`, muted; hidden when empty. Busy lines show a 20px spinner (a 3px CSS ring in the button colour): blue while loading a save or searching in Find, green while planning XP. The busy Find line is a white pill.
- `.banner`: a rounded block (radius 18px) used for results, `--panel-row` with ink by default.
  - `.banner--go`: `--go` face with a 6px `--go-lip` lip and outlined white text, for success ("Found in 7 opens!", "+340 XP").
  - `.banner--gold`: `--gold` with `--gold-ink`, for "best so far" and stopped notes.
  - The Find miss banner and the flat XP banner (same or less XP) are white.
- Errors (`.error-box`, `role=alert`): `--r-ultimate-tint` background, 3px `--danger` border, radius 14px, a 26px red "!" disc on the left. A lead line in `--ink`/800, then the reason on the same line in `--ink`, 600 weight, `--t-label`.

### 3.13 Sticky action bar (`.action-bar`), phone only

- Fixed at the bottom, white, top radius 22px, `box-shadow: 0 -6px 0 rgb(0 0 0 / .06), 0 -10px 24px rgb(0 0 0 / .12)`, padding `12px 16px calc(12px + env(safe-area-inset-bottom))` (wider where the side safe areas need it).
- Holds the current tab's primary action: Find it! (with the picked sprites and count) or Plan XP, and its Stop button. The Find bar hides while a result shows; the XP bar hides while a plan shows.
- Content scrolls under it. While one is on screen, the body gets `padding-bottom` for it and the toast moves up above it.
- On desktop the same block is a plain white card in the page flow.
- The Start screen's buttons use the `.welcome-actions.action-bar` block too, but it stays in the panel flow on phone (see 4.5).

---

## 4. Layout

### 4.1 App frame

The HUD top bar `.hud` is `--hud-h` tall (64px, 56px on phone) plus the top safe area, `--hud` background, sticky, with a 4px `#07090c` lip below it that casts a shadow once the page scrolls. It contains:
- Left:
  - Phone, Box screen only: a back icon button (`aria-label="Back to boxes"`).
  - Otherwise: the 36px BigChestIcon (32px on phone) plus "Loot Lookout" in display text at 22px (20px on phone, 18px at 374px and below).
- Right:
  - The session pill `#session-label`, a cream `--hud-pill` pill with dark text: "Demo" or "My save". Hidden before a save loads, and on the phone Boxes screen at 420px and below.
  - The help button (`?` glyph, `aria-label="Help"`).
  - The Settings gear (`aria-label="Settings"`).
  - The Save menu button `#user-menu-trigger` (`aria-label="Save options"`): a floppy glyph and the word "Save", which hides below 390px.
  - These are all `.icon-btn.btn--primary`. Settings and Save are shown only once a save is loaded. Before load, only Help shows.

Page background is the sky gradient. Content panels float on it. The browser theme colour matches the HUD (`#14181f`).

### 4.2 Desktop (1024px and up)

```
┌ HUD ─────────────────────────────────────────────────────────────┐
├──────────────┬───────────────────────────────────────────────────┤
│ Box rail     │  Box header (art 72 on backing, name, Lv stepper)  │
│ 300px, white │  Tabs: [Next] [Find] [XP]                          │
│ panel, scroll│  Panel content, max-width 820px                    │
│ "Pick a box" │                                                    │
│ 2-col tiles  │                                                    │
└──────────────┴───────────────────────────────────────────────────┘
```

- The frame is at most 1144px wide (rail 300 + gap 24 + main 820), centred.
- The rail is a sticky white panel 16px below the HUD, at most `calc(100dvh - 96px)` tall. Its list scrolls inside it and fades out at the bottom.
- The main column has 24px padding around the frame.
- The box header shows the box art (72px), the name in `--t-title` and, for adventures, the **Level** stepper. On Find and XP it is compact and drops the stepper, since those tabs have their own level fields.

### 4.3 Tablet (768–1023px)

Same as desktop, but the rail is 240px, still with 2-column tiles.

### 4.4 Phone (under 768px)

The frame uses two "screens" on `#workspace`, through `data-screen="boxes|box"` (CSS only; never `is-hidden`). `body[data-screen]` mirrors it.
- **boxes:** the rail fills the screen as a 3-column grid with the heading "Pick a box" (exposed as the page's level-1 heading on this screen). The box header and panels are hidden.
- **box:** the rail is hidden. The HUD shows the back arrow instead of the brand. The box header (64px art, 44px when compact) gets a ghost "Change box" button (`aria-label="Change box"`) that also goes back to Boxes. Tabs are sticky under the HUD on a strip of sky. Panels are full-width with 12px gutters.

After a save loads, the app goes straight to `data-screen="box"` for the first box in the save. The user immediately sees drops and can go back to choose another box. The browser Back button on the Box screen returns to Boxes (`history.pushState` with `#boxes` / `#box`). A reload on `#boxes` stays on Boxes.

### 4.5 Start screen (no save)

A centred single column, max-width 520px, on the sky background:
1. HUD with title.
2. A white panel containing:
   - BigChestIcon at 168px on a gold backing disc (200px, `--box-big` gradient, 4px `--gold-lip` border, lip)
   - the headline
   - the Load and Demo buttons
   - the import status line (loading or error)
   - the lock line
   - the "What's a save file?" `<details>`
3. The footer below the panel, as a dark chip.

On phone the panel fills the screen, with the chest and headline centred above the buttons. There is one `.welcome-actions.action-bar` block, so exactly one `#welcome-load-save` and one `#load-demo`; on phone CSS keeps it in the panel flow rather than pinning it to the viewport.

---

## 5. Full flow and exact copy

This is the copy as shipped. Do not add words. Straight apostrophes are allowed; use the ellipsis character "…". Numbers below are examples.

### 5.1 Start
| Element | Copy |
|---|---|
| HUD title | Loot Lookout |
| Headline | See what's in your next box. |
| Primary button (`#welcome-load-save`; `#load-save` in the demo banner) | Load my save |
| Secondary button (`#load-demo`) | Try demo |
| Lock line (lock glyph) | Your save stays on this device. |
| Disclosure summary | What's a save file? |
| Disclosure body: 4 picture rows | (file glyph) Copy your Eatventure save (.json) to this device. / (mini Load my save button) Tap it and pick the file. / (lock glyph) It's read here, never uploaded. / (mini Try demo button) No file? Try the demo. |
| Footer | Fan-made. Not affiliated with Eatventure or Lessmore. |
| File input label (`#save`, hidden) | Choose an Eatventure save file |
| Loading | Reading savegame.json… (real file name) |
| Error: no boxes | No boxes found in this save. |
| Error: bad file | That's not an Eatventure save. + a "How?" link that opens the disclosure |
| Error: read failure | Couldn't open that file. |

### 5.2 Boxes
| Element | Copy |
|---|---|
| Heading | Pick a box |
| Group headings (sentence case, hidden when empty) | Boxes · Adventures · Events · Pets |
| Level badge | Lv 25 |
| Opened badge | 3 opened |
| Demo banner (top of rail / Boxes screen) | Demo save · [Load my save] |
| Session pill | Demo / My save |

### 5.3 Box: Next tab
| Element | Copy |
|---|---|
| Tab labels | Next · Find · XP |
| Level stepper label (adventure only) | Level |
| Card 1 ribbon | NEXT |
| Card 1 title (sr-only) | Next box |
| Card k title | #k (`aria-label`: "Opening k") |
| Adventure level pill | Lv 24 |
| Card 1 button | I opened it! |
| Card k button | I opened up to #k |
| More button (below `#out`) | Show 5 more |
| More at the cap (200) | Disabled, label "That's all" |
| Empty, before a save | Load a save to see your next boxes. |
| Toast after marking (box art + Undo) | Marked 1 opened / Marked 5 opened |
| Toast after Undo | Undone. |
| Undo after the box moved on | Can't undo: this box changed since. |
| Toast when the browser can't store progress (once per session) | Can't save on this device. Your progress will be lost when you close this page. |
| `#open-status` (sr-only live region) | Nothing opened yet. / 3 opened so far. |
| History summary | Opened (12) |
| History card title | Opened #12 |
| History empty | Nothing opened yet. |
| Seed details summary / text | Prediction details / Seed 123 · Next seed 456 · Key roll 14 |

The history list is drawn only while its `<details>` is open, and redrawn when it opens.

### 5.4 Box: Find tab
| Element | Copy |
|---|---|
| Heading | What do you want? |
| Search placeholder / label | Search items |
| Rarity chips (only rarities the box drops; the row hides when fewer than 2) | All · Common · Rare · Epic · Legendary · Ultimate · Mythic |
| Empty, before a save | Load a save to pick items. |
| Action, 0 picked (disabled) | Pick an item |
| Action, 1+ picked | Find it! (with up to 4 picked sprites and "3 picked", `#find-selected`, beside it) |
| Picked row while searching or showing a result | (picked sprites) [Change items] |
| Running | Looking… / Looking… · 12,345 checked |
| Stop button | Stop |
| Stopping | Stopping… |
| Found banner | Found in 7 opens! / Found in 1 open! |
| Route toggle (adventure, two different routes) | Fastest · 7 opens / Fewest keys · 6 keys |
| Wanted badge | Yours! |
| Folded plain steps | Show 3 more boxes |
| Step cards | as on the Next tab: NEXT or #k, "Lv 12" on adventures, I opened it! / I opened up to #k |
| Toast after opening along a route (box art + Undo) | Marked 3 opened |
| All collected | All found! |
| All collected action | Pick more |
| Not found | Not in the next 10 opens. (sr-only: "Missing: Bronze Ring, Penguin.") |
| Not-found actions (in `#find-actions`, outside `#find-out`) | Look further (only below the max) · Pick fewer items |
| Stopped with routes | Stopped early. Best so far: |
| Stopped without route | Stopped. + [Try again] |
| Search limit hit, with routes | Hit the search limit. Best so far: |
| Search limit hit, no route | Hit the search limit. + [Pick fewer items] |
| Settings changed (error) | Your chest settings changed. Search again to update the steps. |
| Box has no items | Nothing to find in this box. |
| No search match | No match. + [Show all] |

### 5.5 Box: XP tab (adventure only)
| Element | Copy |
|---|---|
| Heading (with the adventure's art) | Get the most XP |
| Stepper 1 (`#xp-openings`, 1–1000, with the key sprite) | Keys I have |
| Stepper 2 (`#xp-maxlevel`, with the adventure's art) | My top level |
| Button | Plan XP |
| Estimate (nothing under 3 seconds) | Takes about 10 seconds / Takes about 3 minutes / Takes about 1.5 hours / Far too long. Try fewer keys or a lower top level. |
| Heavy estimate (over 20 seconds, `data-heavy=yes`) | same text, in `--gold-ink` |
| Running | Planning… / Planning… · 5 opens deep |
| Stop / stopping | Stop / Stopping… |
| Result banner, more XP | +340 XP / More XP than always opening at Lv 60 |
| Same | Same XP / As always opening at Lv 60 |
| Less | 40 XP less / Than always opening at Lv 60 |
| Comparison tooltip | 1,200 XP in 4 openings |
| Chips | 4 opens · (key sprite) 1 bonus key · Best so far (title "Hit the opening limit") · Stopped early |
| Progress chip | 2 of 4 done / Plan done! |
| Step cards | NEXT or #k, "Lv 12" pill and "+85 XP" pill; I opened it! / I opened up to #k |
| Toast after opening steps (box art + Undo) | Marked 2 opened |
| No plan | No plan found. Try more keys or a higher level. |
| Stopped, no plan | Stopped. |
| Any stopped run (in `#xp-actions`, outside `#xp-out`) | Try again |

### 5.6 Settings sheet (gear)
Sections, top to bottom. A section hides when all its rows are hidden. Errors show in the sheet's own `#settings-error` box and mark the field `aria-invalid`.

| Row | Copy |
|---|---|
| Title | Settings |
| Mark many: heading (Big Box art) | Mark many opened |
| Mark many: presets | Mark 5 opened · Mark 10 opened |
| Mark many: custom (`#open-custom`, 1–10000, default 25, + `#open-custom-go`) | How many? · Mark opened |
| Preview count (`#count`, 1–200) | Boxes to show |
| Key drop chance (`#vault`, adventure only, with the current adventure's key sprite) | Key drop % |
| Find section (adventure only) | Find: highest level · Find: max opens |
| XP section (adventure only) | XP: max opens (placeholder "None") |
| Advanced (closed `<details>`) | Advanced: Seed · Show seed details |

### 5.7 Save menu (Save button)
| Element | Copy |
|---|---|
| Title | My save |
| File line | savegame.json (or "Demo save") |
| Buttons | Load another save · Reset this box · Remove from this device (red) |
| Reset confirm | Back to your save? Opened list clears. [Reset] [Cancel] |
| Reset toast | Box reset. |
| Remove confirm | Remove your save from this device? [Remove] [Cancel] |

### 5.8 Help sheet (? icon)
Title: **How it works**. Six rows, each a picture on the left plus one sentence. These are rows, not numbered cards.
- BigChestIcon on its backing: "Pick a box."
- A Rare and a Legendary mini item tile: "See what comes out, in order."
- A mini green "I opened it!" button picture (a non-interactive span): "Opened it in the game? Tap **I opened it!**"
- A blue search disc and an Epic pet tile: "**Find** shows when your item comes."
- A gold star disc and the Zeus adventure art: "**XP** plans the most XP for your keys."
- A green lock disc: "Your save stays on this device."

### 5.9 Errors (generic)
- `.error-box` text: **Oops! That didn't work.**, followed by the specific reason on the same line.
- Number errors name the field by its visible label: "Enter a valid number for Level.", "Enter a value for Boxes to show.", "Keys I have must be an integer from 1 to 1000". A field with no upper bound says "of at least 1".
- Other reasons include "Load a save file or try the demo first.", "Choose at least one item to find.", "Choose an adventure chest to plan for more XP." and "Key drop chance must match your preview settings."

---

## 6. Code structure

**Markup.**
- `index.html` contains only `<head>`, the skip link, `<div id="app-root"></div>` and the script.
- `src/ui/shell.js` exports `shellMarkup()` and `mountShell(root)`. It assembles `src/ui/views/*.html` (imported with `?raw`) by replacing `{{slot:<name>}}` markers and `{{BASE}}` (set to `import.meta.env.BASE_URL`). Slots resolve recursively: `next-panel.html` hosts `{{slot:history}}`, and `settings-sheet.html` hosts `{{slot:settings-next}}`, `{{slot:settings-marking}}`, `{{slot:settings-find}}` and `{{slot:settings-xp}}`.
- Each tab panel `<section role="tabpanel">` lives in its own partial: `#panel-predict` in next-panel.html, `#panel-find` in find-panel.html, `#panel-xp` in xp-panel.html.
- The rail renders one `.box-grid[data-box-group]` per group (boxes, adventures, events, eggs) inside `#box-rail-list`. `navigation.js` hides empty groups.
- `#user-panel-loggedin` is the HUD group holding the Settings and Save buttons, hidden until a save loads.
- `#xp-vault` is a hidden mirror of `#vault` inside settings-xp.html; the route-safety tests drive it. Never show two key drop fields.

**Styles.** `src/ui/styles.css` contains only `@import "tailwindcss";` plus one `@import` per file in `src/ui/styles/`: `tokens.css`, `base.css`, `components.css`, then one file per area (`shell`, `welcome`, `box-picker`, `opening-card`, `item-tile`, `history`, `marking`, `save-menu`, `find`, `xp`, `settings`, `help`, `error`), and `mobile.css` last.

**Render.** `src/ui/render.js` is a barrel re-exporting `src/ui/render/{dom,items,opening-card,predictions,history,chest-list,item-picker,find-result,xp-path,error}.js`.

**App.** `src/app.js` mounts the shell, then calls each module's `init*()` from `src/app/{chrome,navigation,session,predict,marking,save-menu,find,xp-planner,settings,help}.js`, then `startSession()` and `registerServiceWorker()`. `state.js`, `dom.js` and `routes.js` hold shared state, DOM helpers and route safety.

**Components.** `src/ui/components/{toast,sheet,stepper,chips}.js`, with tests in `tests/components/*.test.js`.
