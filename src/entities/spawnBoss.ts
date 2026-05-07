import type { Rng } from "../utils/rng";
import type { Floor } from "../world/Floor";
import { roomCenter, roomContains } from "../world/Room";
import {
  Enemy,
  DRAGON_CONFIG, LICH_CONFIG,
  GOBLIN_KING_CONFIG, ORC_KING_CONFIG, TROLL_KING_CONFIG, GHOST_KING_CONFIG,
  SUN_WUKONG_CONFIG, JIANGSHI_CONFIG, KUN_CONFIG,
  type EnemyConfig,
} from "./Enemy";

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

// 15-floor theme cycle: cave(1-5) / catacombs(6-10) / china(11-15); repeats
// depth  5→GoblinKing, 10→GhostKing,  15→SunWukong
//       20→OrcKing,    25→Lich,        30→Jiangshi
//       35→TrollKing,  40→Dragon,      45→Kun  (then repeats)
const BOSS_CYCLE: EnemyConfig[] = [
  GOBLIN_KING_CONFIG,  // idx 0 → depth 5
  GHOST_KING_CONFIG,   // idx 1 → depth 10
  SUN_WUKONG_CONFIG,   // idx 2 → depth 15
  ORC_KING_CONFIG,     // idx 3 → depth 20
  LICH_CONFIG,         // idx 4 → depth 25
  JIANGSHI_CONFIG,     // idx 5 → depth 30
  TROLL_KING_CONFIG,   // idx 6 → depth 35
  DRAGON_CONFIG,       // idx 7 → depth 40
  KUN_CONFIG,          // idx 8 → depth 45
];

const scaleBossConfig = (base: EnemyConfig, depth: number): EnemyConfig => {
  const cycleIdx = BOSS_CYCLE.findIndex(c => c.kind === base.kind);
  const firstDepth = (cycleIdx + 1) * 5;
  const depthSteps = Math.max(0, Math.floor((depth - firstDepth) / 45));
  const HP_BASES: Partial<Record<string, number>> = {
    goblin_king: 160, orc_king: 240, troll_king: 300,
    ghost_king: 200, lich: 300, dragon: 500,
    sun_wukong: 400, jiangshi: 300, kun: 450,
  };
  const HP_MULTS: Partial<Record<string, number>> = {
    goblin_king: 1.4, orc_king: 1.45, troll_king: 1.5,
    ghost_king: 1.5, lich: 1.5, dragon: 1.6,
    sun_wukong: 1.55, jiangshi: 1.5, kun: 1.6,
  };
  const hpBase = HP_BASES[base.kind] ?? 200;
  const hpMult = HP_MULTS[base.kind] ?? 1.5;
  const hp = Math.round(hpBase * Math.pow(hpMult, depthSteps));
  const tier = Math.max(0, Math.floor((depth - 5) / 5));
  return {
    ...base,
    stats: {
      hp,
      maxHp:   hp,
      attack:  base.stats.attack + tier * 2,
      defense: base.stats.defense + Math.floor(tier / 2),
    },
  };
};

const BOSS_DISPLAY_NAMES: Record<string, string> = {
  goblin_king: "REI GOBLIN",
  ghost_king:  "REI FANTASMA",
  orc_king:    "REI ORC",
  lich:        "LICH",
  troll_king:  "REI TROLL",
  dragon:      "DRAGÃO",
  sun_wukong:  "SUN WUKONG",
  jiangshi:    "JIANGSHI",
  kun:         "KUN",
};

export const getBossDisplayName = (depth: number): string | null => {
  if (depth % 5 !== 0) return null;
  const idx = ((depth / 5) - 1) % BOSS_CYCLE.length;
  return BOSS_DISPLAY_NAMES[BOSS_CYCLE[idx]!.kind] ?? null;
};

export const spawnBoss = (floor: Floor, depth: number, _rng: Rng): Enemy | null => {
  if (depth % 5 !== 0) return null;
  const idx = ((depth / 5) - 1) % BOSS_CYCLE.length;
  const base = BOSS_CYCLE[idx]!;
  const config = scaleBossConfig(base, depth);
  const roomIdx = bossRoomIndex(floor);
  if (roomIdx < 0) return null;
  const center = roomCenter(floor.rooms[roomIdx]!);
  const enemy = new Enemy(center.x, center.y, config);
  // Ghost King starts invulnerable (phase 1 = ethereal); becomes vulnerable after each haunt
  if (base.kind === "ghost_king") enemy.invulnerableFor = 1.0;
  return enemy;
};
