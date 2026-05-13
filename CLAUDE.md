# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Dev server (Vite, port 5173)
npm run typecheck    # tsc --noEmit (run before every commit)
npm run test:run     # Run all tests once (383 tests, ~1s)
npm run test         # Vitest watch mode
npm run build        # tsc + vite build

# Run a single test file:
npx vitest run src/tests/entities/loot.test.ts
```

## Workflow Rule

After every phase or code change: append an entry to `log.md` (top of file, append-only, format `## [YYYY-MM-DD] ingest|manutencao | descrição`).

## Architecture

### Two-layer split — the most important invariant

```
src/entities/   ─┐
src/systems/    ─┤  Pure logic — no Phaser, no DOM, no audio.
src/world/      ─┤  All files here have .test.ts counterparts in src/tests/.
src/utils/      ─┤  TypeScript strict + exactOptionalPropertyTypes.
src/ui/         ─┘

src/scenes/     ─┐
src/audio/      ─┤  Phaser layer — not unit-tested.
src/input/      ─┘
```

Never import Phaser inside the pure-logic layer. Tests run in Node (no DOM/canvas).

### Real-time combat with telegraphed attacks

Player is action-gated (`PLAYER_TURN_COOLDOWN = 0.22s` between moves; melee also applies `meleeAttackLock = 0.30s` blocking further attacks). Enemies act on independent per-type timers via `tickEnemies(dt)` — Goblin 0.55s, Orc 0.80s, Troll 1.00s, Skeleton 0.65s, Lich 0.90s, Dragon 1.10s. Initial cooldowns are staggered with seeded RNG so enemies don't all act simultaneously.

When an enemy decides to `attack`, it creates a `PendingAttack` (0.6s telegraph) instead of dealing damage immediately. `tickPendingAttacks(dt)` advances each pending attack, renders the red tile overlay + fill bar via `telegraphGfx`, and applies damage when elapsed ≥ duration — only if the attacker is still alive. The attack hits whoever is on the target tile at fire time (player can dodge by moving). Boss special actions (`aoe`, `breath`, `summon`) remain immediate.

`decideGoblin/decideLich/decideDragon` return an `Action` (`wait | move | attack | summon | aoe | breath`) — they never mutate game state. `GameScene` owns all mutation: `resolvePlayerAction`, `tickEnemies`, `tickPendingAttacks`, `performAttack`.

### Entity hierarchy

`Actor` (gridPos, renderPos, stats, cooldown, commitMove) → `Player` / `Enemy`.  
`renderPos` is a lerp-interpolated float used only for visuals; `gridPos` is the logical truth.

### RNG

All randomness uses `mulberry32(seed)` → deterministic and reproducible. Floor generation uses `seed ^ (depth * 0x9e3779b9)`; loot drops use `seed ^ (depth * 0x1337beef)` — separate streams so loot never affects dungeon layout.

### Scene flow

`Boot` (creates programmatic textures + loads sprites) → `Title` → `ClassSelectScene` (class + meta upgrades) → `GameScene` (restarts itself with `{ seed, depth, progress }` on descend) → `GameOver` → back to `Title`.  
`HighScores`, `Options`, `Credits`, `UpgradeShopScene` are side branches from `Title`.

### Boss system

12-boss cycle over 60 floors (repeating):
- depth  5→GoblinKing, 10→GhostKing,  15→SunWukong,  20→MidgardSerpente
- depth 25→OrcKing,    30→Lich,        35→Jiangshi,   40→Thor
- depth 45→TrollKing,  50→Dragon,      55→Kun,        60→Loki  (then repeats)

`spawnBoss(floor, depth, rng)` returns a boss only when `depth % 5 === 0`. Boss spawns in the **largest non-entrance room** (fixed arena added by `DungeonGenerator` when `bossRoom: true`). `Enemy` has mutable `phase`, `specialCooldown`, and `invulnerableFor` fields for boss state. Elite enemies have `elite: true` + `eliteModifier` (veloz/blindado/explosivo/regenerador/espinhoso), 12% chance at depth ≥ 3.

### Systems (src/scenes/ — Phaser layer)

| System | Responsibility |
|--------|---------------|
| `PlayerActionSystem` | Resolves player actions (move/attack/roll); owns `meleeAttackLock` |
| `CombatManager` | `performAttack`, `killEnemy`, `spawnLootDrop`, crit/shield/relic effects |
| `BuffSystem` | Potion buffs, curse/hex/slow state, roll cooldown |
| `BowSystem` | Aim mode, arrow firing, arrow types, weapon mode cycling |
| `EnemyAI` | `tickEnemies`, telegraph resolution, boss phase transitions |
| `BossActions` | Boss-specific resolvers (teleport, summon, aoe, bone_barrier, clones, etc.) |
| `EffectsSystem` | Pending attacks, projectiles, burning tiles, slash VFX |
| `AbilitySystem` | Class active skills (Q/F keys), 2 skills per class |
| `NPCSystem` | 25 NPC types, dialog, quest assignment/completion |
| `PropsSystem` | Boxes, traps, torches, fountains, shops, bone_walls |
| `InventorySystem` | Inventory overlay, equip compare, relic collection |
| `FloorBuilder` | Spawns all entities for a floor given `FloorBuildInput` |
| `FogRenderer` | FOV + fog tiles with dirty tracking |
| `MapRenderer` | Full map overlay + minimap |
| `OverlayManager` | Shop/fountain/NPC dialog/inventory overlays |
| `GameHUD` | All HUD text (HP, depth, gold, XP, boss bar, quest tracker) |

### Pure systems (src/systems/ — no Phaser)

| System | Responsibility |
|--------|---------------|
| `AISystem` | `decideGoblin/Orc/Troll/…` pure decision functions |
| `AttackPatterns` | `buildAttackTiles`, `buildBreathConeTiles`, etc. |
| `EquipSystem` | Equipment equip/unequip logic |
| `EquipmentRating` | Equipment score labels |
| `RollSystem` | Roll destination calculation |
| `MetaProgress` | Meta-progression upgrades (localStorage `roguelike_meta`) |
| `QuestSystem` | Quest tracking — notifyKill/Depth/Gold |

### Floor themes

3-theme cycle (15 floors): cave (1-5), catacombs (6-10), china (11-15). Each has wall/floor tiles (real tilesheet or programmatic), torchColor, ambientFreqs. `getTheme(depth)` in `src/config/floorTheme.ts`.

### Audio

`SoundSystem` wraps `AudioContext` obtained from Phaser's `WebAudioSoundManager`. All sounds are synthesised procedurally (oscillators, noise buffers) — zero audio asset files. Volume preference is persisted in `localStorage` via `loadVolume()` from `OptionsScene.ts` and applied at `GameScene.create()`.

### Fog / lighting

Fog tiles are `Phaser.GameObjects.Rectangle` with dirty tracking (only `setFillStyle` when changed). `recomputeFov` sets `fillStyle(color, alpha)` per tile: fully lit within manhattan dist ≤ 3, warm torch falloff (0x1a0800) from dist 4 to `SIGHT_RADIUS` (7), explored tiles at 60% black, hidden at 100% black. Torches add +1 to adjacent 8 tiles.
