# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Dev server (Vite, port 5173)
npm run typecheck    # tsc --noEmit (run before every commit)
npm run test:run     # Run all tests once (195 tests, ~1s)
npm run test         # Vitest watch mode
npm run build        # tsc + vite build

# Run a single test file:
npx vitest run src/entities/loot.test.ts
```

## Architecture

### Two-layer split — the most important invariant

```
src/entities/   ─┐
src/systems/    ─┤  Pure logic — no Phaser, no DOM, no audio.
src/world/      ─┤  All files here have .test.ts counterparts.
src/utils/      ─┤  TypeScript strict + exactOptionalPropertyTypes.
src/ui/         ─┘

src/scenes/     ─┐
src/audio/      ─┤  Phaser layer — not unit-tested.
src/input/      ─┘
```

Never import Phaser inside the pure-logic layer. Tests run in Node (no DOM/canvas).

### Real-time combat with telegraphed attacks

Player is still action-gated (`PLAYER_TURN_COOLDOWN` between moves). Enemies act on independent per-type timers via `tickEnemies(dt)` — Goblin 0.55 s, Orc 0.80 s, Troll 1.00 s, Skeleton 0.65 s, Lich 0.90 s, Dragon 1.10 s. Initial cooldowns are staggered with seeded RNG so enemies don't all act simultaneously.

When an enemy decides to `attack`, it creates a `PendingAttack` (0.6 s telegraph) instead of dealing damage immediately. `tickPendingAttacks(dt)` advances each pending attack, renders the red tile overlay + fill bar via `telegraphGfx`, and applies damage when elapsed ≥ duration — only if the attacker is still alive. The attack hits whoever is on the target tile at fire time (player can dodge by moving). Boss special actions (`aoe`, `breath`, `summon`) remain immediate.

`decideGoblin/decideLich/decideDragon` return an `Action` (`wait | move | attack | summon | aoe | breath`) — they never mutate game state. `GameScene` owns all mutation: `resolvePlayerAction`, `tickEnemies`, `tickPendingAttacks`, `performAttack`.

### Entity hierarchy

`Actor` (gridPos, renderPos, stats, cooldown, commitMove) → `Player` / `Enemy`.  
`renderPos` is a lerp-interpolated float used only for visuals; `gridPos` is the logical truth.

### RNG

All randomness uses `mulberry32(seed)` → deterministic and reproducible. Floor generation uses `seed ^ (depth * 0x9e3779b9)`; loot drops use `seed ^ (depth * 0x1337beef)` — separate streams so loot never affects dungeon layout.

### Scene flow

`Boot` (creates programmatic textures) → `Title` → `GameScene` (restarts itself with `{ seed, depth, progress }` on descend) → `GameOver` → back to `Title`.  
`HighScores`, `Options`, `Credits` are side branches from `Title`.

### Boss system

`spawnBoss(floor, depth, rng)` returns a boss only when `depth % 5 === 0` (Lich on odd multiples, Dragon on even). The boss spawns in the **largest non-entrance room**. `Enemy` has mutable `phase` and `specialCooldown` fields for boss state; `decideLich` / `decideDragon` read these from `LichAIContext` / `DragonAIContext`.

### Audio

`SoundSystem` wraps `AudioContext` obtained from Phaser's `WebAudioSoundManager`. All sounds are synthesised procedurally (oscillators, noise buffers) — zero audio asset files. Volume preference is persisted in `localStorage` via `loadVolume()` from `OptionsScene.ts` and applied at `GameScene.create()`.

### Fog / lighting

Fog tiles are `Phaser.GameObjects.Rectangle`. `recomputeFov` sets `fillStyle(color, alpha)` per tile: fully lit within manhattan dist ≤ 3, warm torch falloff (0x1a0800) from dist 4 to `SIGHT_RADIUS` (7), explored tiles at 60% black, hidden at 100% black.
