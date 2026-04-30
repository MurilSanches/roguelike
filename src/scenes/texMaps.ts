import type { EnemyKind } from "../entities/Enemy";
import type { ItemKind } from "../entities/Item";
import type { PropKind } from "../entities/Prop";
import { TEX } from "../config/texKeys";

export const ENEMY_TEX_MAP: Record<EnemyKind, string> = {
  goblin:          TEX.GOBLIN,
  orc:             TEX.ORC,
  troll:           TEX.TROLL,
  skeleton:        TEX.SKELETON,
  lich:            TEX.LICH,
  dragon:          TEX.DRAGON,
  archer:          TEX.ARCHER,
  ghost:           TEX.GHOST,
  skeleton_triple: TEX.SKELETON_TRIPLE,
  skeleton_reaper: TEX.SKELETON_REAPER,
  necromancer:     TEX.NECROMANCER,
};

export const ITEM_TEX_MAP: Record<ItemKind, string> = {
  potion_hp:      TEX.POTION,
  potion_fury:    TEX.POTION_FURY,
  potion_tank:    TEX.POTION_TANK,
  potion_shield:  TEX.POTION_SHIELD,
  potion_agility: TEX.POTION_AGILITY,
  arrow_fire:     TEX.ARROW_FIRE,
  arrow_poison:   TEX.ARROW_POISON,
  bow:            TEX.BOW,
  dagger:         TEX.DAGGER,
  sword:          TEX.SWORD,
  leather_armor:  TEX.LEATHER,
  chain_mail:     TEX.CHAIN,
  iron_helmet:    TEX.HELMET,
  swift_boots:    TEX.BOOTS,
  artifact_atk:   TEX.ARTIFACT_ATK,
  artifact_def:   TEX.ARTIFACT_DEF,
  artifact_hp:    TEX.ARTIFACT_HP,
};

export const PROP_TEX_MAP: Record<PropKind, string> = {
  box:           TEX.BOX,
  trap:          TEX.TRAP,
  torch:         TEX.TORCH,
  fountain:      TEX.FOUNTAIN,
  merchant:      TEX.MERCHANT,
  merchant_tent: TEX.MERCHANT_TENT,
  bone_wall:     TEX.BONE_WALL,
};
