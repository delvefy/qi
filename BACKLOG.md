# Backlog

Prioritised roadmap. Each item should fit in one session. ✅ = done.

## v0 — foundation ✅
- ✅ Core reducer, tick/offline, seeded RNG, 5 realms / 6 techniques / 10 upgrades
- ✅ IndexedDB saves, migrations, export/import, hard reset
- ✅ Ink & jade UI, particles, aura, breakthrough flash/shake, tweening, reduced motion
- ✅ Unit + e2e tests, CI → GitHub Pages

## v1 — lore from the books
1. **Series identity**: real title, series name, tagline in `content/meta.ts`; favicon/glyph.
2. **Canon realms**: real realm/stage names, descriptions, glyphs, aura colors.
3. **Canon techniques**: rename/re-describe the 6 techniques in the books' terms.
4. **Voice pass on flavor text**: rewrite `flavor.ts` from book excerpts; 3+ variants per key.
5. **Realm intro scrolls**: one-time parchment modal per new realm (new log key + UI).
6. **Character/sect select (cosmetic)**: pick a sect at start; changes aura palette + flavor.
7. **More stages / realms**: extend past Soul Transformation; rebalance with the sim test.
8. **Balance pass**: target curve per realm, add a slower "idle player" sim profile.

## v2 — prestige & long-term
1. **Reincarnation (prestige)**: reset realm/techniques for Karma based on peak reached
   (new state fields → save v2 migration).
2. **Karma tree**: 8–12 permanent nodes (content-driven, new effect types).
3. **Achievements**: content-defined conditions over stats; toast + Achievements tab.
4. **Tribulation events**: rare timed events (seeded RNG) — e.g. "Heavenly Lightning:
   click 20 times in 10s for ×3 Qi for 60s".
5. **Wandering encounters**: random event cards with 2 choices (flavor-heavy).
6. **Buy-max QoL**: keyboard shortcuts (Space = meditate, B = breakthrough), auto-buy unlock.
7. **Bulk breakthrough statistics**: chance history chart on Stats.

## v3 — cloud save (still no backend of our own)
1. **Save to file**: download/upload `.qisave` (in addition to the string).
2. **Cloud save via GitHub Gist or Dropbox OAuth (PKCE)**, opt-in, manual sync + conflict
   dialog comparing `savedAt` and `totalQiEarned`.
3. **Multiple save slots**.

## v4 — monetization (tasteful, optional)
1. **Links to the books**: "Read the story" section on Credits + realm scrolls deep-link
   to the book where that realm appears.
2. **Supporter pack**: cosmetic aura palettes / cultivator skins unlocked by a code
   (validated offline via signed code; no accounts).
3. **Portals**: build targets for itch.io / CrazyGames / Poki (separate Vite mode, SDK
   adapters isolated behind an interface in `ui/platform/`).
4. **Tip jar / Ko-fi link**.

## v5 — PWA & mobile
1. **PWA**: manifest, icons, service worker (offline play, update prompt).
2. **Mobile polish**: haptics on breakthrough, larger tap targets, landscape layout.
3. **Pixel-art sprites**: cultivator + realm backdrops in `public/assets/sprites/`.
4. **Sound**: ambient guqin loop + breakthrough gong (toggle, respects reduced motion).
5. **Notifications**: optional "seclusion complete" reminder at the 12h cap.

## Tech debt / ideas
- Lazy-load zod (or use `zod/mini`) to shrink the bundle (~115 KB gz now).
- Self-host Google Fonts for full offline support (needed for PWA anyway).
- Memoize selectors if re-render cost becomes visible (whole tree renders at 10 Hz).
