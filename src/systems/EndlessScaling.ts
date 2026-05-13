import type { ClassId } from "../entities/PlayerClass";
import type { Enemy } from "../entities/Enemy";

export const ENDLESS_START_DEPTH = 60;
export const ENDLESS_SCALE_INTERVAL = 5;
export const ENDLESS_HP_MULT = 1.3;
export const ENDLESS_ATK_BONUS = 2;
export const ENDLESS_COOLDOWN_REDUCTION = 0.1;
export const ENDLESS_MIN_COOLDOWN = 0.3;

export const CLASS_SCORE_MULT: Record<ClassId, number> = {
  guerreiro:  1.0,
  arqueiro:   1.2,
  bardo:      1.1,
  samurai:    1.3,
  bandoleiro: 1.4,
  mago:       1.5,
};

export const endlessScalingTier = (depth: number): number =>
  depth <= ENDLESS_START_DEPTH
    ? 0
    : Math.ceil((depth - ENDLESS_START_DEPTH) / ENDLESS_SCALE_INTERVAL);

export const applyEndlessScaling = (enemies: Enemy[], depth: number): void => {
  const tier = endlessScalingTier(depth);
  if (tier === 0) return;
  const hpMult = Math.pow(ENDLESS_HP_MULT, tier);
  const atkBonus = ENDLESS_ATK_BONUS * tier;
  for (const e of enemies) {
    e.stats.maxHp = Math.round(e.stats.maxHp * hpMult);
    e.stats.hp    = e.stats.maxHp;
    e.stats.attack = e.stats.attack + atkBonus;
  }
};

export const endlessBossCooldown = (baseCooldown: number, depth: number): number => {
  const tier = endlessScalingTier(depth);
  return Math.max(ENDLESS_MIN_COOLDOWN, baseCooldown - ENDLESS_COOLDOWN_REDUCTION * tier);
};

export const calcEndlessScore = (
  depth: number,
  kills: number,
  classId: ClassId | undefined,
): number => {
  const mult = classId !== undefined ? (CLASS_SCORE_MULT[classId] ?? 1.0) : 1.0;
  const floorBonus = depth * 10;
  return Math.floor(floorBonus + depth * kills * mult);
};
