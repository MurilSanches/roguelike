import type { Rng } from "../utils/rng";
import type { Floor } from "../world/Floor";
import { roomCenter, roomContains } from "../world/Room";
import { BLOOD_PORTAL_HP_FRACTION } from "../config/gameConstants";
import { Enemy } from "./Enemy";
import type { EnemyConfig } from "./EnemyConfig";
import { BOSS_REGISTRY, BOSS_CYCLE_ENTRIES, type BossKind } from "./BossRegistry";

export const bossRoomIndex = (floor: Floor): number => {
  let bestIdx = -1;
  let bestArea = 0;
  for (let i = 0; i < floor.rooms.length; i++) {
    const room = floor.rooms[i]!;
    if (roomContains(room, floor.entrance.x, floor.entrance.y)) continue;
    const area = room.w * room.h;
    if (area > bestArea) { bestIdx = i; bestArea = area; }
  }
  return bestIdx;
};

const scaleBossConfig = (base: EnemyConfig, depth: number): EnemyConfig => {
  const entry = BOSS_REGISTRY[base.kind as BossKind];
  const depthSteps = Math.max(0, Math.floor((depth - entry.cycleDepth) / 60));
  const hp = Math.round(entry.hpBase * Math.pow(entry.hpMult, depthSteps));
  const tier = Math.max(0, Math.floor((depth - 5) / 5));
  return {
    ...base,
    stats: {
      hp,
      maxHp:   hp,
      attack:  base.stats.attack  + tier * 2,
      defense: base.stats.defense + Math.floor(tier / 2),
    },
  };
};

export const getBossDisplayName = (depth: number): string | null => {
  if (depth % 5 !== 0) return null;
  const idx = ((depth / 5) - 1) % BOSS_CYCLE_ENTRIES.length;
  return BOSS_CYCLE_ENTRIES[idx]!.displayName;
};

export const spawnBoss = (floor: Floor, depth: number, _rng: Rng): Enemy | null => {
  if (depth % 5 !== 0) return null;
  const idx = ((depth / 5) - 1) % BOSS_CYCLE_ENTRIES.length;
  const entry = BOSS_CYCLE_ENTRIES[idx]!;
  const config = scaleBossConfig(entry.config, depth);
  const roomIdx = bossRoomIndex(floor);
  if (roomIdx < 0) return null;
  const center = roomCenter(floor.rooms[roomIdx]!);
  const enemy = new Enemy(center.x, center.y, config);
  if (entry.config.kind === "ghost_king") enemy.invulnerableFor = 1.0;
  return enemy;
};

export const spawnBossAt = (depth: number, pos: { x: number; y: number }): Enemy | null => {
  if (depth % 5 !== 0) return null;
  const idx = ((depth / 5) - 1) % BOSS_CYCLE_ENTRIES.length;
  const entry = BOSS_CYCLE_ENTRIES[idx]!;
  const enemy = new Enemy(pos.x, pos.y, scaleBossConfig(entry.config, depth));
  if (entry.config.kind === "ghost_king") enemy.invulnerableFor = 1.0;
  return enemy;
};

export const BOSS_CYCLE_KINDS = new Set(BOSS_CYCLE_ENTRIES.map(e => e.config.kind));

export const spawnBloodPortalBoss = (floor: Floor, depth: number, roomIdx: number): Enemy | null => {
  if (depth % 5 === 0) return null;
  const prevBossDepth = Math.floor((depth - 1) / 5) * 5;
  if (prevBossDepth <= 0) return null;
  const idx = ((prevBossDepth / 5) - 1) % BOSS_CYCLE_ENTRIES.length;
  const entry = BOSS_CYCLE_ENTRIES[idx]!;
  const config = scaleBossConfig(entry.config, prevBossDepth);
  const portalHp = Math.max(1, Math.round(config.stats.hp * BLOOD_PORTAL_HP_FRACTION));
  const portalConfig = {
    ...config,
    stats: { ...config.stats, hp: portalHp, maxHp: portalHp },
  };
  const room = floor.rooms[roomIdx];
  if (!room) return null;
  const center = roomCenter(room);
  const enemy = new Enemy(center.x, center.y, portalConfig);
  enemy.isBloodPortalBoss = true;
  return enemy;
};

export const spawnShadow = (
  floor: Floor,
  depth: number,
  defeatedBossDepths: readonly number[],
  _rng: Rng,
): Enemy | null => {
  const shadowSourceDepth = depth - 10;
  if (shadowSourceDepth <= 0) return null;
  if (shadowSourceDepth % 5 !== 0) return null;
  if (!defeatedBossDepths.includes(shadowSourceDepth)) return null;

  const idx = ((shadowSourceDepth / 5) - 1) % BOSS_CYCLE_ENTRIES.length;
  const entry = BOSS_CYCLE_ENTRIES[idx]!;
  const config = scaleBossConfig(entry.config, shadowSourceDepth);
  const shadowHp = Math.round(config.stats.hp * 1.5);
  const shadowConfig = {
    ...config,
    stats: { ...config.stats, hp: shadowHp, maxHp: shadowHp },
  };

  const roomIdx = bossRoomIndex(floor);
  if (roomIdx < 0) return null;
  const room = floor.rooms[roomIdx]!;
  const center = roomCenter(room);
  const sx = Math.min(center.x + 2, room.x + room.w - 2);
  const sy = center.y;

  const shadow = new Enemy(sx, sy, shadowConfig);
  shadow.isShadow = true;
  return shadow;
};

export const spawnShadowAt = (
  depth: number,
  defeatedBossDepths: readonly number[],
  pos: { x: number; y: number },
): Enemy | null => {
  const shadowSourceDepth = depth - 10;
  if (shadowSourceDepth <= 0) return null;
  if (shadowSourceDepth % 5 !== 0) return null;
  if (!defeatedBossDepths.includes(shadowSourceDepth)) return null;

  const idx = ((shadowSourceDepth / 5) - 1) % BOSS_CYCLE_ENTRIES.length;
  const entry = BOSS_CYCLE_ENTRIES[idx]!;
  const config = scaleBossConfig(entry.config, shadowSourceDepth);
  const shadowHp = Math.round(config.stats.hp * 1.5);
  const shadowConfig = {
    ...config,
    stats: { ...config.stats, hp: shadowHp, maxHp: shadowHp },
  };
  const shadow = new Enemy(pos.x, pos.y, shadowConfig);
  shadow.isShadow = true;
  return shadow;
};
