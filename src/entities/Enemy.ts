export type { EliteModifier, EnemyKind, EnemyConfig } from "./EnemyConfig";
export {
  GOBLIN_CONFIG, ORC_CONFIG, TROLL_CONFIG, SKELETON_CONFIG, LICH_CONFIG, DRAGON_CONFIG,
  ARCHER_CONFIG, GHOST_CONFIG, SKELETON_TRIPLE_CONFIG, SKELETON_REAPER_CONFIG, NECROMANCER_CONFIG,
  GOBLIN_KING_CONFIG, ORC_KING_CONFIG, TROLL_KING_CONFIG, GHOST_KING_CONFIG,
  LONG_CONFIG, FENGHUANG_CONFIG, QILIN_CONFIG, PIXIU_CONFIG, NINE_TAIL_FOX_CONFIG,
  NIAN_CONFIG, NINE_HEAD_BIRD_CONFIG, SUN_WUKONG_CONFIG, JIANGSHI_CONFIG, KUN_CONFIG,
  VIKING_CONFIG, VALKYRIE_CONFIG, ICE_JOTUN_CONFIG, UNDEAD_BERSERKER_CONFIG, FENRIR_WOLF_CONFIG,
  MIDGARD_SERPENTE_CONFIG, THOR_CONFIG, LOKI_CONFIG,
  ENEMY_CONFIGS,
} from "./EnemyConfig";
import type { EliteModifier, EnemyConfig, EnemyKind } from "./EnemyConfig";
import { lerp } from "../utils/math";
import { Actor } from "./Actor";

const TRANSIT_THRESHOLD = 0.05;

export class Enemy extends Actor {
  readonly kind: EnemyKind;
  readonly sightRange: number;
  readonly xpValue: number;
  readonly cooldownSec: number;
  readonly recoverySec: number;
  readonly displayScale: number;
  readonly particleColor: number;
  readonly label: string;
  readonly regenPerTurn: number;
  readonly rangedRange: number;
  readonly moveSpeed: number;
  readonly ignoresWalls: boolean;
  readonly stealsConsumable: boolean;
  readonly isCloneSource: boolean;
  readonly fleesLight: boolean;
  readonly immuneToProjectiles: boolean;
  readonly packBonus: boolean;
  readonly frenzyOnLowHp: boolean;
  phase = 1;
  specialCooldown = 0;
  invulnerableFor = 0;
  poisonTurns = 0;
  poisonDmg   = 2;
  isClone = false;
  cloneSpawned = false;
  stunTurns   = 0;
  tauntedTimer = 0;
  elite = false;
  eliteModifier: EliteModifier | null = null;
  eliteRegenTimer = 0;
  recoveryCooldown = 0;
  goldMultiplier = 1;
  wraithCharged      = false;
  usedUndying        = false;
  adrenRushUsed      = false;
  callToArmsUsed     = false;
  phylacterySpawned  = false;
  frenzyTurns        = 0;
  rampageTurns       = 0;
  serpentPoisonActive = false;
  thorStormActive     = false;
  lokiSwapsUsed       = 0;
  lokiClonesSpawned   = false;
  isShadow = false;
  isBloodPortalBoss = false;
  staggerFor = 0;

  constructor(x: number, y: number, config: EnemyConfig) {
    super({ x, y }, { ...config.stats });
    this.kind = config.kind;
    this.sightRange = config.sightRange;
    this.xpValue = config.xpValue;
    this.cooldownSec = config.cooldownSec;
    this.recoverySec = config.recoverySec;
    this.displayScale = config.displayScale;
    this.particleColor = config.particleColor;
    this.label = config.label;
    this.regenPerTurn = config.regenPerTurn ?? 0;
    this.rangedRange   = config.rangedRange   ?? 0;
    this.moveSpeed     = config.moveSpeed     ?? 10;
    this.ignoresWalls  = config.ignoresWalls  ?? false;
    this.stealsConsumable = config.stealsConsumable ?? false;
    this.isCloneSource    = config.isCloneSource    ?? false;
    this.fleesLight       = config.fleesLight       ?? false;
    this.immuneToProjectiles = config.immuneToProjectiles ?? false;
    this.packBonus           = config.packBonus           ?? false;
    this.frenzyOnLowHp       = config.frenzyOnLowHp       ?? false;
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
