import type { Vec2 } from "../utils/math";

export type ItemKind =
  | "potion_hp" | "potion_fury" | "potion_tank"
  | "bow" | "dagger" | "sword"
  | "arrow_fire" | "arrow_poison"
  | "leather_armor" | "chain_mail";

export const WEAPON_KINDS = ["bow", "dagger", "sword"] as const;
export type WeaponKind = (typeof WEAPON_KINDS)[number];

export const MELEE_KINDS = ["dagger", "sword"] as const;
export type MeleeKind = (typeof MELEE_KINDS)[number];

export const ARMOR_KINDS = ["leather_armor", "chain_mail"] as const;
export type ArmorKind = (typeof ARMOR_KINDS)[number];

export interface Item {
  readonly pos: Vec2;
  readonly kind: ItemKind;
  collected: boolean;
}

export const ITEM_HEAL_AMOUNT: Record<"potion_hp", number> = {
  potion_hp: 8,
};

export const WEAPON_ATK_BONUS: Partial<Record<ItemKind, number>> = {
  dagger: 1,
  sword: 2,
};

export const weaponAtkBonus = (kind: WeaponKind | null): number =>
  kind != null ? (WEAPON_ATK_BONUS[kind] ?? 0) : 0;

export const ARMOR_DEF_BONUS: Record<ArmorKind, number> = {
  leather_armor: 1,
  chain_mail: 2,
};

export const armorDefBonus = (kind: ArmorKind | null): number =>
  kind != null ? ARMOR_DEF_BONUS[kind] : 0;

export const makeItem = (x: number, y: number, kind: ItemKind): Item => ({
  pos: { x, y },
  kind,
  collected: false,
});

const ITEM_DISPLAY_NAMES: Record<ItemKind, string> = {
  potion_hp:     "Poção de cura",
  potion_fury:   "Poção de fúria",
  potion_tank:   "Poção de escudo",
  bow:           "Arco",
  dagger:        "Adaga",
  sword:         "Espada",
  arrow_fire:    "Flechas de fogo (x3)",
  arrow_poison:  "Flechas venenosas (x3)",
  leather_armor: "Armadura de couro",
  chain_mail:    "Cota de malha",
};

export const itemDisplayName = (kind: ItemKind): string => ITEM_DISPLAY_NAMES[kind];
