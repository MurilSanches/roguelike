import type { Rng } from "../utils/rng";
import type { EnemyKind } from "./Enemy";
import type { ItemKind } from "./Item";

interface LootTable {
  chance: number;
  pool: readonly ItemKind[];
}

const LOOT_TABLES: Record<EnemyKind, LootTable> = {
  goblin:   { chance: 0.20, pool: ["potion_hp"] },
  orc:      { chance: 0.30, pool: ["potion_hp", "sword"] },
  skeleton: { chance: 0.25, pool: ["potion_hp", "dagger"] },
  troll:    { chance: 0.35, pool: ["potion_hp", "leather_armor", "chain_mail"] },
  lich:     { chance: 1.00, pool: ["sword", "chain_mail", "potion_hp"] },
  dragon:   { chance: 1.00, pool: ["chain_mail", "sword", "potion_hp"] },
};

export const rollLoot = (kind: EnemyKind, rng: Rng): ItemKind | null => {
  const table = LOOT_TABLES[kind];
  if (rng.next() > table.chance) return null;
  return table.pool[rng.int(0, table.pool.length)]!;
};
