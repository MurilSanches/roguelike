import type { ArmorKind, BootsKind, HelmetKind, ItemKind, MeleeKind, RelicKind } from "./Item";
import { ARMOR_KINDS, BOOTS_KINDS, HELMET_KINDS, MELEE_KINDS, RELIC_KINDS, SHOP_PRICES } from "./Item";
import type { Rng } from "../utils/rng";
import { rollTier } from "./loot";

export type { } from "./Item"; // re-export nothing, SHOP_PRICES lives in Item now
export { SHOP_PRICES } from "./Item";

export interface ShopItem {
  kind: ItemKind;
  tier: number;
  price: number;
  quantity: number;
}

const SHOP_EQUIP = new Set<ItemKind>([
  ...(MELEE_KINDS as readonly MeleeKind[]),
  ...(ARMOR_KINDS as readonly ArmorKind[]),
  ...(HELMET_KINDS as readonly HelmetKind[]),
  ...(BOOTS_KINDS as readonly BootsKind[]),
  "bow",
]);
const SHOP_STACKABLE = new Set<ItemKind>(["potion_hp", "potion_fury", "potion_tank", "potion_shield", "potion_agility", "arrow_fire", "arrow_poison"]);

const RELIC_SHOP_PRICE = 80;

export const generateShopItems = (rng: Rng, depth = 1, relicShop = false): ShopItem[] => {
  const pool: ItemKind[] = [
    "potion_hp", "potion_hp", "potion_fury", "potion_tank", "potion_shield", "potion_agility",
    "arrow_fire", "arrow_poison",
    "dagger", "bow", "sword", "leather_armor", "chain_mail",
    "iron_helmet", "swift_boots",
  ];
  if (relicShop) {
    for (const r of RELIC_KINDS as readonly RelicKind[]) pool.push(r);
  }
  const picked: ShopItem[] = [];
  const used = new Set<ItemKind>();
  for (let i = 0; i < 3 && pool.length > 0; ) {
    const idx = rng.int(0, pool.length);
    const kind = pool.splice(idx, 1)[0]!;
    if (used.has(kind) && kind !== "potion_hp") continue;
    used.add(kind);
    const isRelic = (RELIC_KINDS as readonly string[]).includes(kind);
    const tier = SHOP_EQUIP.has(kind) ? rollTier(depth, rng) : 0;
    const quantity = SHOP_STACKABLE.has(kind) && rng.next() < 0.20 ? rng.int(2, 3) : 1;
    const price = isRelic
      ? RELIC_SHOP_PRICE
      : Math.round(SHOP_PRICES[kind] * (1 + Math.min(tier, 4) * 0.35)) * quantity;
    picked.push({ kind, tier, price, quantity });
    i++;
  }
  return picked;
};
