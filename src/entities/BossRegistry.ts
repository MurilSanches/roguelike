import {
  GOBLIN_KING_CONFIG, GHOST_KING_CONFIG, SUN_WUKONG_CONFIG, MIDGARD_SERPENTE_CONFIG,
  ORC_KING_CONFIG, LICH_CONFIG, JIANGSHI_CONFIG, THOR_CONFIG,
  TROLL_KING_CONFIG, DRAGON_CONFIG, KUN_CONFIG, LOKI_CONFIG,
  type EnemyConfig,
} from "./EnemyConfig";

export type BossKind =
  | "goblin_king" | "ghost_king" | "sun_wukong" | "midgard_serpente"
  | "orc_king" | "lich" | "jiangshi" | "thor"
  | "troll_king" | "dragon" | "kun" | "loki";

export interface BossEntry {
  config: EnemyConfig;
  cycleDepth: number;
  displayName: string;
  hpBase: number;
  hpMult: number;
}

export const BOSS_REGISTRY: Record<BossKind, BossEntry> = {
  goblin_king:      { config: GOBLIN_KING_CONFIG,      cycleDepth:  5, displayName: "REI GOBLIN",         hpBase: 160, hpMult: 1.40 },
  ghost_king:       { config: GHOST_KING_CONFIG,       cycleDepth: 10, displayName: "REI FANTASMA",        hpBase: 200, hpMult: 1.50 },
  sun_wukong:       { config: SUN_WUKONG_CONFIG,       cycleDepth: 15, displayName: "SUN WUKONG",          hpBase: 400, hpMult: 1.55 },
  midgard_serpente: { config: MIDGARD_SERPENTE_CONFIG, cycleDepth: 20, displayName: "SERPENTE DE MIDGARD", hpBase: 280, hpMult: 1.45 },
  orc_king:         { config: ORC_KING_CONFIG,         cycleDepth: 25, displayName: "REI ORC",             hpBase: 240, hpMult: 1.45 },
  lich:             { config: LICH_CONFIG,             cycleDepth: 30, displayName: "LICH",                hpBase: 300, hpMult: 1.50 },
  jiangshi:         { config: JIANGSHI_CONFIG,         cycleDepth: 35, displayName: "JIANGSHI",            hpBase: 300, hpMult: 1.50 },
  thor:             { config: THOR_CONFIG,             cycleDepth: 40, displayName: "THOR",                hpBase: 500, hpMult: 1.50 },
  troll_king:       { config: TROLL_KING_CONFIG,       cycleDepth: 45, displayName: "REI TROLL",          hpBase: 300, hpMult: 1.50 },
  dragon:           { config: DRAGON_CONFIG,           cycleDepth: 50, displayName: "DRAGÃO",              hpBase: 500, hpMult: 1.60 },
  kun:              { config: KUN_CONFIG,              cycleDepth: 55, displayName: "KUN",                 hpBase: 450, hpMult: 1.60 },
  loki:             { config: LOKI_CONFIG,             cycleDepth: 60, displayName: "LOKI",                hpBase: 400, hpMult: 1.50 },
};

// Ordered by cycleDepth for cycle-index lookups
export const BOSS_CYCLE_ENTRIES: readonly BossEntry[] = (Object.values(BOSS_REGISTRY) as BossEntry[])
  .sort((a, b) => a.cycleDepth - b.cycleDepth);
