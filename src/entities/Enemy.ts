import { lerp } from "../utils/math";
import { Actor } from "./Actor";
import type { Stats } from "./Stats";

const LERP_SPEED = 16;

export type EnemyKind = "goblin" | "orc" | "troll" | "skeleton" | "lich" | "dragon";

export interface EnemyConfig {
  kind: EnemyKind;
  stats: Stats;
  sightRange: number;
  xpValue: number;
  regenPerTurn?: number;   // troll regeneration
  rangedRange?: number;    // skeleton ranged attack range
}

export const GOBLIN_CONFIG: EnemyConfig = {
  kind: "goblin",
  stats: { hp: 6,  maxHp: 6,  attack: 2, defense: 0 },
  sightRange: 8,
  xpValue: 3,
};

export const ORC_CONFIG: EnemyConfig = {
  kind: "orc",
  stats: { hp: 14, maxHp: 14, attack: 4, defense: 2 },
  sightRange: 6,
  xpValue: 6,
};

export const TROLL_CONFIG: EnemyConfig = {
  kind: "troll",
  stats: { hp: 20, maxHp: 20, attack: 5, defense: 1 },
  sightRange: 5,
  xpValue: 10,
  regenPerTurn: 1,
};

export const SKELETON_CONFIG: EnemyConfig = {
  kind: "skeleton",
  stats: { hp: 8,  maxHp: 8,  attack: 3, defense: 0 },
  sightRange: 10,
  xpValue: 5,
  rangedRange: 5,
};

export const LICH_CONFIG: EnemyConfig = {
  kind: "lich",
  stats: { hp: 30, maxHp: 30, attack: 5, defense: 2 },
  sightRange: 12,
  xpValue: 20,
  rangedRange: 6,
};

export const DRAGON_CONFIG: EnemyConfig = {
  kind: "dragon",
  stats: { hp: 50, maxHp: 50, attack: 8, defense: 3 },
  sightRange: 10,
  xpValue: 35,
};

export const ENEMY_CONFIGS: Record<EnemyKind, EnemyConfig> = {
  goblin:   GOBLIN_CONFIG,
  orc:      ORC_CONFIG,
  troll:    TROLL_CONFIG,
  skeleton: SKELETON_CONFIG,
  lich:     LICH_CONFIG,
  dragon:   DRAGON_CONFIG,
};

export class Enemy extends Actor {
  readonly kind: EnemyKind;
  readonly sightRange: number;
  readonly xpValue: number;
  readonly regenPerTurn: number;
  readonly rangedRange: number;
  phase = 1;
  specialCooldown = 0;

  constructor(x: number, y: number, config: EnemyConfig) {
    super({ x, y }, { ...config.stats });
    this.kind = config.kind;
    this.sightRange = config.sightRange;
    this.xpValue = config.xpValue;
    this.regenPerTurn = config.regenPerTurn ?? 0;
    this.rangedRange  = config.rangedRange  ?? 0;
  }

  update(dt: number): null {
    const t = 1 - Math.exp(-LERP_SPEED * dt);
    this.renderPos.x = lerp(this.renderPos.x, this.gridPos.x, t);
    this.renderPos.y = lerp(this.renderPos.y, this.gridPos.y, t);
    return null;
  }
}
