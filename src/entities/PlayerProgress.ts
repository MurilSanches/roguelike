import type { ArmorKind, MeleeKind } from "./Item";

export interface Equipped {
  melee:  MeleeKind | null;
  ranged: "bow" | null;
  armor:  ArmorKind | null;
}

export interface PlayerProgress {
  level: number;
  xp: number;
  xpToNext: number;
  kills: number;
  depth: number;
  turns: number;
  potions: number;
  potionsFury: number;
  potionsTank: number;
  arrowsFire: number;
  arrowsPoison: number;
  gold: number;
  equipped: Equipped;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
}

export const createProgress = (): PlayerProgress => ({
  level: 1,
  xp: 0,
  xpToNext: 10,
  kills: 0,
  depth: 1,
  turns: 0,
  potions: 1,
  potionsFury: 0,
  potionsTank: 0,
  arrowsFire: 0,
  arrowsPoison: 0,
  gold: 0,
  equipped: { melee: null, ranged: null, armor: null },
  hp: 20,
  maxHp: 20,
  attack: 4,
  defense: 1,
});

const LEVEL_XP_BASE = 10;
const LEVEL_XP_SCALE = 1.5;

export const xpToNext = (level: number): number =>
  Math.floor(LEVEL_XP_BASE * Math.pow(LEVEL_XP_SCALE, level - 1));

export interface LevelUpResult {
  leveled: boolean;
  hpGain: number;
  atkGain: number;
}

export const addXp = (
  prog: PlayerProgress,
  amount: number,
): LevelUpResult => {
  prog.xp += amount;
  if (prog.xp < prog.xpToNext) return { leveled: false, hpGain: 0, atkGain: 0 };
  prog.xp -= prog.xpToNext;
  prog.level += 1;
  prog.xpToNext = xpToNext(prog.level);
  return { leveled: true, hpGain: 5, atkGain: 1 };
};
