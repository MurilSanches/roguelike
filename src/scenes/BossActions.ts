import * as Phaser from "phaser";
import { TILE_SIZE } from "../config/phaserConfig";
import { COLOR } from "../config/colors";
import {
  ATTACK_TELEGRAPH_S,
  DRAGON_ARENA_WAVE_GAP_S, DRAGON_ARENA_WAVE_TELEGRAPH_S,
  LICH_SPREAD_RANGE, LICH_SPREAD_TELEGRAPH_S,
  GK_ROCK_THROW_CD,
  GHOST_SOUL_DRAIN_CD, GHOST_WAIL_AOE_CD, GHOST_BANSHEE_CD,
  SW_STAFF_SPIN_CD, SW_STAFF_EXTEND_CD, SW_CLONE_72_CD, SW_HAVOC_CD, SW_GOLDEN_SLAM_CD,
  OK_BOULDER_CD, OK_CLEAVE_CD, OK_SHATTER_CD,
  LICH_FROST_NOVA_CD, LICH_SOUL_RIP_CD, LICH_NECRO_SURGE_CD, LICH_DEATH_COIL_CD, LICH_TRIPLE_CD, LICH_PRISON_CD,
  JI_QI_DRAIN_CD, JI_HOP_COMBO_CD, JI_BLOOD_MISSILE_CD, JI_BLOOD_NOVA_CD,
  TK_TREE_SMASH_CD, TK_EARTHQUAKE_CD, TK_BOULDER_ROLL_CD, TK_WAR_CRY_CD, TK_EARTH_SPIKE_CD, TK_GIANT_STOMP_CD,
  DR_WING_GUST_CD, DR_CLAW_RAKE_CD, DR_INFERNO_CD, DR_ROAR_CD, DR_MULTI_CD, DR_METEOR_CD,
  KN_TIDAL_PRESSURE_CD, KN_DEEP_CURRENT_CD, KN_TSUNAMI_CD, KN_VOID_WAVE_CD, KN_ABYSSAL_PULL_CD, KN_TIDAL_APOCALYPSE_CD,
  NK_SHIELD_BASH_CD, NK_SPEAR_THROW_CD, NK_ICE_SLAM_CD, NK_PACK_HOWL_CD,
  NK_SERPENT_WAVE_CD, NK_POISON_BORDER_CD, NK_SERPENT_COIL_CD, NK_VENOM_STORM_CD,
  NK_HAMMER_THROW_CD, NK_CHAIN_LIGHTNING_CD, NK_SUMMON_VALKYRIES_CD,
  NK_STORM_FORM_CD, NK_MJOLNIR_SPIN_CD,
  NK_SPAWN_LOKI_CLONES_CD, NK_LOKI_SWAP_CD, NK_CONTROL_HEX_CD,
  NK_CHAOS_FIELD_CD, NK_TRUE_FORM_CD,
  LICH_HEX_TURNS,
} from "../config/gameConstants";
import { Enemy, ENEMY_CONFIGS, type EnemyKind } from "../entities/Enemy";
import { manhattan } from "../utils/math";
import { ENEMY_TEX_MAP } from "./texMaps";
import type { EnemyAIContext } from "./EnemyAI";
import {
  buildArcTiles, buildSquareTiles, buildBounceLineTiles, buildParallelLinesTiles,
  buildTsunamiTiles, buildDeathCoilTiles, buildMineFieldTiles, buildScatterTiles,
  buildWailTiles, buildBoneSpearTiles, buildWaveTiles,
} from "../systems/AttackPatterns";
import type { Vec2 } from "../utils/math";

// ── helpers ────────────────────────────────────────────────────────

export function lichTeleportTarget(ctx: EnemyAIContext): { x: number; y: number } | null {
  if (ctx.bossRoomIdx() < 0) return null;
  const room = ctx.floor.rooms[ctx.bossRoomIdx()]!;
  for (let a = 0; a < 20; a++) {
    const x = room.x + ctx.lootRng.int(0, room.w);
    const y = room.y + ctx.lootRng.int(0, room.h);
    if (ctx.floor.isWalkable(x, y) && !ctx.actorAt(x, y)) return { x, y };
  }
  return null;
}

export function nearbyFreeForSummon(x: number, y: number, ctx: EnemyAIContext): { x: number; y: number } | null {
  const DIRS8: Array<[number, number]> = [
    [1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],
  ];
  for (const [dx, dy] of DIRS8) {
    const nx = x + dx, ny = y + dy;
    if (ctx.floor.isWalkable(nx, ny) && !ctx.actorAt(nx, ny)) return { x: nx, y: ny };
  }
  return null;
}

export function nearbyCorpse(
  x: number,
  y: number,
  range: number,
  ctx: EnemyAIContext,
): { x: number; y: number; kind: EnemyKind } | null {
  let best: { x: number; y: number; kind: EnemyKind; dist: number } | null = null;
  for (const corpse of ctx.corpses) {
    const d = Math.abs(corpse.x - x) + Math.abs(corpse.y - y);
    if (d > range) continue;
    if (!ctx.floor.isWalkable(corpse.x, corpse.y)) continue;
    if (ctx.actorAt(corpse.x, corpse.y)) continue;
    if (!best || d < best.dist) best = { ...corpse, dist: d };
  }
  return best ? { x: best.x, y: best.y, kind: best.kind } : null;
}

// ── lich ──────────────────────────────────────────────────────────

export function teleportLich(enemy: Enemy, ctx: EnemyAIContext): void {
  const pos = lichTeleportTarget(ctx);
  if (!pos) return;
  enemy.gridPos.x = pos.x;
  enemy.gridPos.y = pos.y;
  enemy.renderPos.x = pos.x;
  enemy.renderPos.y = pos.y;
  enemy.specialCooldown = Math.min(enemy.specialCooldown, 1);
  ctx.log.push("O Lich se teleporta!", "death");
  ctx.spawnParticles(
    pos.x * TILE_SIZE + TILE_SIZE / 2,
    pos.y * TILE_SIZE + TILE_SIZE / 2,
    0x9c64f0, 12, 400,
  );
}

export function resolveBoneBarrier(caster: Enemy, ctx: EnemyAIContext): void {
  const DIRS4 = [[1,0],[-1,0],[0,1],[0,-1]] as const;
  let spawned = 0;
  for (const [dx, dy] of DIRS4) {
    const x = ctx.player.gridPos.x + dx;
    const y = ctx.player.gridPos.y + dy;
    if (!ctx.floor.isWalkable(x, y) || ctx.actorAt(x, y) || ctx.propBlocksAt(x, y)) continue;
    ctx.spawnBoneWall(x, y);
    spawned++;
    if (spawned >= 3) break;
  }
  if (spawned > 0) ctx.log.push("O Lich ergue uma barreira de ossos!", "death");
  void caster;
}

export function resolveSpread(caster: Enemy, ctx: EnemyAIContext): void {
  const targetTiles: Array<{ x: number; y: number }> = [];
  const dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
  for (const [dx, dy] of dirs) {
    for (let step = 1; step <= LICH_SPREAD_RANGE; step++) {
      const x = caster.gridPos.x + dx * step;
      const y = caster.gridPos.y + dy * step;
      if (!ctx.floor.isWalkable(x, y)) break;
      targetTiles.push({ x, y });
    }
  }
  if (targetTiles.length === 0) return;
  ctx.pendingAttacks.push({
    attacker: caster,
    targetTiles,
    elapsed: 0,
    duration: LICH_SPREAD_TELEGRAPH_S,
    isRanged: true,
    kind: "spread",
  });
}

export function resolveCurse(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const targetTiles: Array<{ x: number; y: number }> = [];
  const cx = caster.gridPos.x;
  const cy = caster.gridPos.y;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > radius) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (!ctx.floor.isWalkable(x, y)) continue;
      targetTiles.push({ x, y });
    }
  }
  if (targetTiles.length === 0) return;
  ctx.pendingAttacks.push({
    attacker: caster,
    targetTiles,
    elapsed: 0,
    duration: ATTACK_TELEGRAPH_S * 1.5,
    isRanged: false,
    kind: "curse",
  });
}

// ── aoe (lich + orc_king) ─────────────────────────────────────────

export function resolveAoe(caster: Enemy, radius: number, ctx: EnemyAIContext, scene: Phaser.Scene): void {
  if (caster.kind === "orc_king") {
    ctx.log.push("O Rei Orc golpeia o chão com força!", "death");
  } else {
    ctx.log.push("O Lich lança um pulso de gelo!", "death");
  }
  ctx.sounds.playIcePulse();
  const cx = caster.gridPos.x;
  const cy = caster.gridPos.y;
  const g = scene.add.graphics().setDepth(20);
  g.fillStyle(COLOR.LICH_PULSE, 0.35);
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      if (Math.abs(dx) + Math.abs(dy) <= radius) {
        g.fillRect((cx + dx) * TILE_SIZE, (cy + dy) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }
  }
  scene.tweens.add({ targets: g, alpha: 0, duration: 500, onComplete: () => g.destroy() });
  if (manhattan(ctx.player.gridPos, { x: cx, y: cy }) <= radius) {
    ctx.performAttack(caster, ctx.player);
  }
}

// ── summon (lich + goblin_king) ───────────────────────────────────

export function resolveSummon(
  summoner: Enemy,
  px: number,
  py: number,
  ctx: EnemyAIContext,
  scene: Phaser.Scene,
  kind: EnemyKind = "skeleton",
): void {
  const actives = ctx.enemies.filter(e => e.kind === kind && !e.isDead).length;
  if (actives >= 10) return;
  const config = ENEMY_CONFIGS[kind];
  const minion = new Enemy(px, py, config);
  minion.cooldown = ENEMY_CONFIGS[kind].cooldownSec;
  ctx.enemies.push(minion);
  const texKey = ENEMY_TEX_MAP[kind];
  const go = scene.add.image(px * TILE_SIZE + TILE_SIZE / 2, py * TILE_SIZE + TILE_SIZE / 2, texKey)
    .setOrigin(0.5)
    .setAlpha(0);
  ctx.entityLayer.add(go);
  ctx.enemyGOs.set(minion, go);
  scene.tweens.add({ targets: go, alpha: 1, duration: 300 });
  const summonerLabel = summoner.label;
  const minionLabel = ENEMY_CONFIGS[kind].label;
  ctx.log.push(`${summonerLabel} invoca ${minionLabel}!`, "death");
  ctx.sounds.playSummon();
}

// ── dragon ────────────────────────────────────────────────────────

export function repositionDragonAway(enemy: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.bossRoomIdx() >= 0 ? ctx.floor.rooms[ctx.bossRoomIdx()] : undefined;
  if (!room) return;
  let best: { x: number; y: number; dist: number } | null = null;
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      if (!ctx.floor.isWalkable(x, y)) continue;
      if (ctx.actorAt(x, y) && (enemy.gridPos.x !== x || enemy.gridPos.y !== y)) continue;
      const dist = manhattan({ x, y }, ctx.player.gridPos);
      if (best === null || dist > best.dist) best = { x, y, dist };
    }
  }
  if (!best) return;
  enemy.gridPos.x = best.x;
  enemy.gridPos.y = best.y;
  enemy.renderPos.x = best.x;
  enemy.renderPos.y = best.y;
  ctx.spawnParticles(best.x * TILE_SIZE + TILE_SIZE / 2, best.y * TILE_SIZE + TILE_SIZE / 2, COLOR.DRAGON_BREATH, 18, 500);
}

export function resolveDragonArenaWaves(enemy: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.bossRoomIdx() >= 0 ? ctx.floor.rooms[ctx.bossRoomIdx()] : undefined;
  if (!room) return;
  const patterns: Array<(x: number, y: number) => boolean> = [
    (x) => (x - room.x) % 2 === 0,
    (_x, y) => (y - room.y) % 2 === 0,
    (x, y) => ((x - room.x) + (y - room.y)) % 2 === 0,
  ];
  for (let i = 0; i < patterns.length; i++) {
    const targetTiles: Array<{ x: number; y: number }> = [];
    const accepts = patterns[i]!;
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) {
        if (!ctx.floor.isWalkable(x, y) || !accepts(x, y)) continue;
        targetTiles.push({ x, y });
      }
    }
    ctx.pendingAttacks.push({
      attacker: enemy,
      targetTiles,
      elapsed: -i * DRAGON_ARENA_WAVE_GAP_S,
      duration: DRAGON_ARENA_WAVE_TELEGRAPH_S,
      isRanged: false,
      kind: "dragon_fire",
    });
  }
}

// ── necromancer ───────────────────────────────────────────────────

export function resolveRevive(
  caster: Enemy,
  pos: { x: number; y: number },
  enemyKind: EnemyKind,
  ctx: EnemyAIContext,
  scene: Phaser.Scene,
): void {
  if (!ctx.floor.isWalkable(pos.x, pos.y) || ctx.actorAt(pos.x, pos.y)) return;
  const idx = ctx.corpses.findIndex(c => c.x === pos.x && c.y === pos.y);
  if (idx >= 0) ctx.corpses.splice(idx, 1);
  const config = ENEMY_CONFIGS[enemyKind];
  const revived = new Enemy(pos.x, pos.y, config);
  revived.cooldown = ENEMY_CONFIGS[enemyKind].cooldownSec;
  ctx.enemies.push(revived);
  const texKey = ENEMY_TEX_MAP[enemyKind];
  const go = scene.add.image(
    pos.x * TILE_SIZE + TILE_SIZE / 2,
    pos.y * TILE_SIZE + TILE_SIZE / 2,
    texKey,
  ).setOrigin(0.5).setAlpha(0);
  ctx.entityLayer.add(go);
  ctx.enemyGOs.set(revived, go);
  scene.tweens.add({ targets: go, alpha: 1, duration: 400 });
  ctx.log.push(`${caster.label} revive um ${ENEMY_CONFIGS[enemyKind].label}!`, "death");
  ctx.spawnParticles(
    pos.x * TILE_SIZE + TILE_SIZE / 2,
    pos.y * TILE_SIZE + TILE_SIZE / 2,
    0xcc44ee, 10, 400,
  );
}

// ── fase 2B: new resolvers ────────────────────────────────────────

// ── goblin king ───────────────────────────────────────────────────

export function resolveRockThrow(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildBoneSpearTiles(caster.gridPos, { x: Math.sign(target.x - caster.gridPos.x), y: Math.sign(target.y - caster.gridPos.y) }, 5, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: [target, ...tiles], elapsed: 0, duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "rock_throw" });
  caster.specialCooldown = GK_ROCK_THROW_CD;
  ctx.log.push("O Rei Goblin arremessa uma pedra!", "death");
}

export function resolveWarCry(caster: Enemy, ctx: EnemyAIContext): void {
  let buffed = 0;
  for (const e of ctx.enemies) {
    if (e.isDead || e === caster) continue;
    if (e.kind === "goblin" || e.kind === "goblin_king") {
      e.stats.attack += 2;
      buffed++;
    }
  }
  if (buffed > 0) ctx.log.push(`Grito de Guerra! ${buffed} goblin(s) ganha +2 ATK!`, "death");
  caster.specialCooldown = 5;
}

export function resolveDoubleStrike(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: [target], elapsed: 0, duration: ATTACK_TELEGRAPH_S * 0.6, isRanged: false, kind: "dash_attack" });
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: [target], elapsed: -0.3, duration: ATTACK_TELEGRAPH_S * 0.6, isRanged: false, kind: "dash_attack" });
  caster.specialCooldown = 3;
  ctx.log.push("Golpe Duplo!", "death");
}

export function resolveMineField(caster: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.floor.rooms[ctx.bossRoomIdx()];
  if (!room) return;
  const mines = buildMineFieldTiles(caster.gridPos, 3, ctx.lootRng, room, (x, y) => ctx.floor.isWalkable(x, y));
  for (const mine of mines) {
    ctx.pendingAttacks.push({ attacker: caster, targetTiles: [mine], elapsed: -1.5, duration: ATTACK_TELEGRAPH_S * 2, isRanged: false, kind: "dash_attack" });
  }
  caster.specialCooldown = 4;
  ctx.log.push("O Rei Goblin planta bombas!", "death");
}

export function resolveSacrifice(caster: Enemy, ctx: EnemyAIContext): void {
  const DIRS8: Array<[number, number]> = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  for (const [dx, dy] of DIRS8) {
    const minion = ctx.enemies.find(e => !e.isDead && e !== caster && e.kind === "goblin" && e.gridPos.x === caster.gridPos.x + dx && e.gridPos.y === caster.gridPos.y + dy);
    if (minion) {
      ctx.killEnemy(minion);
      caster.stats.hp = Math.min(caster.stats.maxHp, caster.stats.hp + 20);
      ctx.log.push("O Rei Goblin sacrifica um aliado! +20 HP.", "death");
      caster.specialCooldown = 4;
      return;
    }
  }
  caster.specialCooldown = 1;
}

// ── ghost king ───────────────────────────────────────────────────

export function resolveSoulDrain(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  const heal = Math.max(1, Math.floor(caster.stats.attack / 2));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: [target], elapsed: 0, duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "soul_drain", healAttackerFlat: heal });
  caster.specialCooldown = GHOST_SOUL_DRAIN_CD;
  ctx.log.push("Drenagem de Alma!", "death");
}

export function resolveWailAoe(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildWailTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.2, isRanged: false, kind: "wail_aoe" });
  caster.specialCooldown = GHOST_WAIL_AOE_CD;
  ctx.log.push("Lamento Espectral!", "death");
}

export function resolveBansheeScream(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildWailTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 0.4, isRanged: false, kind: "banshee_shriek" });
  caster.specialCooldown = GHOST_BANSHEE_CD;
  ctx.log.push("BANSHEE SHRIEK! Corra!", "death");
}

export function resolveWraithform(caster: Enemy, ctx: EnemyAIContext): void {
  caster.invulnerableFor = 2.5;
  caster.wraithCharged = true;
  const pos = lichTeleportTarget(ctx);
  if (pos) {
    caster.gridPos.x = pos.x; caster.gridPos.y = pos.y;
    caster.renderPos.x = pos.x; caster.renderPos.y = pos.y;
  }
  caster.specialCooldown = 7;
  ctx.log.push("Forma Espectral! O Rei Fantasma torna-se invulnerável!", "death");
}

// ── sun wukong ───────────────────────────────────────────────────

export function resolveStaffSpin(caster: Enemy, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, 1, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S, isRanged: false, kind: "staff_spin" });
  caster.specialCooldown = SW_STAFF_SPIN_CD;
  ctx.log.push("Girada do Cajado!", "death");
}

export function resolveStaffExtend(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildBoneSpearTiles(caster.gridPos, dir, 6, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 0.45, isRanged: false, kind: "staff_extend" });
  caster.specialCooldown = SW_STAFF_EXTEND_CD;
  ctx.log.push("Cajado Estendido!", "death");
}

export function resolveClone72(source: Enemy, ctx: EnemyAIContext, scene: Phaser.Scene): void {
  let spawned = 0;
  const DIRS8: Array<[number, number]> = [[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,2],[2,-2],[-2,-2]];
  for (const [dx, dy] of DIRS8) {
    if (spawned >= 3) break;
    const x = source.gridPos.x + dx;
    const y = source.gridPos.y + dy;
    if (!ctx.floor.isWalkable(x, y) || ctx.actorAt(x, y)) continue;
    const clone = new Enemy(x, y, { ...ENEMY_CONFIGS["sun_wukong"], stats: { hp: 1, maxHp: 1, attack: source.stats.attack, defense: 0 }, sightRange: 0, xpValue: 0 });
    clone.isClone = true;
    ctx.enemies.push(clone);
    const go = scene.add.image(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, ENEMY_TEX_MAP[source.kind]).setOrigin(0.5).setAlpha(0.5);
    ctx.entityLayer.add(go); ctx.enemyGOs.set(clone, go);
    spawned++;
  }
  source.specialCooldown = SW_CLONE_72_CD;
  ctx.log.push("72 Transformações! Clones aparecem!", "death");
}

export function resolveHavoc(caster: Enemy, ctx: EnemyAIContext): void {
  const DIRS4 = [[1,0],[-1,0],[0,1],[0,-1]] as const;
  for (const [dx, dy] of DIRS4) {
    const tiles = buildBoneSpearTiles(caster.gridPos, { x: dx, y: dy }, 6, (x, y) => ctx.floor.isWalkable(x, y));
    if (tiles.length > 0) {
      ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 0.45, isRanged: false, kind: "staff_extend" });
    }
  }
  caster.specialCooldown = SW_HAVOC_CD;
  ctx.log.push("CAOS! Ataques em todas as direções!", "death");
}

export function resolveGoldenStaffSlam(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 1.8, isRanged: false, kind: "golden_staff_slam" });
  caster.specialCooldown = SW_GOLDEN_SLAM_CD;
  ctx.log.push("GOLPE DO CAJADO DE OURO! FUJA!", "death");
}

// ── orc king ────────────────────────────────────────────────────

export function resolveHurlBoulder(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: [target], elapsed: 0, duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "hurl_boulder" });
  caster.specialCooldown = OK_BOULDER_CD;
  ctx.log.push("O Rei Orc arremessa uma pedra!", "death");
}

export function resolveBattleCry(caster: Enemy, ctx: EnemyAIContext): void {
  caster.stats.attack += 3;
  caster.specialCooldown = 5;
  ctx.log.push("Grito de Batalha! +3 ATK!", "death");
}

export function resolveSummonOrcs(caster: Enemy, ctx: EnemyAIContext, scene: Phaser.Scene): void {
  const count = 1 + ctx.lootRng.int(0, 2);
  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const pos = nearbyFreeForSummon(caster.gridPos.x, caster.gridPos.y, ctx);
    if (pos) { resolveSummon(caster, pos.x, pos.y, ctx, scene, "orc"); spawned++; }
  }
  if (spawned === 0) { caster.specialCooldown = 1; return; }
  caster.specialCooldown = 5;
}

export function resolveCleaveArc(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildArcTiles(caster.gridPos, dir, 2, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 0.9, isRanged: false, kind: "cleave_arc" });
  caster.specialCooldown = OK_CLEAVE_CD;
  ctx.log.push("Golpe em Arco!", "death");
}

export function resolveGroundShatter(caster: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.floor.rooms[ctx.bossRoomIdx()];
  if (!room) return;
  const scatter = buildMineFieldTiles(caster.gridPos, 5, ctx.lootRng, room, (x, y) => ctx.floor.isWalkable(x, y));
  for (let i = 0; i < scatter.length; i++) {
    ctx.pendingAttacks.push({ attacker: caster, targetTiles: [scatter[i]!], elapsed: -i * 0.2, duration: ATTACK_TELEGRAPH_S * 0.8, isRanged: false, kind: "ground_shatter" });
  }
  caster.specialCooldown = OK_SHATTER_CD;
  ctx.log.push("Terreno Fragmentado!", "death");
}

export function resolveRampage(caster: Enemy, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, 1, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S, isRanged: false, kind: "rampage" });
  // CD is managed by EnemyAI (first hit → cd=0 for repeat; second hit → OK_RAMPAGE_CD)
  ctx.log.push(caster.rampageTurns > 0 ? "FRENESI continua!" : "FRENESI! Ataca todos ao redor — duas vezes!", "death");
}

export function resolveCallToArms(caster: Enemy, ctx: EnemyAIContext, scene: Phaser.Scene): void {
  for (let i = 0; i < 3; i++) {
    const pos = nearbyFreeForSummon(caster.gridPos.x, caster.gridPos.y, ctx);
    if (pos) resolveSummon(caster, pos.x, pos.y, ctx, scene, "orc");
  }
  caster.callToArmsUsed = true;
  caster.specialCooldown = 5;
  ctx.log.push("O Rei Orc chama seus guerreiros!", "death");
}

// ── lich ─────────────────────────────────────────────────────────

export function resolveFrostNova(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.2, isRanged: false, kind: "frost_nova" });
  caster.specialCooldown = LICH_FROST_NOVA_CD;
  ctx.log.push("Nova de Gelo!", "death");
}

export function resolveSoulRip(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  const heal = Math.max(1, Math.floor(caster.stats.attack / 2));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: [target], elapsed: 0, duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "soul_rip", healAttackerFlat: heal });
  caster.specialCooldown = LICH_SOUL_RIP_CD;
  ctx.log.push("Extração de Alma!", "death");
}

export function resolveNecroSurge(caster: Enemy, ctx: EnemyAIContext, scene: Phaser.Scene, recentDeaths: Array<{ x: number; y: number; kind: EnemyKind }>): void {
  let revived = 0;
  for (let i = recentDeaths.length - 1; i >= 0 && revived < 2; i--) {
    const corpse = recentDeaths[i]!;
    if (ctx.floor.isWalkable(corpse.x, corpse.y) && !ctx.actorAt(corpse.x, corpse.y)) {
      resolveRevive(caster, { x: corpse.x, y: corpse.y }, corpse.kind, ctx, scene);
      recentDeaths.splice(i, 1);
      revived++;
    }
  }
  caster.specialCooldown = LICH_NECRO_SURGE_CD;
  if (revived === 0) ctx.log.push("Sem cadáveres para ressuscitar.", "info");
}

export function resolveDeathCoil(caster: Enemy, t1: Vec2, t2: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildDeathCoilTiles(t1, t2);
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.1, isRanged: true, kind: "death_coil" });
  caster.specialCooldown = LICH_DEATH_COIL_CD;
  ctx.log.push("Espiral da Morte!", "death");
}

export function resolveTripleCast(caster: Enemy, ctx: EnemyAIContext): void {
  resolveSpread(caster, ctx);
  resolveCurse(caster, 5, ctx);
  const pos = nearbyFreeForSummon(caster.gridPos.x, caster.gridPos.y, ctx);
  if (pos) {
    ctx.pendingAttacks.push({ attacker: caster, targetTiles: [pos], elapsed: 0, duration: ATTACK_TELEGRAPH_S, isRanged: false, kind: "triple_cast_aoe" });
  }
  caster.specialCooldown = LICH_TRIPLE_CD;
  ctx.log.push("Feitiço Triplo!", "death");
}

export function resolveBonePrison(caster: Enemy, ctx: EnemyAIContext): void {
  const px = ctx.player.gridPos.x;
  const py = ctx.player.gridPos.y;
  const DIRS8: Array<[number, number]> = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  let spawned = 0;
  for (const [dx, dy] of DIRS8) {
    if (spawned >= 6) break;
    const x = px + dx; const y = py + dy;
    if (ctx.floor.isWalkable(x, y) && !ctx.actorAt(x, y) && !ctx.propBlocksAt(x, y)) {
      ctx.spawnBoneWall(x, y);
      spawned++;
    }
  }
  caster.specialCooldown = LICH_PRISON_CD;
  ctx.log.push("Prisão de Ossos!", "death");
}

export function resolvePhylacterySpawn(caster: Enemy, ctx: EnemyAIContext): void {
  if (caster.phylacterySpawned) return;
  caster.phylacterySpawned = true;
  caster.specialCooldown = 2;
  if (ctx.spawnPhylactery) {
    const roomIdx = ctx.bossRoomIdx();
    const room = roomIdx >= 0 ? ctx.floor.rooms[roomIdx] : null;
    if (room) {
      const corners = [
        { x: room.x + 1, y: room.y + 1 },
        { x: room.x + room.w - 2, y: room.y + 1 },
        { x: room.x + 1, y: room.y + room.h - 2 },
        { x: room.x + room.w - 2, y: room.y + room.h - 2 },
      ];
      let best = corners[0]!;
      let bestDist = 0;
      for (const c of corners) {
        const d = manhattan(c, caster.gridPos);
        if (d > bestDist && ctx.floor.isWalkable(c.x, c.y) && !ctx.actorAt(c.x, c.y)) {
          bestDist = d; best = c;
        }
      }
      ctx.spawnPhylactery(best.x, best.y);
    }
  }
  ctx.log.push("O Lich cria sua Filactéria! Destrua-a para impedir ressurreição!", "death");
  ctx.spawnParticles(caster.gridPos.x * TILE_SIZE, caster.gridPos.y * TILE_SIZE, 0x9c64f0, 15, 600);
}

// ── jiangshi ─────────────────────────────────────────────────────

export function resolveQiDrain(caster: Enemy, ctx: EnemyAIContext): void {
  if (ctx.actorAt(ctx.player.gridPos.x, ctx.player.gridPos.y) === ctx.player) {
    const target = ctx.player;
    ctx.performAttack(caster, target);
    caster.stats.hp = Math.min(caster.stats.maxHp, caster.stats.hp + 3);
    if (!ctx.player.isDead) ctx.log.push("Drenagem de Qi! +3 HP.", "death");
  }
  caster.specialCooldown = JI_QI_DRAIN_CD;
}

export function resolveHopCombo(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  const dx = Math.sign(target.x - caster.gridPos.x);
  const dy = Math.sign(target.y - caster.gridPos.y);
  // 3 hops, last one is the attack tile
  const hop1 = { x: caster.gridPos.x + dx, y: caster.gridPos.y + dy };
  const hop2 = { x: hop1.x + dx, y: hop1.y + dy };
  const hop3 = { x: hop2.x + dx, y: hop2.y + dy };
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: [hop1, hop2, hop3], elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.2, isRanged: false, kind: "hop_combo" });
  caster.specialCooldown = JI_HOP_COMBO_CD;
  ctx.log.push("Combo de Salto!", "death");
}

export function resolveBloodMissile(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: [target], elapsed: 0, duration: ATTACK_TELEGRAPH_S * 0.8, isRanged: true, kind: "blood_missile" });
  caster.specialCooldown = JI_BLOOD_MISSILE_CD;
  ctx.log.push("Míssil de Sangue!", "death");
}

export function resolveBloodNova(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildWailTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 0.5, isRanged: false, kind: "blood_nova" });
  caster.specialCooldown = JI_BLOOD_NOVA_CD;
  ctx.log.push("Nova de Sangue!", "death");
}

// ── troll king ───────────────────────────────────────────────────

export function resolveTreeSmash(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildBoneSpearTiles(caster.gridPos, dir, 3, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S, isRanged: false, kind: "tree_smash" });
  caster.specialCooldown = TK_TREE_SMASH_CD;
  ctx.log.push("Esmago de Árvore!", "death");
}

export function resolveEarthquake(caster: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.floor.rooms[ctx.bossRoomIdx()];
  if (!room) return;
  const tiles = buildScatterTiles(room, 0.35, ctx.lootRng, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.5, isRanged: false, kind: "ground_stomp" });
  caster.specialCooldown = TK_EARTHQUAKE_CD;
  ctx.log.push("TERREMOTO!", "death");
}

export function resolveBoulderRoll(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildBounceLineTiles(caster.gridPos, dir, 8, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.1, isRanged: false, kind: "boulder_roll" });
  caster.specialCooldown = TK_BOULDER_ROLL_CD;
  ctx.log.push("Pedra Rolante!", "death");
}

export function resolveTrollWarCry(caster: Enemy, ctx: EnemyAIContext): void {
  for (const e of ctx.enemies) {
    if (!e.isDead && e !== caster) e.stats.attack += 2;
  }
  caster.specialCooldown = TK_WAR_CRY_CD;
  ctx.log.push("Grito do Rei Troll! Todos inimigos +2 ATK!", "death");
}

export function resolveEarthSpikeFloor(caster: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.floor.rooms[ctx.bossRoomIdx()];
  if (!room) return;
  const tiles = buildScatterTiles(room, 0.60, ctx.lootRng, (x, y) => ctx.floor.isWalkable(x, y))
    .filter(t => manhattan(t, caster.gridPos) > 2);
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 2, isRanged: false, kind: "earth_spike_floor" });
  caster.specialCooldown = TK_EARTH_SPIKE_CD;
  ctx.log.push("Piso de Espinhos! Fique perto do Troll!", "death");
}

export function resolveGiantStomp(caster: Enemy, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, 1, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 1.2, isRanged: false, kind: "giant_stomp" });
  caster.specialCooldown = TK_GIANT_STOMP_CD;
  ctx.log.push("SUPER PISÃO!", "death");
}

// ── dragon ───────────────────────────────────────────────────────

export function resolveWingGust(caster: Enemy, ctx: EnemyAIContext): void {
  const dx = Math.sign(ctx.player.gridPos.x - caster.gridPos.x);
  const dy = Math.sign(ctx.player.gridPos.y - caster.gridPos.y);
  ctx.applyPlayerKnockback(dx * 2, dy * 2);
  caster.specialCooldown = DR_WING_GUST_CD;
  ctx.log.push("Rajada de Asas! O dragão te empurra!", "death");
}

export function resolveClawRake(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildArcTiles(caster.gridPos, dir, 2, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 0.9, isRanged: false, kind: "claw_rake" });
  caster.specialCooldown = DR_CLAW_RAKE_CD;
  ctx.log.push("Garras do Dragão!", "death");
}

export function resolveInferno(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 1.5, isRanged: false, kind: "inferno" });
  caster.specialCooldown = DR_INFERNO_CD;
  ctx.log.push("INFERNO! A arena pega fogo!", "death");
}

export function resolveDragonRoar(caster: Enemy, ctx: EnemyAIContext): void {
  ctx.applyPlayerStun(1);
  caster.specialCooldown = DR_ROAR_CD;
  ctx.log.push("RUGIDO DO DRAGÃO! Atordoado!", "death");
  ctx.spawnParticles(caster.gridPos.x * TILE_SIZE, caster.gridPos.y * TILE_SIZE, 0xff6600, 20, 500);
}

export function resolveMultiBreath(caster: Enemy, ctx: EnemyAIContext): void {
  const base = { x: Math.sign(ctx.player.gridPos.x - caster.gridPos.x), y: Math.sign(ctx.player.gridPos.y - caster.gridPos.y) };
  const perps = [
    base,
    { x: base.x + base.y, y: base.y - base.x },
    { x: base.x - base.y, y: base.y + base.x },
  ];
  for (const d of perps) {
    const target = { x: caster.gridPos.x + d.x * 5, y: caster.gridPos.y + d.y * 5 };
    const pts = buildArcTiles(caster.gridPos, d, 1, (x, y) => ctx.floor.isWalkable(x, y));
    if (pts.length > 0) {
      ctx.pendingAttacks.push({ attacker: caster, targetTiles: pts, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.2, isRanged: false, kind: "breath" });
    }
    void target;
  }
  caster.specialCooldown = DR_MULTI_CD;
  ctx.log.push("Sopro Triplo!", "death");
}

export function resolveMeteorRain(caster: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.floor.rooms[ctx.bossRoomIdx()];
  if (!room) return;
  const meteors = buildMineFieldTiles(caster.gridPos, 3, ctx.lootRng, room, (x, y) => ctx.floor.isWalkable(x, y));
  for (let i = 0; i < meteors.length; i++) {
    const center = meteors[i]!;
    const splash = buildSquareTiles(center, 1, (x, y) => ctx.floor.isWalkable(x, y));
    ctx.pendingAttacks.push({ attacker: caster, targetTiles: [center, ...splash], elapsed: -i * 0.4, duration: 1.2, isRanged: false, kind: "meteor_rain" });
  }
  caster.specialCooldown = DR_METEOR_CD;
  ctx.log.push("Chuva de Meteoros!", "death");
}

// ── kun ──────────────────────────────────────────────────────────

export function resolveTidalPressure(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.1, isRanged: false, kind: "tidal_pressure" });
  caster.specialCooldown = KN_TIDAL_PRESSURE_CD;
  ctx.log.push("Pressão das Marés!", "death");
}

export function resolveDeepCurrent(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildParallelLinesTiles(caster.gridPos, dir, 3, 1, 8, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.2, isRanged: false, kind: "deep_current" });
  caster.specialCooldown = KN_DEEP_CURRENT_CD;
  ctx.log.push("Corrente Profunda!", "death");
}

export function resolveSeaSurge(caster: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.floor.rooms[ctx.bossRoomIdx()];
  if (!room) return;
  const checkerOffset = (caster.specialCooldown % 2 === 0) ? 0 : 1;
  const tiles: Vec2[] = [];
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      if (!ctx.floor.isWalkable(x, y)) continue;
      if (((x - room.x) + (y - room.y) + checkerOffset) % 2 === 0) tiles.push({ x, y });
    }
  }
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: ATTACK_TELEGRAPH_S * 1.5, isRanged: false, kind: "sea_surge" });
  caster.specialCooldown = 4;
  ctx.log.push("Vaga do Mar!", "death");
}

export function resolveTsunami(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const room = ctx.floor.rooms[ctx.bossRoomIdx()];
  if (!room) return;
  const tiles = buildTsunamiTiles(room, dir, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 2.0, isRanged: false, kind: "tsunami" });
  caster.specialCooldown = KN_TSUNAMI_CD;
  ctx.log.push("TSUNAMI! Fique perto do Kun!", "death");
}

export function resolveVoidWave(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildBoneSpearTiles(caster.gridPos, dir, 20, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 0.35, isRanged: false, kind: "void_wave" });
  caster.specialCooldown = KN_VOID_WAVE_CD;
  ctx.log.push("Onda do Vazio!", "death");
}

export function resolveAbyssalPull(caster: Enemy, ctx: EnemyAIContext): void {
  const dx = Math.sign(caster.gridPos.x - ctx.player.gridPos.x);
  const dy = Math.sign(caster.gridPos.y - ctx.player.gridPos.y);
  ctx.applyPlayerKnockback(dx * 3, dy * 3);
  caster.specialCooldown = KN_ABYSSAL_PULL_CD;
  ctx.log.push("Atração Abissal! Puxado para o Kun!", "death");
}

export function resolveTidalApocalypse(caster: Enemy, ctx: EnemyAIContext): void {
  const room = ctx.floor.rooms[ctx.bossRoomIdx()];
  if (!room) return;
  const tiles = buildScatterTiles(room, 0.80, ctx.lootRng, (x, y) => ctx.floor.isWalkable(x, y))
    .filter(t => manhattan(t, caster.gridPos) > 1);
  ctx.pendingAttacks.push({ attacker: caster, targetTiles: tiles, elapsed: 0, duration: 2.0, isRanged: false, kind: "tidal_apocalypse" });
  caster.specialCooldown = KN_TIDAL_APOCALYPSE_CD;
  ctx.log.push("APOCALIPSE TIDAL! 80% do campo em perigo!", "death");
}

// ── nordic enemies ────────────────────────────────────────────────

export function resolveShieldBash(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [target], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S, isRanged: false, kind: "shield_bash",
  });
  caster.specialCooldown = NK_SHIELD_BASH_CD;
  ctx.log.push("Viking golpeia com o escudo!", "death");
}

export function resolveFrenzyStrike(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [target], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S * 0.6, isRanged: false, kind: "frenzy_strike",
  });
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [target], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S, isRanged: false, kind: "frenzy_strike",
  });
  caster.specialCooldown = NK_SHIELD_BASH_CD;
  ctx.log.push("Viking entra em frenesi!", "death");
}

export function resolveSpearThrow(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [target], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "spear_throw",
  });
  caster.specialCooldown = NK_SPEAR_THROW_CD;
}

export function resolveIceSlam(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: tiles, elapsed: 0,
    duration: ATTACK_TELEGRAPH_S * 1.5, isRanged: false, kind: "ice_slam",
  });
  caster.specialCooldown = NK_ICE_SLAM_CD;
  ctx.log.push("Jotun de Gelo ergue os punhos!", "death");
}

export function resolvePackHowl(caster: Enemy, ctx: EnemyAIContext): void {
  const wolves = ctx.enemies.filter(
    e => !e.isDead && e.kind === "fenrir_wolf" && e !== caster &&
    manhattan(e.gridPos, caster.gridPos) <= 3,
  );
  for (const w of wolves) w.stats.attack += 1;
  caster.specialCooldown = NK_PACK_HOWL_CD;
  ctx.log.push("Os lobos uivam em conjunto!", "death");
}

// ── midgard serpente ──────────────────────────────────────────────

export function resolveSerpentWave(caster: Enemy, dir: Vec2, ctx: EnemyAIContext): void {
  const tiles = buildWaveTiles(caster.gridPos, dir, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: tiles, elapsed: 0,
    duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "serpent_wave",
  });
  caster.specialCooldown = NK_SERPENT_WAVE_CD;
}

export function resolvePoisonBorder(caster: Enemy, ctx: EnemyAIContext): void {
  caster.serpentPoisonActive = true;
  caster.specialCooldown = NK_POISON_BORDER_CD;
  ctx.log.push("Veneno envolve a arena!", "death");
}

export function resolveSerpentTail(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [target], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S, isRanged: false, kind: "serpent_tail",
  });
  ctx.applyPlayerKnockback(
    Math.sign(target.x - caster.gridPos.x),
    Math.sign(target.y - caster.gridPos.y),
  );
  caster.specialCooldown = NK_SERPENT_WAVE_CD;
}

export function resolveSerpentCoil(caster: Enemy, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, 1, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: tiles, elapsed: 0,
    duration: ATTACK_TELEGRAPH_S * 1.2, isRanged: false, kind: "serpent_coil",
  });
  caster.specialCooldown = NK_SERPENT_COIL_CD;
  ctx.log.push("A Serpente enrola a arena!", "death");
}

export function resolveVenomStorm(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: tiles, elapsed: 0,
    duration: 1.4, isRanged: true, kind: "venom_storm",
  });
  caster.specialCooldown = NK_VENOM_STORM_CD;
  ctx.log.push("Tempestade de veneno!", "death");
}

// ── thor ──────────────────────────────────────────────────────────

export function resolveHammerThrow(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  const dx = Math.sign(target.x - caster.gridPos.x) || 1;
  const dy = Math.sign(target.y - caster.gridPos.y);
  const tiles = buildBoneSpearTiles(caster.gridPos, { x: dx, y: dy }, 6,
    (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [target, ...tiles], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "hammer_throw",
  });
  caster.specialCooldown = NK_HAMMER_THROW_CD;
}

export function resolveLightningStrike(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [target], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S * 0.8, isRanged: true, kind: "lightning_strike",
  });
  caster.specialCooldown = NK_HAMMER_THROW_CD;
}

export function resolveChainLightning(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  const primary = [target];
  const secondary = ctx.enemies
    .filter(e => !e.isDead && e !== caster &&
      manhattan(e.gridPos, target) <= 2)
    .slice(0, 2)
    .map(e => ({ x: e.gridPos.x, y: e.gridPos.y }));
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [...primary, ...secondary], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "chain_lightning",
  });
  caster.specialCooldown = NK_CHAIN_LIGHTNING_CD;
  ctx.log.push("Raio encadeado!", "death");
}

export function resolveSummonValkyries(caster: Enemy, ctx: EnemyAIContext, scene: Phaser.Scene): void {
  for (let i = 0; i < 2; i++) {
    const pos = nearbyFreeForSummon(caster.gridPos.x, caster.gridPos.y, ctx);
    if (pos) resolveSummon(caster, pos.x, pos.y, ctx, scene, "valkyrie");
  }
  caster.specialCooldown = NK_SUMMON_VALKYRIES_CD;
  ctx.log.push("Thor invoca Valquírias!", "death");
}

export function resolveStormForm(caster: Enemy, ctx: EnemyAIContext): void {
  caster.thorStormActive = true;
  caster.specialCooldown = NK_STORM_FORM_CD;
  ctx.log.push("Thor entra na Forma Tempestade!", "death");
}

export function resolveMjolnirSpin(caster: Enemy, radius: number, ctx: EnemyAIContext): void {
  const tiles = buildSquareTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: tiles, elapsed: 0,
    duration: ATTACK_TELEGRAPH_S * 1.3, isRanged: false, kind: "mjolnir_spin",
  });
  caster.specialCooldown = NK_MJOLNIR_SPIN_CD;
  ctx.log.push("Mjolnir gira!", "death");
}

// ── loki ──────────────────────────────────────────────────────────

export function resolveSpawnLokiClones(caster: Enemy, ctx: EnemyAIContext, scene: Phaser.Scene): void {
  for (let i = 0; i < 2; i++) {
    const pos = nearbyFreeForSummon(caster.gridPos.x, caster.gridPos.y, ctx);
    if (pos) {
      const clone = new Enemy(pos.x, pos.y, {
        ...ENEMY_CONFIGS["loki"],
        stats: { hp: Math.max(1, Math.round(caster.stats.maxHp / 2)), maxHp: Math.max(1, Math.round(caster.stats.maxHp / 2)), attack: caster.stats.attack, defense: 0 },
        xpValue: 0,
      });
      clone.isClone = true;
      ctx.enemies.push(clone);
      const go = scene.add.image(pos.x * TILE_SIZE + TILE_SIZE / 2, pos.y * TILE_SIZE + TILE_SIZE / 2, ENEMY_TEX_MAP["loki"])
        .setOrigin(0.5).setAlpha(0.6);
      ctx.entityLayer.add(go);
      ctx.enemyGOs.set(clone, go);
    }
  }
  caster.lokiClonesSpawned = true;
  caster.specialCooldown = NK_SPAWN_LOKI_CLONES_CD;
  ctx.log.push("Loki invoca clones de ilusão!", "death");
}

export function resolveLokiSwap(caster: Enemy, ctx: EnemyAIContext): void {
  const px = ctx.player.gridPos.x;
  const py = ctx.player.gridPos.y;
  ctx.player.gridPos.x = caster.gridPos.x;
  ctx.player.gridPos.y = caster.gridPos.y;
  caster.gridPos.x = px;
  caster.gridPos.y = py;
  caster.renderPos.x = px;
  caster.renderPos.y = py;
  caster.lokiSwapsUsed++;
  caster.specialCooldown = NK_LOKI_SWAP_CD;
  ctx.log.push("Loki troca de lugar com você!", "death");
}

export function resolveControlHex(caster: Enemy, ctx: EnemyAIContext): void {
  ctx.applyHex(LICH_HEX_TURNS);
  caster.specialCooldown = NK_CONTROL_HEX_CD;
  ctx.log.push("Loki controla sua mente!", "death");
}

export function resolveIllusionAttack(caster: Enemy, target: Vec2, ctx: EnemyAIContext): void {
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: [target], elapsed: 0,
    duration: ATTACK_TELEGRAPH_S, isRanged: true, kind: "illusion_attack",
  });
  caster.specialCooldown = NK_CONTROL_HEX_CD;
}

export function resolveChaosField(caster: Enemy, radius: number, ctx: EnemyAIContext, scene: Phaser.Scene): void {
  const tiles = buildSquareTiles(caster.gridPos, radius, (x, y) => ctx.floor.isWalkable(x, y));
  ctx.pendingAttacks.push({
    attacker: caster, targetTiles: tiles, elapsed: 0,
    duration: 1.2, isRanged: false, kind: "chaos_field",
  });
  const pos = nearbyFreeForSummon(caster.gridPos.x, caster.gridPos.y, ctx);
  if (pos) resolveSummon(caster, pos.x, pos.y, ctx, scene, "goblin");
  caster.specialCooldown = NK_CHAOS_FIELD_CD;
  ctx.log.push("Campo do Caos!", "death");
}

export function resolveTrueForm(caster: Enemy, ctx: EnemyAIContext): void {
  const heal = Math.round(caster.stats.maxHp * 0.15);
  caster.stats.hp = Math.min(caster.stats.maxHp, caster.stats.hp + heal);
  caster.specialCooldown = NK_TRUE_FORM_CD;
  ctx.log.push(`Loki revela sua verdadeira forma! Recupera ${heal} HP.`, "death");
}

// ── nine_tail_fox ─────────────────────────────────────────────────

export function resolveSpawnClones(source: Enemy, ctx: EnemyAIContext, scene: Phaser.Scene): void {
  let spawned = 0;
  const DIRS8: Array<[number, number]> = [
    [2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,2],[2,-2],[-2,-2],
  ];
  for (const [dx, dy] of DIRS8) {
    if (spawned >= 2) break;
    const x = source.gridPos.x + dx;
    const y = source.gridPos.y + dy;
    if (!ctx.floor.isWalkable(x, y) || ctx.actorAt(x, y)) continue;
    const clone = new Enemy(x, y, {
      ...ENEMY_CONFIGS["nine_tail_fox"],
      stats: { hp: 1, maxHp: 1, attack: source.stats.attack, defense: 0 },
      sightRange: 0,
      xpValue: 0,
    });
    clone.isClone = true;
    ctx.enemies.push(clone);
    const texKey = ENEMY_TEX_MAP[source.kind];
    const go = scene.add.image(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, texKey)
      .setOrigin(0.5).setAlpha(0.6);
    ctx.entityLayer.add(go);
    ctx.enemyGOs.set(clone, go);
    spawned++;
  }
  if (spawned > 0) ctx.log.push("A Raposa invoca clones falsos!", "death");
}
