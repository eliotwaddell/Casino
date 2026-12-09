# UNWRITTEN · 无命录 — Project State

Static, dependency-free browser roguelite deckbuilder. Vanilla ES modules, no build step.
Run: `python3 -m http.server 8000` in repo root → http://localhost:8000 (add `?dev=1` for dev tools).
Test: `node --test tests/` · Balance sim: `node tools/sim.js [runs] [seedPrefix]`.

## Identity (the hook)
Heaven is not a god but a law: **the Ordinance**, which keeps **the Ledger** (天命册) where every being's fate is written.
You are a nobody written to die young. In your dying hand is **the Unwritten Page** (无字页), a blank leaf torn
from the Ledger in a forgotten war. Because the Page is outside the Ledger, your death cannot be recorded — the
Ordinance must reconcile, and time folds back to the dawn of your Awakening. Every death is inked onto the Page
(→ **Ink**, the only meta currency, spent on **Recollections**). Every life truly happened; its remnants leak into
later lives (Echoes of former selves, relics from discarded timelines).

Three pillars that make it ours:
1. **Confluences** (汇流) — hidden ordered card sequences inside one turn trigger "killer moves". Discovered ones are
   inked into the Codex forever and hinted on cards in later lives. Hybrid-path confluences create new archetypes.
2. **Heaven's Gaze** (天目, 0–100, per run) — defiance draws the Ordinance's attention: breakthroughs, confluences,
   forbidden choices raise it. Gaze strengthens tribulations & sends Enforcers, but fuels Defiance cards/relics and
   gates the true ending. Risk is a resource.
3. **Cultivation is a multiplier, not a number** — each realm grants **Potency** (all damage/guard/heal on cards
   scale) *and* a rule-changing **Realm Power**. Same Palm Strike: 6 dmg as a mortal, 22 as a Fate Severer.

## The Nine Realms (data: src/data/realms.js)
1 Kindling 引火 · 2 Flowing Vein 通脉 (Reservoir: unspent qi carries) · 3 Jade Bone 玉骨 (keep guard, branching
refinement) · 4 Golden Hearth 金炉 (Smelt ability; +1 qi) · 5 Lantern Soul 灯魂 (soul lantern wisp, +1 draw) ·
6 Dao Seed 道种 (Insight → Dao Blossom) · 7 Law Bearer 执律 (choose a Law; +1 qi) · 8 Domain Lord 域主 (choose a
Domain) · 9 Fate Severer 断命 (Sever ability; +1 qi). Each realm ends in a **Tribulation** boss. Each has a
**Perfect Breakthrough** requirement (bonus, never mandatory). Pinnacle title: **[epithets] Sovereign (尊)**.
True ending: reach R9 holding the *Torn Corner of the Ledger* with Gaze ≥ 90 → "Tear the Ledger" → secret boss.

## Paths (src/data/cards/*.js)
Sword 剑 (Edge = attacks this turn; Sword Intent; Release) · Blood 血 (Offering HP; Bleed; Crimson ≤50% HP; Drain) ·
Time 时 (Echo; Delay/timeline; Foresight; Rewind) · Soul 魂 (Spirits act at end of turn; Empower; Sacrifice) ·
Fortune 运 (Omens/luck; manipulated odds) · Body 体 (Tempering from being Struck; Retort/Bristle counters; Iron Bones
keep Guard; Bulwark attacks hit with Guard) · Neutral 气.

## Architecture
- `src/core/rng.js` seeded sfc32, state arrays live in run JSON (whole run/combat is plain JSON → save anywhere).
- `src/core/combat.js` combat engine + `api` used by all content; hooks: relics/statuses/laws/domains/spirits.
- `src/core/run.js` run creation, map gen, nodes, rewards, breakthroughs. `src/core/meta.js` profile, Ink, unlocks.
- `src/data/*` all content (data + small functions). `src/data/index.js` registry & validation.
- `src/ui/*` DOM screens. `src/i18n.js` + `src/locales/*` UI strings (content text overlays by id for zh).
- Saves: localStorage `unwritten.meta.v1`, `unwritten.run.v1` (versioned, migrate in save.js).

## Status
Playable end to end in the browser and live at https://eliotwaddell.github.io/casino/ (GitHub Pages, auto-deploys
from `main`). 6 paths (Sword, Blood, Time, Soul, Fortune, Body) ~200 cards, 9 realms × 2 tribulations (seeded pick),
Laws/Domains/Dao Seed, ~35 Confluences, ~72 events, ~75 relics (incl. boss relics), 24 pills, 10 Heavenly Decrees, ~100 foes,
meta (Ink, Recollections, Scrutiny 0–9, Codex, Chronicle, achievements, titles, daily trial), both endings. Full zh.
Identity vs. StS: no node map — each realm is a **lifespan journey** (seasons, drawn opportunities that cost time and give
insight; player chooses when to attempt the tribulation: rushed/ready/steady, forced when lifespan runs out). Cards are
talismans; turns are Breaths, end turn is Exhale. Run save v2 (v1 maps migrate). 730 tests green.
Bot sim: deaths spread across R1–R9, ~3–6% sovereigns.
Dev: `?dev=1` shows the dev panel. Engine bot is importable in-page from `/tools/bot.js` for fast-forward testing.

Next: real-device feedback (iOS Safari can't be emulated here — no WebKit); listen to the audio mix; R5–R6 may now feel
like the wall; translate dev panel.

## Log
- Phase 1: identity, engine skeleton, seeded RNG, combat, run/map, meta. Bot + sim + curve tools.
- Phase 2: Time & Soul paths, Laws/Domains, Confluences, events, rivals, alignment, Gaze enforcers.
- Phase 3: Fortune path + 26 more events (agents), 370 tests, full DOM UI + ink/jade stylesheet, Playwright pass
  (fixed: card padding % bug, CSS custom props in h(), SVG namespace for map lines, flex whitespace in card text).
- Phase 4 (late realms): 30 second-wave R4–9 foes whose signature mechanics are foe-owned statuses in statuses.js
  (a foe status's hooks act while it lives), 18 realm-themed events in events3.js, 12 realm-gated relics
  (`minRealm`, honoured by rollRelic). Tests: tests/late_realms.test.js.

- Feel pass: src/ui/audio.js is a generative score (Karplus-Strong guqin, xiao, drones, tanggu tension layer; one
  mood per realm tier via `setRealm`, `setMood('calm'|'battle'|'elite'|'boss')`, own seeded RNG, suspended when the
  tab is hidden) plus per-event SFX. Settings `musicVol`/`sfxVol` (0–1; sound & music still off by default).
  Combat juice in fx.js (card flight + brush trail, ink splashes, damage-scaled shake, guard-break crack, intent flare,
  lunge, FLIP hand re-layout + staggered draw via `App.beforeRender`). Player actions are capped at ~380ms of
  blocking animation (`PLAYER_BUDGET` in combat.js). Breakthrough FX is click/key-skippable.

## Content guide (for contributors/agents)
- Cards: `src/data/cards/<path>.js` arrays. Text tokens `{key}` must exist in `vals`. Keys starting `dmg` preview as
  attack damage, `blk` as guard (with cultivation). Keywords in `[Brackets]` get tooltips (see `src/ui/glossary.js`).
  Use only `api.*` (see `makeApi` in `src/core/combat.js`): attack, attackAll, damage, guard, heal, apply, applyAll,
  offer, draw, qi, addCard, schedule(+onDelay), summon/empower/sacrifice, choose(+onChoose), echo, stun, gaze...
- Statuses: `src/data/statuses.js` (hooks: onTurnStart, onTurnEnd, onCardPlayed, onPlayerHpLost, addAttack,
  mulAttack, modGuard, modCost, extraPlays, onEnemyDeath...). Relics/laws/domains/constitutions use the same hooks.
- Enemies: `src/data/enemies.js` at Realm-1 scale; `ENCOUNTERS[realm-1]`. Events: `src/data/events.js`.
- Always run `npm test` and `node tools/sim.js 60` after content changes (sim must report no CRASH).
- Simplified Chinese: `src/locales/content.zh.js` (+ `events.zh.js`, `events2.zh.js`, `strings.zh.js`) overlays all content by
  kind+id; UI strings in `src/locales/zh.js`. Helpers in `src/i18n.js`: `t()`, `tn()`/`tz()` names, `ct(kind,id,field,en)`,
  `tx()` for dynamic English strings (templates with {0}). New content needs zh entries — `tests/i18n.test.js` enforces it.
- Phase 4 (balance/pills/art/zh): per-realm `foeHp`/`bossHp` curve; 16 pills in 3 tiers (src/data/pills.js);
  50-plays-per-turn cap (TURN_PLAY_CAP). Art: game-icons.net silhouettes (CC BY 3.0, see CREDITS.md) mapped in
  src/ui/art-map.js; regenerate src/ui/icons.js with `node tools/build-icons.mjs <@iconify-json/game-icons icons.json>`
  (fails on unknown names). Hanzi hidden in English unless Settings → show Chinese. zh overlay: src/locales/*.zh.js
  via `ct/tn/tx` in src/i18n.js; tests/i18n.test.js fails for any content lacking a zh entry. In-page confirmDialog
  (hosted artifact blocks alert/confirm/prompt). Phone hand overlaps to fit.
- Phase 5 (depth/feel/balance/mobile): +56 cards & 5 Confluences (archetypes per path); procedural audio (audio.js) and
  game feel (fx.js: hit shake, ink splash, card flight, breakthrough wash; Reduce motion); balance via per-realm
  foeHp/eliteHp/bossHp/dmgMul + SUMMON_CAPS; anti-stall (foe Guard fades after turn 20). Mobile: combat pinned to the
  real visible height (`--app-h` from innerHeight), SVG filters off on touch, hover only on hover devices, paper grain
  is a pre-rendered tile (img/paper.png), long-press tooltips don't tap.
- Phase 6 (Body path 体): 31 cards in src/data/cards/body.js (archetypes Forge/Tempering, Counter/Retort+Bristle,
  Bulwark/Iron Bones), statuses tempering/retort/ironBones/bodyForge/anvilHeart/unbowed/goldenBody, 4 Confluences
  (cf_hammer_anvil + hybrids with Sword, Blood, Soul). Origin `quarry` (Quarry Slave of Iron Hill, relic quarry_scar),
  unlocked by the Recollection `path_body` (30 Ink, after the first life). Engine: enemyAct counts hits that land
  (c.counters.struck / struckRound; struckLast is set at the start of your turn). Tests: tests/body.test.js.
- Phase 6 (variety + Heavenly Decrees): +23 treasures appended at the end of src/data/relics.js (hybrid, map/market/rest,
  live counters via `badge(run, c)` shown on top-bar chips, 4 `rarity:'boss'` treasures offered pick-1-of-3 after the
  R3/R6 Tribulations — `BOSS_RELIC_REALMS`, `takeBossRelic`). Run-level treasure hooks live in `relic.run`
  (onNode/onLeaveMarket/onRecuperate/afterCombat/onGain + flags) and get a helper object from run.js; per-life counters
  in `run.relicMem` (combat: `api.mem`). +8 pills (`mapScreen` = map-screen-only). Heavenly Decrees 天命诏
  (src/data/decrees.js): up to 3 per life, chosen on the new-life screen once 3 lives are lived; combat hooks like relics,
  run rules via `runMods/runFlag` in run.js; bonus Ink % in the tally; the Daily Trial rolls 1–2 by date (`dailyDecrees`).
  Tests: tests/relics3.test.js.
- Phase 6 (boss variety): every realm has two Tribulations (`REALMS[].tribulations`); one is drawn per life and realm
  from the run seed (`pickTribulation`/`tribulationOf` in run.js, stored as `run.map.trib.id`) and named on the map's
  Tribulation node. The nine alternates' mechanics are foe-owned statuses (smother, flood/ebbTide, jadeLayers, pillHeat,
  ferryToll, lateFrost, lawOfChange, swallowedDomain, severMark); new engine hook `capHpLoss` (foe HP loss cap). The R9
  alternate (The Hand That Holds the Shears) leads to the same summit/endings. tools/curve.js splits boss rows per boss.
  Tests: tests/tribulations2.test.js.
- Art pass (cards & chrome): every card has its own illustration (`CARD_ART` in src/ui/art-map.js → `cardArt()`), painted
  in ink on a path-tinted wash inside a talisman window; type shows in window shape/frame colour/ribbon ends, rarity in
  corner ornaments (jade knots / gold clouds + desktop-only sheen), refined cards get a cinnabar "+" seal. The window
  flexes (container-query icon size) so long text wins on phones. Chrome block at the end of css/style.css: lacquer
  top bar with gold key-fret, cinnabar-lacquer / paper buttons, scroll panels with wooden rollers, silk-mounted modals,
  journey opportunities as small hanging scrolls.
