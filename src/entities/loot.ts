import type { Rng } from "../utils/rng";
import { ENEMY_CONFIGS, type EnemyKind } from "./Enemy";
import { RELIC_KINDS, type ItemKind, type RelicKind } from "./Item";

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

export const rollRelicLoot = (rng: Rng): RelicKind | null => {
  if (rng.next() > 0.15) return null;
  return rng.pick(RELIC_KINDS);
};

const SHADOW_ITEM_POOL: readonly ItemKind[] = [
  "sword", "chain_mail", "iron_helmet", "swift_boots",
];

export const rollShadowItemLoot = (rng: Rng): ItemKind =>
  SHADOW_ITEM_POOL[rng.int(0, SHADOW_ITEM_POOL.length)]!;

export const rollLoot = (kind: EnemyKind, rng: Rng): ItemKind | null => {
  const cfg = ENEMY_CONFIGS[kind];
  if (rng.next() > cfg.lootChance) return null;
  return cfg.lootPool[rng.int(0, cfg.lootPool.length)]!;
};
