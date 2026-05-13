import { ELITE_REGEN_INTERVAL_S } from "../config/gameConstants";
import type { Rng } from "../utils/rng";
import type { Floor } from "../world/Floor";
import type { Room } from "../world/Room";
import {
  Enemy,
  GOBLIN_CONFIG,
  ORC_CONFIG,
  SKELETON_CONFIG,
  TROLL_CONFIG,
  ARCHER_CONFIG,
  GHOST_CONFIG,
  SKELETON_TRIPLE_CONFIG,
  SKELETON_REAPER_CONFIG,
  NECROMANCER_CONFIG,
  LONG_CONFIG,
  FENGHUANG_CONFIG,
  QILIN_CONFIG,
  PIXIU_CONFIG,
  NINE_TAIL_FOX_CONFIG,
  NIAN_CONFIG,
  NINE_HEAD_BIRD_CONFIG,
  VIKING_CONFIG,
  VALKYRIE_CONFIG,
  ICE_JOTUN_CONFIG,
  UNDEAD_BERSERKER_CONFIG,
  FENRIR_WOLF_CONFIG,
  type EliteModifier,
  type EnemyConfig,
} from "./Enemy";

export interface SpawnOptions {
  minPerRoom?: number;
  maxPerRoom?: number;
  skipRoomIndices?: ReadonlyArray<number>;
  depth?: number;
}

export const ELITE_ROOM_GOLD_MULT = 1.5;

export const eliteChanceForDepth = (depth: number): number =>
  Math.min(0.25, 0.08 + Math.floor(depth / 5) * 0.02);

const densityForDepth = (depth: number): { min: number; max: number } => {
  if (depth <= 4)  return { min: 0, max: 2 };
  if (depth <= 9)  return { min: 1, max: 3 };
  if (depth <= 14) return { min: 1, max: 4 };
  return { min: 2, max: 5 };
};

const configsForDepth = (depth: number): EnemyConfig[] => {
  const pos = ((depth - 1) % 20) + 1;
  // cave (goblin_cave) — pos 1-5
  if (pos === 1) return [GOBLIN_CONFIG];
  if (pos === 2) return [GOBLIN_CONFIG, ARCHER_CONFIG];
  if (pos === 3) return [GOBLIN_CONFIG, ARCHER_CONFIG, ORC_CONFIG];
  if (pos === 4) return [ARCHER_CONFIG, ORC_CONFIG];
  if (pos === 5) return [ORC_CONFIG, TROLL_CONFIG, ARCHER_CONFIG];
  // catacombs — pos 6-10
  if (pos === 6) return [SKELETON_CONFIG, GHOST_CONFIG];
  if (pos === 7) return [SKELETON_CONFIG, SKELETON_TRIPLE_CONFIG, GHOST_CONFIG];
  if (pos === 8) return [SKELETON_TRIPLE_CONFIG, GHOST_CONFIG, SKELETON_REAPER_CONFIG];
  if (pos === 9) return [SKELETON_TRIPLE_CONFIG, SKELETON_REAPER_CONFIG, NECROMANCER_CONFIG];
  if (pos === 10) return [SKELETON_REAPER_CONFIG, NECROMANCER_CONFIG, GHOST_CONFIG];
  // china mythology — pos 11-15
  if (pos === 11) return [LONG_CONFIG, FENGHUANG_CONFIG];
  if (pos === 12) return [LONG_CONFIG, FENGHUANG_CONFIG, NIAN_CONFIG];
  if (pos === 13) return [NIAN_CONFIG, QILIN_CONFIG, NINE_HEAD_BIRD_CONFIG];
  if (pos === 14) return [PIXIU_CONFIG, NINE_TAIL_FOX_CONFIG, NINE_HEAD_BIRD_CONFIG];
  if (pos === 15) return [QILIN_CONFIG, PIXIU_CONFIG, NIAN_CONFIG, NINE_TAIL_FOX_CONFIG];
  // nordic — pos 16-20
  if (pos === 16) return [VIKING_CONFIG, FENRIR_WOLF_CONFIG];
  if (pos === 17) return [VIKING_CONFIG, VALKYRIE_CONFIG, FENRIR_WOLF_CONFIG];
  if (pos === 18) return [VALKYRIE_CONFIG, ICE_JOTUN_CONFIG, FENRIR_WOLF_CONFIG];
  if (pos === 19) return [ICE_JOTUN_CONFIG, UNDEAD_BERSERKER_CONFIG, VALKYRIE_CONFIG];
  return [UNDEAD_BERSERKER_CONFIG, ICE_JOTUN_CONFIG, VIKING_CONFIG, FENRIR_WOLF_CONFIG];
};

const ELITE_MODIFIERS: EliteModifier[] = ["veloz", "blindado", "explosivo", "regenerador", "espinhoso"];

export function applyEliteModifier(enemy: Enemy, rng: Rng): void {
  enemy.elite = true;
  enemy.eliteModifier = rng.pick(ELITE_MODIFIERS);
  enemy.stats.maxHp  *= 2;
  enemy.stats.hp      = enemy.stats.maxHp;
  enemy.stats.attack += 2;
  enemy.stats.defense += 1;
  enemy.eliteRegenTimer = ELITE_REGEN_INTERVAL_S;
}

const scaleConfig = (config: EnemyConfig, depth: number): EnemyConfig => {
  const tier = Math.floor((depth - 1) / 3);
  if (tier === 0) return config;
  const hp  = Math.round(config.stats.hp     * (1 + tier * 0.10));
  const atk = Math.round(config.stats.attack * (1 + tier * 0.10));
  const def = Math.floor(config.stats.defense + tier * 0.5);
  return { ...config, stats: { hp, maxHp: hp, attack: atk, defense: def } };
};

export const spawnEnemies = (
  floor: Floor,
  rng: Rng,
  opts: SpawnOptions = {},
): Enemy[] => {
  const depth   = opts.depth ?? 1;
  const density = densityForDepth(depth);
  const min     = opts.minPerRoom ?? density.min;
  const max     = opts.maxPerRoom ?? density.max;
  const skip    = new Set(opts.skipRoomIndices ?? [0]);
  const pool    = configsForDepth(depth).map(c => scaleConfig(c, depth));
  const elite   = eliteChanceForDepth(depth);

  const enemies: Enemy[] = [];
  const taken = new Set<string>();
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);

  for (let i = 0; i < floor.rooms.length; i++) {
    if (skip.has(i)) continue;
    const count = min + rng.int(0, max - min + 1);

    // Pick 2 types when spawning 3+ enemies for spread
    let roomPool = pool;
    if (count >= 3 && pool.length >= 2) {
      const t1 = rng.int(0, pool.length);
      let t2 = rng.int(0, pool.length - 1);
      if (t2 >= t1) t2++;
      roomPool = [pool[t1]!, pool[t2]!];
    }

    for (let k = 0; k < count; k++) {
      const pos = pickSpawnTile(floor.rooms[i]!, floor, rng, taken);
      if (!pos) break;
      taken.add(`${pos.x},${pos.y}`);
      const enemy = new Enemy(pos.x, pos.y, rng.pick(roomPool));
      if (depth >= 3 && rng.next() < elite) applyEliteModifier(enemy, rng);
      enemies.push(enemy);
    }
  }
  return enemies;
};

const pickSpawnTile = (
  room: Room,
  floor: Floor,
  rng: Rng,
  taken: ReadonlySet<string>,
  attempts = 12,
): { x: number; y: number } | null => {
  for (let a = 0; a < attempts; a++) {
    const x = room.x + rng.int(0, room.w);
    const y = room.y + rng.int(0, room.h);
    const key = `${x},${y}`;
    if (taken.has(key) || !floor.isWalkable(x, y)) continue;
    return { x, y };
  }
  return null;
};

export function spawnEliteRoom(room: Room, floor: Floor, rng: Rng, depth: number): Enemy[] {
  const pool = configsForDepth(depth).map(c => scaleConfig(c, depth));
  const taken = new Set<string>();
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);
  const result: Enemy[] = [];

  const elitePos = pickSpawnTile(room, floor, rng, taken);
  if (elitePos) {
    taken.add(`${elitePos.x},${elitePos.y}`);
    const e = new Enemy(elitePos.x, elitePos.y, rng.pick(pool));
    applyEliteModifier(e, rng);
    e.goldMultiplier = ELITE_ROOM_GOLD_MULT;
    result.push(e);
  }

  const normalPos = pickSpawnTile(room, floor, rng, taken);
  if (normalPos) {
    taken.add(`${normalPos.x},${normalPos.y}`);
    const e = new Enemy(normalPos.x, normalPos.y, rng.pick(pool));
    e.goldMultiplier = ELITE_ROOM_GOLD_MULT;
    result.push(e);
  }

  return result;
}

export function spawnEnemiesInRoom(
  room: Room,
  floor: Floor,
  rng: Rng,
  depth: number,
  opts: { min?: number; max?: number } = {},
): Enemy[] {
  const density = densityForDepth(depth);
  const min = opts.min ?? Math.max(1, density.min);
  const max = opts.max ?? Math.max(min, density.max);
  const count = min + rng.int(0, max - min + 1);
  const pool = configsForDepth(depth).map(c => scaleConfig(c, depth));
  const elite = eliteChanceForDepth(depth);
  const taken = new Set<string>();
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);
  const result: Enemy[] = [];

  let roomPool = pool;
  if (count >= 3 && pool.length >= 2) {
    const t1 = rng.int(0, pool.length);
    let t2 = rng.int(0, pool.length - 1);
    if (t2 >= t1) t2++;
    roomPool = [pool[t1]!, pool[t2]!];
  }

  for (let k = 0; k < count; k++) {
    const pos = pickSpawnTile(room, floor, rng, taken);
    if (!pos) break;
    taken.add(`${pos.x},${pos.y}`);
    const e = new Enemy(pos.x, pos.y, rng.pick(roomPool));
    if (depth >= 3 && rng.next() < elite) applyEliteModifier(e, rng);
    result.push(e);
  }

  return result;
}

export function spawnDensityRoom(room: Room, floor: Floor, rng: Rng, depth: number): Enemy[] {
  const density = densityForDepth(depth);
  const pool = configsForDepth(depth).map(c => scaleConfig(c, depth));
  const elite = eliteChanceForDepth(depth);
  const taken = new Set<string>();
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);
  const result: Enemy[] = [];

  for (let k = 0; k < density.max; k++) {
    const pos = pickSpawnTile(room, floor, rng, taken);
    if (!pos) break;
    taken.add(`${pos.x},${pos.y}`);
    const e = new Enemy(pos.x, pos.y, rng.pick(pool));
    if (depth >= 3 && rng.next() < elite) applyEliteModifier(e, rng);
    result.push(e);
  }

  return result;
}
