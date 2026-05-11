import { lerp } from "../utils/math";
import { Actor } from "./Actor";
import type { Stats } from "./Stats";

const TRANSIT_THRESHOLD = 0.05;

export type EliteModifier = "veloz" | "blindado" | "explosivo" | "regenerador" | "espinhoso";

export type EnemyKind =
  | "goblin" | "orc" | "troll" | "skeleton" | "lich" | "dragon"
  | "archer" | "ghost" | "skeleton_triple" | "skeleton_reaper" | "necromancer"
  | "goblin_king" | "orc_king" | "troll_king" | "ghost_king"
  | "long" | "fenghuang" | "qilin" | "pixiu" | "nine_tail_fox" | "nian" | "nine_head_bird"
  | "sun_wukong" | "jiangshi" | "kun";

export interface EnemyConfig {
  kind: EnemyKind;
  stats: Stats;
  sightRange: number;
  xpValue: number;
  regenPerTurn?: number;
  rangedRange?: number;
  moveSpeed?: number; // lerp speed for visual movement (tiles/sec feel)
  ignoresWalls?: boolean;
  stealsConsumable?: boolean; // Pixiu: steals 1 consumable on hit
  isCloneSource?: boolean;    // Nine-tail fox: spawns fake clones
  fleesLight?: boolean;       // Nian: retreats from lit tiles
}

export const GOBLIN_CONFIG: EnemyConfig = {
  kind: "goblin",
  stats: { hp: 10, maxHp: 10, attack: 2, defense: 0 },
  sightRange: 8,
  xpValue: 3,
  moveSpeed: 14,
};

export const ORC_CONFIG: EnemyConfig = {
  kind: "orc",
  stats: { hp: 20, maxHp: 20, attack: 4, defense: 2 },
  sightRange: 6,
  xpValue: 6,
  moveSpeed: 8,
};

export const TROLL_CONFIG: EnemyConfig = {
  kind: "troll",
  stats: { hp: 30, maxHp: 30, attack: 5, defense: 1 },
  sightRange: 5,
  xpValue: 10,
  regenPerTurn: 1,
  moveSpeed: 4,
};

export const SKELETON_CONFIG: EnemyConfig = {
  kind: "skeleton",
  stats: { hp: 12, maxHp: 12, attack: 3, defense: 0 },
  sightRange: 10,
  xpValue: 5,
  rangedRange: 5,
  moveSpeed: 11,
};

export const LICH_CONFIG: EnemyConfig = {
  kind: "lich",
  stats: { hp: 30, maxHp: 30, attack: 5, defense: 2 },
  sightRange: 12,
  xpValue: 20,
  rangedRange: 6,
  moveSpeed: 7,
};

export const DRAGON_CONFIG: EnemyConfig = {
  kind: "dragon",
  stats: { hp: 50, maxHp: 50, attack: 8, defense: 3 },
  sightRange: 10,
  xpValue: 35,
  moveSpeed: 5,
};

export const ARCHER_CONFIG: EnemyConfig = {
  kind: "archer",
  stats: { hp: 8, maxHp: 8, attack: 3, defense: 0 },
  sightRange: 10,
  xpValue: 4,
  rangedRange: 5,
  moveSpeed: 12,
};

export const GHOST_CONFIG: EnemyConfig = {
  kind: "ghost",
  stats: { hp: 10, maxHp: 10, attack: 3, defense: 0 },
  sightRange: 9,
  xpValue: 6,
  ignoresWalls: true,
  moveSpeed: 9,
};

export const SKELETON_TRIPLE_CONFIG: EnemyConfig = {
  kind: "skeleton_triple",
  stats: { hp: 14, maxHp: 14, attack: 2, defense: 0 },
  sightRange: 10,
  xpValue: 7,
  rangedRange: 6,
  moveSpeed: 10,
};

export const SKELETON_REAPER_CONFIG: EnemyConfig = {
  kind: "skeleton_reaper",
  stats: { hp: 16, maxHp: 16, attack: 5, defense: 1 },
  sightRange: 8,
  xpValue: 9,
  moveSpeed: 8,
};

export const NECROMANCER_CONFIG: EnemyConfig = {
  kind: "necromancer",
  stats: { hp: 18, maxHp: 18, attack: 3, defense: 1 },
  sightRange: 10,
  xpValue: 12,
  moveSpeed: 7,
};

export const GOBLIN_KING_CONFIG: EnemyConfig = {
  kind: "goblin_king",
  stats: { hp: 80, maxHp: 80, attack: 4, defense: 1 },
  sightRange: 10,
  xpValue: 25,
  moveSpeed: 12,
};

export const ORC_KING_CONFIG: EnemyConfig = {
  kind: "orc_king",
  stats: { hp: 120, maxHp: 120, attack: 6, defense: 2 },
  sightRange: 8,
  xpValue: 30,
  moveSpeed: 7,
};

export const TROLL_KING_CONFIG: EnemyConfig = {
  kind: "troll_king",
  stats: { hp: 150, maxHp: 150, attack: 7, defense: 2 },
  sightRange: 6,
  xpValue: 35,
  regenPerTurn: 3,
  moveSpeed: 4,
};

export const GHOST_KING_CONFIG: EnemyConfig = {
  kind: "ghost_king",
  stats: { hp: 100, maxHp: 100, attack: 5, defense: 1 },
  sightRange: 12,
  xpValue: 30,
  ignoresWalls: true,
  moveSpeed: 8,
};

// ── China mythology enemies ──────────────────────────────────────────────────

export const LONG_CONFIG: EnemyConfig = {
  kind: "long",
  stats: { hp: 22, maxHp: 22, attack: 4, defense: 1 },
  sightRange: 8,
  xpValue: 9,
  moveSpeed: 9,
};

export const FENGHUANG_CONFIG: EnemyConfig = {
  kind: "fenghuang",
  stats: { hp: 20, maxHp: 20, attack: 4, defense: 0 },
  sightRange: 9,
  xpValue: 11,
  moveSpeed: 11,
};

export const QILIN_CONFIG: EnemyConfig = {
  kind: "qilin",
  stats: { hp: 25, maxHp: 25, attack: 5, defense: 2 },
  sightRange: 8,
  xpValue: 12,
  moveSpeed: 8,
};

export const PIXIU_CONFIG: EnemyConfig = {
  kind: "pixiu",
  stats: { hp: 18, maxHp: 18, attack: 4, defense: 1 },
  sightRange: 9,
  xpValue: 10,
  moveSpeed: 10,
  stealsConsumable: true,
};

export const NINE_TAIL_FOX_CONFIG: EnemyConfig = {
  kind: "nine_tail_fox",
  stats: { hp: 15, maxHp: 15, attack: 3, defense: 0 },
  sightRange: 10,
  xpValue: 13,
  moveSpeed: 12,
  isCloneSource: true,
};

export const NIAN_CONFIG: EnemyConfig = {
  kind: "nian",
  stats: { hp: 28, maxHp: 28, attack: 6, defense: 2 },
  sightRange: 7,
  xpValue: 11,
  moveSpeed: 7,
  fleesLight: true,
};

export const NINE_HEAD_BIRD_CONFIG: EnemyConfig = {
  kind: "nine_head_bird",
  stats: { hp: 24, maxHp: 24, attack: 3, defense: 0 },
  sightRange: 10,
  xpValue: 14,
  moveSpeed: 8,
};

// ── China bosses ─────────────────────────────────────────────────────────────

export const SUN_WUKONG_CONFIG: EnemyConfig = {
  kind: "sun_wukong",
  stats: { hp: 400, maxHp: 400, attack: 10, defense: 3 },
  sightRange: 12,
  xpValue: 50,
  moveSpeed: 11,
};

export const JIANGSHI_CONFIG: EnemyConfig = {
  kind: "jiangshi",
  stats: { hp: 300, maxHp: 300, attack: 8, defense: 2 },
  sightRange: 10,
  xpValue: 40,
  moveSpeed: 10,
};

export const KUN_CONFIG: EnemyConfig = {
  kind: "kun",
  stats: { hp: 450, maxHp: 450, attack: 9, defense: 4 },
  sightRange: 12,
  xpValue: 45,
  moveSpeed: 4,
};

export const ENEMY_CONFIGS: Record<EnemyKind, EnemyConfig> = {
  goblin:          GOBLIN_CONFIG,
  orc:             ORC_CONFIG,
  troll:           TROLL_CONFIG,
  skeleton:        SKELETON_CONFIG,
  lich:            LICH_CONFIG,
  dragon:          DRAGON_CONFIG,
  archer:          ARCHER_CONFIG,
  ghost:           GHOST_CONFIG,
  skeleton_triple: SKELETON_TRIPLE_CONFIG,
  skeleton_reaper: SKELETON_REAPER_CONFIG,
  necromancer:     NECROMANCER_CONFIG,
  goblin_king:     GOBLIN_KING_CONFIG,
  orc_king:        ORC_KING_CONFIG,
  troll_king:      TROLL_KING_CONFIG,
  ghost_king:      GHOST_KING_CONFIG,
  long:            LONG_CONFIG,
  fenghuang:       FENGHUANG_CONFIG,
  qilin:           QILIN_CONFIG,
  pixiu:           PIXIU_CONFIG,
  nine_tail_fox:   NINE_TAIL_FOX_CONFIG,
  nian:            NIAN_CONFIG,
  nine_head_bird:  NINE_HEAD_BIRD_CONFIG,
  sun_wukong:      SUN_WUKONG_CONFIG,
  jiangshi:        JIANGSHI_CONFIG,
  kun:             KUN_CONFIG,
};

export class Enemy extends Actor {
  readonly kind: EnemyKind;
  readonly sightRange: number;
  readonly xpValue: number;
  readonly regenPerTurn: number;
  readonly rangedRange: number;
  readonly moveSpeed: number;
  readonly ignoresWalls: boolean;
  readonly stealsConsumable: boolean;
  readonly isCloneSource: boolean;
  readonly fleesLight: boolean;
  phase = 1;
  specialCooldown = 0;
  invulnerableFor = 0;
  poisonTurns = 0;
  poisonDmg   = 2;
  isClone = false;
  cloneSpawned = false; // nine_tail_fox: clones already summoned
  stunTurns   = 0;      // skip N turns (Guerreiro Golpe de Escudo)
  tauntedTimer = 0;     // seconds forced toward player (Bardo Provocação)
  elite = false;
  eliteModifier: EliteModifier | null = null;
  eliteRegenTimer = 0;
  recoveryCooldown = 0;
  goldMultiplier = 1;
  // ── fase 2B: boss-specific flags ────────────────────────────────────────
  wraithCharged      = false; // ghost_king: next haunt deals ×2
  usedUndying        = false; // jiangshi: revive-once consumed
  adrenRushUsed      = false; // orc_king: adrenaline rush spent
  callToArmsUsed     = false; // orc_king: call to arms spent
  phylacterySpawned  = false; // lich: phylactery tile created
  frenzyTurns        = 0;    // goblin_king: remaining frenzy turns
  rampageTurns       = 0;    // orc_king: 1 = second hit pending

  constructor(x: number, y: number, config: EnemyConfig) {
    super({ x, y }, { ...config.stats });
    this.kind = config.kind;
    this.sightRange = config.sightRange;
    this.xpValue = config.xpValue;
    this.regenPerTurn = config.regenPerTurn ?? 0;
    this.rangedRange   = config.rangedRange   ?? 0;
    this.moveSpeed     = config.moveSpeed     ?? 10;
    this.ignoresWalls  = config.ignoresWalls  ?? false;
    this.stealsConsumable = config.stealsConsumable ?? false;
    this.isCloneSource    = config.isCloneSource    ?? false;
    this.fleesLight       = config.fleesLight       ?? false;
  }

  update(dt: number): null {
    const t = 1 - Math.exp(-this.moveSpeed * dt);
    this.renderPos.x = lerp(this.renderPos.x, this.gridPos.x, t);
    this.renderPos.y = lerp(this.renderPos.y, this.gridPos.y, t);
    if (this.inTransit) {
      const dx = Math.abs(this.renderPos.x - this.gridPos.x);
      const dy = Math.abs(this.renderPos.y - this.gridPos.y);
      if (dx + dy < TRANSIT_THRESHOLD) this.inTransit = false;
    }
    return null;
  }
}
