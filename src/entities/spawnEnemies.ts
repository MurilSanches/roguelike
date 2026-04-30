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
  type EnemyConfig,
} from "./Enemy";

export interface SpawnOptions {
  minPerRoom?: number;
  maxPerRoom?: number;
  skipRoomIndices?: ReadonlyArray<number>;
  depth?: number;
}

const DEFAULTS = {
  minPerRoom: 0,
  maxPerRoom: 2,
  depth: 1,
};

const configsForDepth = (depth: number): EnemyConfig[] => {
  const pos = ((depth - 1) % 15) + 1;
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
  return [QILIN_CONFIG, PIXIU_CONFIG, NIAN_CONFIG, NINE_TAIL_FOX_CONFIG];
};

const scaleConfig = (config: EnemyConfig, depth: number): EnemyConfig => {
  const tier = Math.floor((depth - 1) / 3);
  if (tier === 0) return config;
  const hp  = Math.round(config.stats.hp     * (1 + tier * 0.10));
  const atk = Math.round(config.stats.attack * (1 + tier * 0.05));
  return { ...config, stats: { hp, maxHp: hp, attack: atk, defense: config.stats.defense } };
};

export const spawnEnemies = (
  floor: Floor,
  rng: Rng,
  opts: SpawnOptions = {},
): Enemy[] => {
  const min   = opts.minPerRoom ?? DEFAULTS.minPerRoom;
  const max   = opts.maxPerRoom ?? DEFAULTS.maxPerRoom;
  const depth = opts.depth      ?? DEFAULTS.depth;
  const skip  = new Set(opts.skipRoomIndices ?? [0]);
  const pool  = configsForDepth(depth).map(c => scaleConfig(c, depth));

  const enemies: Enemy[] = [];
  const taken = new Set<string>();
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);

  for (let i = 0; i < floor.rooms.length; i++) {
    if (skip.has(i)) continue;
    const count = min + rng.int(0, max - min + 1);
    for (let k = 0; k < count; k++) {
      const pos = pickSpawnTile(floor.rooms[i]!, floor, rng, taken);
      if (!pos) break;
      taken.add(`${pos.x},${pos.y}`);
      enemies.push(new Enemy(pos.x, pos.y, rng.pick(pool)));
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
