import type { ArmorKind, ArtifactKind, BootsKind, HelmetKind, MeleeKind, RangedKind, RelicKind } from "./Item";
import { CLASS_DEFS, type ClassId } from "./PlayerClass";
import { weaponAtkBonus } from "./Item";
import type { Quest } from "./Quest";
import type { BlessingKind, CurseKind } from "../systems/FloorEvents";
import type { CompanionState } from "./Companion";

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
  relics: RelicKind[];
  equipped: Equipped;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  xpMult: number;
  goldMult: number;
  classId: ClassId | undefined;
  quests: Quest[];
  minstrelBoostKills: number;
  fairyUsed: boolean;
  essenceMelee: number;
  essenceRanged: number;
  essenceArmor: number;
  defeatedBossDepths: number[];
  defeatedBossKinds: string[];
  floorBlessing: BlessingKind | null;
  floorCurse: CurseKind | null;
  altarHpPenalty: number;
  endless: boolean;
  companion: CompanionState | null;
}

export const createProgress = (classId?: ClassId): PlayerProgress => {
  const cls = classId !== undefined ? CLASS_DEFS[classId] : undefined;
  const baseHp     = cls?.baseHp     ?? 20;
  const baseAtk    = cls?.baseAttack ?? 4;
  const baseDef    = cls?.baseDefense ?? 1;
  const meleeKind  = cls?.startingMelee ?? null;
  const rangedKind = cls?.startingRanged ?? null;
  const meleeBonus = weaponAtkBonus(meleeKind, 0);

  return {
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
    arrowsPoison: cls?.startingArrowsPoison ?? 0,
    artifactArrowCharge: 0,
    gold: 0,
    artifacts: [],
    relics: [],
    equipped: {
      melee: meleeKind,
      ranged: rangedKind,
      armor: null,
      helmet: null,
      boots: null,
      meleeTier: 0,
      rangedTier: 0,
      armorTier: 0,
      helmetTier: 0,
      bootsTier: 0,
    },
    hp: baseHp,
    maxHp: baseHp,
    attack: baseAtk + meleeBonus,
    defense: baseDef,
    xpMult: 1.0,
    goldMult: 1.0,
    classId: classId,
    quests: [],
    minstrelBoostKills: 0,
    fairyUsed: false,
    essenceMelee: 0,
    essenceRanged: 0,
    essenceArmor: 0,
    defeatedBossDepths: [],
    defeatedBossKinds: [],
    floorBlessing: null,
    floorCurse: null,
    altarHpPenalty: 0,
    endless: false,
    companion: null,
  };
};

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
