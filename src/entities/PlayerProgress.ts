import type { ArmorKind, ArtifactKind, BootsKind, HelmetKind, MeleeKind, RangedKind } from "./Item";

export type WeaponMode = "auto" | "melee" | "ranged";

export interface Equipped {
  melee:     MeleeKind | null;
  ranged:    RangedKind | null;
  armor:     ArmorKind | null;
  helmet:    HelmetKind | null;
  boots:     BootsKind | null;
  meleeTier: number;
  rangedTier: number;
  armorTier: number;
  helmetTier: number;
  bootsTier: number;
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
  potionsShield: number;
  potionsAgility: number;
  arrowsFire: number;
  arrowsPoison: number;
  artifactArrowCharge: number;
  gold: number;
  artifacts: ArtifactKind[];
  equipped: Equipped;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
}

export const createProgress = (): PlayerProgress => ({
  level: 1,
  xp: 0,
  xpToNext: xpToNext(1),
  kills: 0,
  depth: 1,
  turns: 0,
  potions: 1,
  potionsFury: 0,
  potionsTank: 0,
  potionsShield: 0,
  potionsAgility: 0,
  arrowsFire: 0,
  arrowsPoison: 0,
  artifactArrowCharge: 0,
  gold: 0,
  artifacts: [],
  equipped: {
    melee: null,
    ranged: null,
    armor: null,
    helmet: null,
    boots: null,
    meleeTier: 0,
    rangedTier: 0,
    armorTier: 0,
    helmetTier: 0,
    bootsTier: 0,
  },
  hp: 20,
  maxHp: 20,
  attack: 4,
  defense: 1,
});

const LEVEL_XP_BASE = 15;
const LEVEL_XP_SCALE = 1.4;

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
  return { leveled: true, hpGain: 7, atkGain: 1 };
};
