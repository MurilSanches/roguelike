import type { Rng } from "../utils/rng";
import type { EnemyKind } from "./Enemy";
import { RELIC_KINDS, type ItemKind, type RelicKind } from "./Item";

// Weights per tier: Bronze most common, Obsidiana rarest
const TIER_WEIGHTS = [50, 25, 15, 7, 3] as const;

export const rollTier = (depth: number, rng: Rng): number => {
  const maxTier = Math.min(4, Math.floor((depth - 1) / 4));
  const weights = TIER_WEIGHTS.slice(0, maxTier + 1);
  const total = weights.reduce((s, w) => s + w, 0);
  let r = rng.next() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i]!;
    if (r <= 0) return i;
  }
  return maxTier;
};

interface LootTable {
  chance: number;
  pool: readonly ItemKind[];
}

const LOOT_TABLES: Record<EnemyKind, LootTable> = {
  goblin:          { chance: 0.20, pool: ["potion_hp", "potion_agility"] },
  orc:             { chance: 0.30, pool: ["potion_hp", "potion_fury", "sword", "iron_helmet"] },
  skeleton:        { chance: 0.30, pool: ["potion_hp", "potion_agility", "dagger", "arrow_fire", "arrow_poison"] },
  troll:           { chance: 0.35, pool: ["potion_hp", "potion_tank", "potion_shield", "leather_armor", "chain_mail", "swift_boots"] },
  lich:            { chance: 1.00, pool: ["sword", "chain_mail", "iron_helmet", "arrow_poison"] },
  dragon:          { chance: 1.00, pool: ["chain_mail", "sword", "swift_boots", "arrow_fire"] },
  archer:          { chance: 0.25, pool: ["potion_hp", "potion_agility", "arrow_fire", "arrow_poison"] },
  ghost:           { chance: 0.20, pool: ["potion_hp", "potion_shield"] },
  skeleton_triple: { chance: 0.30, pool: ["potion_hp", "arrow_fire", "arrow_poison", "dagger"] },
  skeleton_reaper: { chance: 0.35, pool: ["potion_hp", "potion_fury", "sword", "dagger"] },
  necromancer:     { chance: 0.40, pool: ["potion_hp", "potion_tank", "iron_helmet", "chain_mail"] },
  goblin_king:     { chance: 1.00, pool: ["potion_hp", "potion_fury", "potion_agility", "dagger"] },
  orc_king:        { chance: 1.00, pool: ["potion_hp", "potion_tank", "chain_mail", "sword"] },
  troll_king:      { chance: 1.00, pool: ["potion_hp", "potion_shield", "chain_mail", "iron_helmet"] },
  ghost_king:      { chance: 1.00, pool: ["potion_hp", "potion_agility", "swift_boots", "artifact_def"] },
  long:            { chance: 0.30, pool: ["potion_hp", "potion_fury", "sword", "chain_mail"] },
  fenghuang:       { chance: 0.35, pool: ["potion_hp", "potion_shield", "arrow_fire", "iron_helmet"] },
  qilin:           { chance: 0.35, pool: ["potion_hp", "potion_agility", "chain_mail", "swift_boots"] },
  pixiu:           { chance: 0.25, pool: ["potion_hp", "potion_fury", "dagger"] },
  nine_tail_fox:   { chance: 0.25, pool: ["potion_hp", "potion_agility", "arrow_poison"] },
  nian:            { chance: 0.40, pool: ["potion_hp", "potion_tank", "chain_mail", "iron_helmet"] },
  nine_head_bird:  { chance: 0.35, pool: ["potion_hp", "arrow_fire", "arrow_poison", "sword"] },
  sun_wukong:      { chance: 1.00, pool: ["potion_hp", "potion_fury", "sword", "swift_boots"] },
  jiangshi:        { chance: 1.00, pool: ["potion_hp", "potion_shield", "chain_mail", "iron_helmet"] },
  kun:             { chance: 1.00, pool: ["potion_hp", "potion_tank", "chain_mail", "swift_boots"] },
};

export const rollRelicLoot = (rng: Rng): RelicKind | null => {
  if (rng.next() > 0.15) return null;
  return rng.pick(RELIC_KINDS);
};

export const rollLoot = (kind: EnemyKind, rng: Rng): ItemKind | null => {
  const table = LOOT_TABLES[kind];
  if (rng.next() > table.chance) return null;
  return table.pool[rng.int(0, table.pool.length)]!;
};
