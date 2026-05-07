import type { MeleeKind, RangedKind } from "./Item";

export type ClassId =
  | "guerreiro"
  | "arqueiro"
  | "mago"
  | "samurai"
  | "bardo"
  | "bandoleiro";

export interface ClassBonus {
  /** Guerreiro: +1 DEF when first equipping any armor */
  armorDefBonus: number;
  /** Arqueiro: added to BOW_RANGE */
  bowRangeBonus: number;
  /** Mago: multiplier on ranged/projectile attack damage (1.0 = no bonus) */
  rangedDamageMult: number;
  /** Samurai: chance of player crit per attack (0–1) */
  critChance: number;
  /** Bardo: seconds added to all active buffs on each kill */
  buffExtendOnKill: number;
  /** Bandoleiro: subtracted from roll cooldown base */
  rollCdReduction: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  description: string;
  /** Base stats before any weapon bonus is baked in. */
  baseAttack: number;
  baseHp: number;
  baseDefense: number;
  startingMelee: MeleeKind | null;
  startingRanged: RangedKind | null;
  startingArrowsPoison: number;
  bonus: ClassBonus;
}

const NO_BONUS: ClassBonus = {
  armorDefBonus: 0,
  bowRangeBonus: 0,
  rangedDamageMult: 1.0,
  critChance: 0,
  buffExtendOnKill: 0,
  rollCdReduction: 0,
};

export const CLASS_DEFS: Record<ClassId, ClassDef> = {
  guerreiro: {
    id: "guerreiro",
    name: "Guerreiro",
    description: "Tanque resistente. +1 DEF ao equipar armadura.",
    baseAttack: 4,
    baseHp: 15,
    baseDefense: 2,
    startingMelee: "sword",
    startingRanged: null,
    startingArrowsPoison: 0,
    bonus: { ...NO_BONUS, armorDefBonus: 1 },
  },
  arqueiro: {
    id: "arqueiro",
    name: "Arqueiro",
    description: "Especialista à distância. Alcance de arco +1 tile.",
    baseAttack: 3,
    baseHp: 10,
    baseDefense: 0,
    startingMelee: null,
    startingRanged: "bow",
    startingArrowsPoison: 0,
    bonus: { ...NO_BONUS, bowRangeBonus: 1 },
  },
  mago: {
    id: "mago",
    name: "Mago",
    description: "Poderoso à distância. Dano de projéteis +50%.",
    baseAttack: 5,
    baseHp: 8,
    baseDefense: 0,
    startingMelee: null,
    startingRanged: null,
    startingArrowsPoison: 0,
    bonus: { ...NO_BONUS, rangedDamageMult: 1.5 },
  },
  samurai: {
    id: "samurai",
    name: "Samurai",
    description: "Guerreiro honrado. 20% de chance de golpe crítico.",
    baseAttack: 4,
    baseHp: 12,
    baseDefense: 1,
    startingMelee: "sword",
    startingRanged: null,
    startingArrowsPoison: 0,
    bonus: { ...NO_BONUS, critChance: 0.20 },
  },
  bardo: {
    id: "bardo",
    name: "Bardo",
    description: "Buffs mais duradouros. Cada kill concede +1 s nos buffs.",
    baseAttack: 2,
    baseHp: 10,
    baseDefense: 1,
    startingMelee: "dagger",
    startingRanged: null,
    startingArrowsPoison: 0,
    bonus: { ...NO_BONUS, buffExtendOnKill: 1 },
  },
  bandoleiro: {
    id: "bandoleiro",
    name: "Bandoleiro",
    description: "Ágil e veloz. Cooldown de rolamento -1 turno.",
    baseAttack: 3,
    baseHp: 11,
    baseDefense: 0,
    startingMelee: "dagger",
    startingRanged: null,
    startingArrowsPoison: 5,
    bonus: { ...NO_BONUS, rollCdReduction: 1 },
  },
};

export const CLASS_ORDER: ClassId[] = [
  "guerreiro", "arqueiro", "mago", "samurai", "bardo", "bandoleiro",
];
