# Qi — cultivation idle game

Single-player idle/incremental cultivation game set in the world of **[SERIES]**.
100% static (no backend, accounts, analytics or ads). Deployed to GitHub Pages at `/qi/`.

## Commands

```bash
bun install            # deps (lockfile: bun.lock)
bun run dev            # Vite dev server → http://localhost:5173/qi/
bun test               # unit tests (bun:test, root = src/)
bun run typecheck      # tsc --noEmit (strict)
bun run build          # production build → dist/
bun run e2e            # Playwright smoke tests (builds + previews on :4173)
bun run check          # typecheck + test + build
BALANCE_REPORT=1 bun test src/core/balance-report.test.ts   # print pacing per realm
```

CI (`.github/workflows/deploy.yml`) runs typecheck → unit → build → e2e on every push/PR,
and deploys `dist/` to Pages only from `main` after all pass.

## Stack (fixed)

Bun · TypeScript strict · Vite · React 19 · break_infinity.js · idb-keyval · zod · Playwright.
**Ask before adding any other dependency.**

## Architecture rules (non-negotiable)

```
src/
  core/     pure game logic — NO React, DOM, Date.now(), Math.random(), save/ or ui/ imports
  content/  game data (realms, techniques, upgrades, flavor, balance, credits) + zod schema
  save/     persistence, versioning, migrations, export/import (no ui/ or React)
  ui/       React components, hooks, styles, canvas effects
public/assets/  icons/ (game-icons.net SVGs), sprites/ (future pixel art)
e2e/        Playwright specs
```

- The game is a reducer: `apply(state, action, now) => newState` (`core/apply.ts`).
  Every state change is an `Action` (`core/actions.ts`). Time is always passed in.
  Invalid actions return the **same object** (React can skip re-render).
- `tick(state, dtMs)` = live loop; `offlineProgress(state, elapsedMs)` = one step, capped
  at `balance.offlineCapMs` (12h). They must agree (tested). Qi/sec only changes on
  actions, so both are linear in time — keep it that way, or update the equivalence test.
- Randomness: mulberry32 state in `GameState.rng`, advanced via `nextRandom` in core.
  UI-only randomness (particles) may use `Math.random()`.
- Content is data: core iterates `CONTENT.*`; adding a realm/technique/upgrade never
  touches core. New *kinds* of upgrade effect need a schema union member + a selector.
- Layer boundaries and forbidden APIs are enforced by `src/core/architecture.test.ts`.
- `ui/game/store.ts` is the only place UI touches game state: `dispatch(action)` calls
  `apply(…, Date.now())` and emits `FxEvent`s for visual effects.

### State flow in the browser
`GameProvider` (`ui/game/GameContext.tsx`) loads the save → `RETURN_FROM_SECLUSION`
(offline popup if ≥ 60s and > 0 Qi) → 100ms `TICK` interval while visible. Hidden tab:
no ticks; on return the absence goes through the offline path (cap applies). Gaps > 5s
between ticks are also treated as absences. Saves: every 10s, 500ms after any
purchase/breakthrough, on `visibilitychange→hidden` and `pagehide`.

## How to add content

1. Edit the relevant file in `src/content/` (`realms.ts`, `techniques.ts`, `upgrades.ts`,
   `flavor.ts`). Ids are kebab-case and must be unique; `unlock` refers to a realm id +
   0-based stage.
2. Icons: drop a game-icons.net SVG into `public/assets/icons/<name>.svg` (strip the black
   background `<path d="M0 0h512v512H0z"/>`, set `fill="currentColor"`) and add a line to
   `src/content/credits.ts`. The content test fails if an icon is missing or uncredited.
3. Run `bun test` (zod validation + cross-references) and
   `BALANCE_REPORT=1 bun test src/core/balance-report.test.ts` to check pacing.
4. New log/flavor keys emitted by core go in `LOG_KEYS` (`core/log.ts`) **and** `flavor.ts`.

Renaming or removing an id that existing saves reference: saves tolerate unknown
techniques/upgrades (dropped on load) but a rename loses progress — write a migration.

## How to add a save migration

Any change to the shape of `GameState`/`PlainState` (new field, rename, type change):

1. Bump `STATE_VERSION` in `src/core/state.ts`.
2. Add `migrations[OLD]` in `src/save/migrations.ts` — keyed by the **source** version,
   returning `{ ...s, version: OLD + 1, … }`. Never edit a released migration.
3. Update `PlainStateSchema` in `src/save/schema.ts` and `newGame`/`toPlain`/`fromPlain`.
4. Fixtures: keep `fixtures/v{OLD}.json` as-is (it is the old format). Generate
   `fixtures/v{NEW}.json` from a simulated game (see the one-off script pattern:
   `simulate()` from `core/testing/sim.ts` → `toEnvelope()` → JSON).
5. `bun test` — `migrations.test.ts` checks a migration + fixture exists for every version
   and that every fixture migrates to the current version and validates.

On load, a save that needs migration is first copied to `backup:pre-migration`. Unreadable
saves are copied to `backup:corrupt` and never overwritten without the player choosing to.
Import / hard reset copy the old save to `backup:pre-replace`.

## Conventions

- Numbers: `Decimal` (break_infinity) for Qi and anything that can grow; plain `number`
  for counts. Format only via `ui/format.ts` (`formatNumber`, `formatDuration`).
- Tests live next to code as `*.test.ts`. Test-only helpers go in `core/testing/`.
- `data-testid` attributes are used by e2e — keep them stable.
- Respect reduced motion: use `useReducedMotion()`; no shake/flash/drift when it is on.
- Commit per milestone with a clear message; CI must be green before deploy.
