import type { Rng } from "../utils/rng";
import type { Floor } from "../world/Floor";
import type { Room } from "../world/Room";
import {
  Enemy,
  GOBLIN_CONFIG,
  ORC_CONFIG,
  SKELETON_CONFIG,
  TROLL_CONFIG,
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
  if (depth <= 2) return [GOBLIN_CONFIG];
  if (depth <= 4) return [GOBLIN_CONFIG, GOBLIN_CONFIG, ORC_CONFIG];
  if (depth <= 6) return [GOBLIN_CONFIG, ORC_CONFIG, SKELETON_CONFIG];
  return [ORC_CONFIG, SKELETON_CONFIG, TROLL_CONFIG];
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
  const pool  = configsForDepth(depth);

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
