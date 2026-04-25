import type { ItemKind } from "./Item";
import type { Rng } from "../utils/rng";

export interface ShopItem {
  kind: ItemKind;
  price: number;
}

export const SHOP_PRICES: Record<ItemKind, number> = {
  potion_hp:     4,
  potion_fury:   6,
  potion_tank:   6,
  dagger:        8,
  bow:          12,
  sword:        15,
  leather_armor: 10,
  chain_mail:   18,
};

export const generateShopItems = (rng: Rng): ShopItem[] => {
  const pool: ItemKind[] = ["potion_hp", "potion_fury", "potion_tank", "dagger", "bow", "sword", "leather_armor", "chain_mail"];
  const picked: ShopItem[] = [];
  const used = new Set<ItemKind>();
  for (let i = 0; i < 3 && pool.length > 0; ) {
    const idx = rng.int(0, pool.length);
    const kind = pool.splice(idx, 1)[0]!;
    if (used.has(kind) && kind !== "potion_hp") continue;
    used.add(kind);
    picked.push({ kind, price: SHOP_PRICES[kind] });
    i++;
  }
  return picked;
};
