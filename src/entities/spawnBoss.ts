import type { Rng } from "../utils/rng";
import type { Floor } from "../world/Floor";
import { roomCenter, roomContains } from "../world/Room";
import { Enemy, DRAGON_CONFIG, LICH_CONFIG, type EnemyConfig } from "./Enemy";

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

// Scales boss stats by depth tier (every 5 levels = 1 tier)
const scaleBossConfig = (base: EnemyConfig, depth: number): EnemyConfig => {
  const tier = Math.floor((depth - 5) / 5); // 0 at depth 5, 1 at depth 10...
  if (tier <= 0) return base;
  const hpMult = 1 + tier * 0.5;
  return {
    ...base,
    stats: {
      hp:      Math.round(base.stats.hp * hpMult),
      maxHp:   Math.round(base.stats.maxHp * hpMult),
      attack:  base.stats.attack + tier * 2,
      defense: base.stats.defense + Math.floor(tier / 2),
    },
  };
};

export const spawnBoss = (floor: Floor, depth: number, _rng: Rng): Enemy | null => {
  if (depth % 5 !== 0) return null;
  const base = depth % 10 === 0 ? DRAGON_CONFIG : LICH_CONFIG;
  const config = scaleBossConfig(base, depth);
  const idx = bossRoomIndex(floor);
  if (idx < 0) return null;
  const center = roomCenter(floor.rooms[idx]!);
  return new Enemy(center.x, center.y, config);
};
