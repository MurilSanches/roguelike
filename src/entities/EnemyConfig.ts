import { COLOR } from "../config/colors";
import type { Stats } from "./Stats";
import type { ItemKind } from "./Item";

export type EliteModifier = "veloz" | "blindado" | "explosivo" | "regenerador" | "espinhoso";

export type EnemyKind =
  | "goblin" | "orc" | "troll" | "skeleton" | "lich" | "dragon"
  | "archer" | "ghost" | "skeleton_triple" | "skeleton_reaper" | "necromancer"
  | "goblin_king" | "orc_king" | "troll_king" | "ghost_king"
  | "long" | "fenghuang" | "qilin" | "pixiu" | "nine_tail_fox" | "nian" | "nine_head_bird"
  | "sun_wukong" | "jiangshi" | "kun"
  // nordic biome
  | "viking" | "valkyrie" | "ice_jotun" | "undead_berserker" | "fenrir_wolf"
  | "midgard_serpente" | "thor" | "loki";

export interface EnemyConfig {
  kind: EnemyKind;
  stats: Stats;
  sightRange: number;
  xpValue: number;
  cooldownSec: number;
  recoverySec: number;
  displayScale: number;
  particleColor: number;
  label: string;
  lootChance: number;
  lootPool: readonly ItemKind[];
  regenPerTurn?: number;
  rangedRange?: number;
  moveSpeed?: number;
  ignoresWalls?: boolean;
  stealsConsumable?: boolean;
  isCloneSource?: boolean;
  fleesLight?: boolean;
  immuneToProjectiles?: boolean;
  packBonus?: boolean;
  frenzyOnLowHp?: boolean;
}

// ── Cave biome ───────────────────────────────────────────────────────────────

export const GOBLIN_CONFIG: EnemyConfig = {
  kind: "goblin",
  stats: { hp: 10, maxHp: 10, attack: 2, defense: 0 },
  sightRange: 8, xpValue: 3, cooldownSec: 0.55, recoverySec: 0.35,
  displayScale: 1.30, particleColor: COLOR.GOBLIN_BORDER, label: "goblin", moveSpeed: 14,
  lootChance: 0.20, lootPool: ["potion_hp", "potion_agility"],
};

export const ORC_CONFIG: EnemyConfig = {
  kind: "orc",
  stats: { hp: 20, maxHp: 20, attack: 4, defense: 2 },
  sightRange: 6, xpValue: 6, cooldownSec: 0.80, recoverySec: 0.55,
  displayScale: 1.50, particleColor: COLOR.ORC_BORDER, label: "orc", moveSpeed: 8,
  lootChance: 0.30, lootPool: ["potion_hp", "potion_fury", "sword", "iron_helmet"],
};

export const TROLL_CONFIG: EnemyConfig = {
  kind: "troll",
  stats: { hp: 30, maxHp: 30, attack: 5, defense: 1 },
  sightRange: 5, xpValue: 10, cooldownSec: 1.00, recoverySec: 0.80,
  displayScale: 1.69, particleColor: COLOR.TROLL_BORDER, label: "troll",
  regenPerTurn: 1, moveSpeed: 4,
  lootChance: 0.35, lootPool: ["potion_hp", "potion_tank", "potion_shield", "leather_armor", "chain_mail", "swift_boots"],
};

export const SKELETON_CONFIG: EnemyConfig = {
  kind: "skeleton",
  stats: { hp: 12, maxHp: 12, attack: 3, defense: 0 },
  sightRange: 10, xpValue: 5, cooldownSec: 0.65, recoverySec: 0.45,
  displayScale: 1.30, particleColor: COLOR.SKELETON_BORDER, label: "esqueleto",
  rangedRange: 5, moveSpeed: 11,
  lootChance: 0.30, lootPool: ["potion_hp", "potion_agility", "dagger", "arrow_fire", "arrow_poison"],
};

export const LICH_CONFIG: EnemyConfig = {
  kind: "lich",
  stats: { hp: 30, maxHp: 30, attack: 5, defense: 2 },
  sightRange: 12, xpValue: 20, cooldownSec: 0.90, recoverySec: 0.30,
  displayScale: 1.63, particleColor: COLOR.LICH_BORDER, label: "lich",
  rangedRange: 6, moveSpeed: 7,
  lootChance: 1.00, lootPool: ["sword", "chain_mail", "iron_helmet", "arrow_poison"],
};

export const DRAGON_CONFIG: EnemyConfig = {
  kind: "dragon",
  stats: { hp: 50, maxHp: 50, attack: 8, defense: 3 },
  sightRange: 10, xpValue: 35, cooldownSec: 1.10, recoverySec: 0.40,
  displayScale: 1.95, particleColor: COLOR.DRAGON_BORDER, label: "dragão", moveSpeed: 5,
  lootChance: 1.00, lootPool: ["chain_mail", "sword", "swift_boots", "arrow_fire"],
};

export const ARCHER_CONFIG: EnemyConfig = {
  kind: "archer",
  stats: { hp: 8, maxHp: 8, attack: 3, defense: 0 },
  sightRange: 10, xpValue: 4, cooldownSec: 0.60, recoverySec: 0.40,
  displayScale: 1.17, particleColor: COLOR.ARCHER_BORDER, label: "arqueiro",
  rangedRange: 5, moveSpeed: 12,
  lootChance: 0.25, lootPool: ["potion_hp", "potion_agility", "arrow_fire", "arrow_poison"],
};

// ── Catacombs biome ──────────────────────────────────────────────────────────

export const GHOST_CONFIG: EnemyConfig = {
  kind: "ghost",
  stats: { hp: 10, maxHp: 10, attack: 3, defense: 0 },
  sightRange: 9, xpValue: 6, cooldownSec: 0.50, recoverySec: 0.30,
  displayScale: 1.37, particleColor: COLOR.GHOST_BORDER, label: "fantasma",
  ignoresWalls: true, moveSpeed: 9,
  lootChance: 0.20, lootPool: ["potion_hp", "potion_shield"],
};

export const SKELETON_TRIPLE_CONFIG: EnemyConfig = {
  kind: "skeleton_triple",
  stats: { hp: 14, maxHp: 14, attack: 2, defense: 0 },
  sightRange: 10, xpValue: 7, cooldownSec: 0.75, recoverySec: 0.55,
  displayScale: 1.30, particleColor: COLOR.SKELETON_TRIPLE_BORDER, label: "esqueleto triplo",
  rangedRange: 6, moveSpeed: 10,
  lootChance: 0.30, lootPool: ["potion_hp", "arrow_fire", "arrow_poison", "dagger"],
};

export const SKELETON_REAPER_CONFIG: EnemyConfig = {
  kind: "skeleton_reaper",
  stats: { hp: 16, maxHp: 16, attack: 5, defense: 1 },
  sightRange: 8, xpValue: 9, cooldownSec: 0.70, recoverySec: 0.65,
  displayScale: 1.56, particleColor: COLOR.SKELETON_REAPER_BORDER, label: "ceifador", moveSpeed: 8,
  lootChance: 0.35, lootPool: ["potion_hp", "potion_fury", "sword", "dagger"],
};

export const NECROMANCER_CONFIG: EnemyConfig = {
  kind: "necromancer",
  stats: { hp: 18, maxHp: 18, attack: 3, defense: 1 },
  sightRange: 10, xpValue: 12, cooldownSec: 0.85, recoverySec: 0.50,
  displayScale: 1.43, particleColor: COLOR.NECROMANCER_BORDER, label: "necromante", moveSpeed: 7,
  lootChance: 0.40, lootPool: ["potion_hp", "potion_tank", "iron_helmet", "chain_mail"],
};

// ── Cave bosses ───────────────────────────────────────────────────────────────

export const GOBLIN_KING_CONFIG: EnemyConfig = {
  kind: "goblin_king",
  stats: { hp: 80, maxHp: 80, attack: 4, defense: 1 },
  sightRange: 10, xpValue: 25, cooldownSec: 0.50, recoverySec: 0.25,
  displayScale: 1.56, particleColor: COLOR.GOBLIN_KING_BORDER, label: "Rei Goblin", moveSpeed: 12,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_fury", "potion_agility", "dagger"],
};

export const ORC_KING_CONFIG: EnemyConfig = {
  kind: "orc_king",
  stats: { hp: 120, maxHp: 120, attack: 6, defense: 2 },
  sightRange: 8, xpValue: 30, cooldownSec: 0.75, recoverySec: 0.35,
  displayScale: 1.82, particleColor: COLOR.ORC_KING_BORDER, label: "Rei Orc", moveSpeed: 7,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_tank", "chain_mail", "sword"],
};

export const TROLL_KING_CONFIG: EnemyConfig = {
  kind: "troll_king",
  stats: { hp: 150, maxHp: 150, attack: 7, defense: 2 },
  sightRange: 6, xpValue: 35, cooldownSec: 0.90, recoverySec: 0.50,
  displayScale: 2.08, particleColor: COLOR.TROLL_KING_BORDER, label: "Rei Troll",
  regenPerTurn: 3, moveSpeed: 4,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_shield", "chain_mail", "iron_helmet"],
};

export const GHOST_KING_CONFIG: EnemyConfig = {
  kind: "ghost_king",
  stats: { hp: 100, maxHp: 100, attack: 5, defense: 1 },
  sightRange: 12, xpValue: 30, cooldownSec: 0.55, recoverySec: 0.25,
  displayScale: 1.69, particleColor: COLOR.GHOST_KING_BORDER, label: "Rei Fantasma",
  ignoresWalls: true, moveSpeed: 8,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_agility", "swift_boots", "artifact_def"],
};

// ── China mythology enemies ──────────────────────────────────────────────────

export const LONG_CONFIG: EnemyConfig = {
  kind: "long",
  stats: { hp: 22, maxHp: 22, attack: 4, defense: 1 },
  sightRange: 8, xpValue: 9, cooldownSec: 0.70, recoverySec: 0.45,
  displayScale: 1.43, particleColor: 0xcc6600, label: "Lóng", moveSpeed: 9,
  lootChance: 0.30, lootPool: ["potion_hp", "potion_fury", "sword", "chain_mail"],
};

export const FENGHUANG_CONFIG: EnemyConfig = {
  kind: "fenghuang",
  stats: { hp: 20, maxHp: 20, attack: 4, defense: 0 },
  sightRange: 9, xpValue: 11, cooldownSec: 0.55, recoverySec: 0.35,
  displayScale: 1.37, particleColor: 0xff9900, label: "Fenghuang", moveSpeed: 11,
  lootChance: 0.35, lootPool: ["potion_hp", "potion_shield", "arrow_fire", "iron_helmet"],
};

export const QILIN_CONFIG: EnemyConfig = {
  kind: "qilin",
  stats: { hp: 25, maxHp: 25, attack: 5, defense: 2 },
  sightRange: 8, xpValue: 12, cooldownSec: 0.75, recoverySec: 0.55,
  displayScale: 1.56, particleColor: 0xaaccff, label: "Qilin", moveSpeed: 8,
  lootChance: 0.35, lootPool: ["potion_hp", "potion_agility", "chain_mail", "swift_boots"],
};

export const PIXIU_CONFIG: EnemyConfig = {
  kind: "pixiu",
  stats: { hp: 18, maxHp: 18, attack: 4, defense: 1 },
  sightRange: 9, xpValue: 10, cooldownSec: 0.65, recoverySec: 0.50,
  displayScale: 1.30, particleColor: 0xddbb00, label: "Pixiu",
  moveSpeed: 10, stealsConsumable: true,
  lootChance: 0.25, lootPool: ["potion_hp", "potion_fury", "dagger"],
};

export const NINE_TAIL_FOX_CONFIG: EnemyConfig = {
  kind: "nine_tail_fox",
  stats: { hp: 15, maxHp: 15, attack: 3, defense: 0 },
  sightRange: 10, xpValue: 13, cooldownSec: 0.50, recoverySec: 0.30,
  displayScale: 1.24, particleColor: 0xffaa44, label: "Raposa das Nove Caudas",
  moveSpeed: 12, isCloneSource: true,
  lootChance: 0.25, lootPool: ["potion_hp", "potion_agility", "arrow_poison"],
};

export const NIAN_CONFIG: EnemyConfig = {
  kind: "nian",
  stats: { hp: 28, maxHp: 28, attack: 6, defense: 2 },
  sightRange: 7, xpValue: 11, cooldownSec: 0.80, recoverySec: 0.60,
  displayScale: 1.76, particleColor: 0x4466cc, label: "Nian",
  moveSpeed: 7, fleesLight: true,
  lootChance: 0.40, lootPool: ["potion_hp", "potion_tank", "chain_mail", "iron_helmet"],
};

export const NINE_HEAD_BIRD_CONFIG: EnemyConfig = {
  kind: "nine_head_bird",
  stats: { hp: 24, maxHp: 24, attack: 3, defense: 0 },
  sightRange: 10, xpValue: 14, cooldownSec: 0.70, recoverySec: 0.45,
  displayScale: 1.50, particleColor: 0xcc3344, label: "Ave de Nove Cabeças", moveSpeed: 8,
  lootChance: 0.35, lootPool: ["potion_hp", "arrow_fire", "arrow_poison", "sword"],
};

// ── China bosses ─────────────────────────────────────────────────────────────

export const SUN_WUKONG_CONFIG: EnemyConfig = {
  kind: "sun_wukong",
  stats: { hp: 400, maxHp: 400, attack: 10, defense: 3 },
  sightRange: 12, xpValue: 50, cooldownSec: 0.50, recoverySec: 0.25,
  displayScale: 1.95, particleColor: 0xffcc00, label: "Sun Wukong", moveSpeed: 11,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_fury", "sword", "swift_boots"],
};

export const JIANGSHI_CONFIG: EnemyConfig = {
  kind: "jiangshi",
  stats: { hp: 300, maxHp: 300, attack: 8, defense: 2 },
  sightRange: 10, xpValue: 40, cooldownSec: 0.55, recoverySec: 0.30,
  displayScale: 1.82, particleColor: 0x8866bb, label: "Jiangshi", moveSpeed: 10,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_shield", "chain_mail", "iron_helmet"],
};

export const KUN_CONFIG: EnemyConfig = {
  kind: "kun",
  stats: { hp: 450, maxHp: 450, attack: 9, defense: 4 },
  sightRange: 12, xpValue: 45, cooldownSec: 0.85, recoverySec: 0.50,
  displayScale: 2.08, particleColor: 0x2277bb, label: "Kun", moveSpeed: 4,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_tank", "chain_mail", "swift_boots"],
};

// ── Nordic biome enemies ─────────────────────────────────────────────────────

export const VIKING_CONFIG: EnemyConfig = {
  kind: "viking",
  stats: { hp: 26, maxHp: 26, attack: 5, defense: 2 },
  sightRange: 7, xpValue: 11, cooldownSec: 0.70, recoverySec: 0.45,
  displayScale: 1.56, particleColor: 0xaabb88, label: "Viking",
  moveSpeed: 9, frenzyOnLowHp: true,
  lootChance: 0.35, lootPool: ["potion_hp", "potion_fury", "sword", "iron_helmet"],
};

export const VALKYRIE_CONFIG: EnemyConfig = {
  kind: "valkyrie",
  stats: { hp: 20, maxHp: 20, attack: 4, defense: 1 },
  sightRange: 10, xpValue: 13, cooldownSec: 0.60, recoverySec: 0.35,
  displayScale: 1.43, particleColor: 0xccddff, label: "Valquíria",
  moveSpeed: 11, ignoresWalls: true, rangedRange: 2,
  lootChance: 0.30, lootPool: ["potion_hp", "potion_agility", "chain_mail", "arrow_fire"],
};

export const ICE_JOTUN_CONFIG: EnemyConfig = {
  kind: "ice_jotun",
  stats: { hp: 40, maxHp: 40, attack: 7, defense: 3 },
  sightRange: 6, xpValue: 16, cooldownSec: 1.10, recoverySec: 0.70,
  displayScale: 2.08, particleColor: 0x88ccff, label: "Jotun de Gelo", moveSpeed: 3,
  lootChance: 0.40, lootPool: ["potion_hp", "potion_tank", "chain_mail", "iron_helmet"],
};

export const UNDEAD_BERSERKER_CONFIG: EnemyConfig = {
  kind: "undead_berserker",
  stats: { hp: 32, maxHp: 32, attack: 6, defense: 1 },
  sightRange: 8, xpValue: 14, cooldownSec: 0.80, recoverySec: 0.50,
  displayScale: 1.76, particleColor: 0x668899, label: "Berserker Morto-Vivo",
  moveSpeed: 8, immuneToProjectiles: true,
  lootChance: 0.35, lootPool: ["potion_hp", "potion_fury", "sword", "dagger"],
};

export const FENRIR_WOLF_CONFIG: EnemyConfig = {
  kind: "fenrir_wolf",
  stats: { hp: 16, maxHp: 16, attack: 4, defense: 0 },
  sightRange: 9, xpValue: 10, cooldownSec: 0.50, recoverySec: 0.30,
  displayScale: 1.30, particleColor: 0x778866, label: "Lobo de Fenrir",
  moveSpeed: 16, packBonus: true,
  lootChance: 0.25, lootPool: ["potion_hp", "potion_agility", "swift_boots"],
};

// ── Nordic bosses ─────────────────────────────────────────────────────────────

export const MIDGARD_SERPENTE_CONFIG: EnemyConfig = {
  kind: "midgard_serpente",
  stats: { hp: 280, maxHp: 280, attack: 8, defense: 2 },
  sightRange: 12, xpValue: 40, cooldownSec: 0.55, recoverySec: 0.30,
  displayScale: 1.95, particleColor: 0x44bb66, label: "Serpente de Midgard", moveSpeed: 6,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_tank", "chain_mail", "swift_boots"],
};

export const THOR_CONFIG: EnemyConfig = {
  kind: "thor",
  stats: { hp: 500, maxHp: 500, attack: 11, defense: 3 },
  sightRange: 10, xpValue: 55, cooldownSec: 0.50, recoverySec: 0.25,
  displayScale: 2.21, particleColor: 0xffee44, label: "Thor", moveSpeed: 7,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_fury", "sword", "iron_helmet"],
};

export const LOKI_CONFIG: EnemyConfig = {
  kind: "loki",
  stats: { hp: 400, maxHp: 400, attack: 9, defense: 2 },
  sightRange: 11, xpValue: 50, cooldownSec: 0.55, recoverySec: 0.30,
  displayScale: 2.08, particleColor: 0xaa44dd, label: "Loki",
  moveSpeed: 10,
  lootChance: 1.00, lootPool: ["potion_hp", "potion_agility", "dagger", "swift_boots"],
};

// ── Registry ──────────────────────────────────────────────────────────────────

export const ENEMY_CONFIGS: Record<EnemyKind, EnemyConfig> = {
  goblin:           GOBLIN_CONFIG,
  orc:              ORC_CONFIG,
  troll:            TROLL_CONFIG,
  skeleton:         SKELETON_CONFIG,
  lich:             LICH_CONFIG,
  dragon:           DRAGON_CONFIG,
  archer:           ARCHER_CONFIG,
  ghost:            GHOST_CONFIG,
  skeleton_triple:  SKELETON_TRIPLE_CONFIG,
  skeleton_reaper:  SKELETON_REAPER_CONFIG,
  necromancer:      NECROMANCER_CONFIG,
  goblin_king:      GOBLIN_KING_CONFIG,
  orc_king:         ORC_KING_CONFIG,
  troll_king:       TROLL_KING_CONFIG,
  ghost_king:       GHOST_KING_CONFIG,
  long:             LONG_CONFIG,
  fenghuang:        FENGHUANG_CONFIG,
  qilin:            QILIN_CONFIG,
  pixiu:            PIXIU_CONFIG,
  nine_tail_fox:    NINE_TAIL_FOX_CONFIG,
  nian:             NIAN_CONFIG,
  nine_head_bird:   NINE_HEAD_BIRD_CONFIG,
  sun_wukong:       SUN_WUKONG_CONFIG,
  jiangshi:         JIANGSHI_CONFIG,
  kun:              KUN_CONFIG,
  viking:           VIKING_CONFIG,
  valkyrie:         VALKYRIE_CONFIG,
  ice_jotun:        ICE_JOTUN_CONFIG,
  undead_berserker: UNDEAD_BERSERKER_CONFIG,
  fenrir_wolf:      FENRIR_WOLF_CONFIG,
  midgard_serpente: MIDGARD_SERPENTE_CONFIG,
  thor:             THOR_CONFIG,
  loki:             LOKI_CONFIG,
};
