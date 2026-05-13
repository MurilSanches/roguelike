import type { Vec2 } from "../utils/math";
import type { Rng } from "../utils/rng";

export type ItemKind =
  | "potion_hp" | "potion_fury" | "potion_tank" | "potion_shield" | "potion_agility"
  | "bow" | "dagger" | "sword"
  | "arrow_fire" | "arrow_poison"
  | "leather_armor" | "chain_mail"
  | "iron_helmet" | "swift_boots"
  | "artifact_atk" | "artifact_def" | "artifact_hp"
  | "relic_blood_amulet" | "relic_wind_ring" | "relic_thorn_shield" | "relic_predator_eye"
  | "relic_lead_sole" | "relic_assassin_cloak" | "relic_stone_heart" | "relic_resurrection_amulet"
  | "quest_crown" | "quest_soul_blade" | "quest_tome" | "quest_ward_rune" | "quest_compass";

export const ARTIFACT_KINDS = ["artifact_atk", "artifact_def", "artifact_hp"] as const;
export type ArtifactKind = (typeof ARTIFACT_KINDS)[number];

export const RELIC_KINDS = [
  "relic_blood_amulet", "relic_wind_ring", "relic_thorn_shield", "relic_predator_eye",
  "relic_lead_sole", "relic_assassin_cloak", "relic_stone_heart", "relic_resurrection_amulet",
] as const;
export type RelicKind = (typeof RELIC_KINDS)[number];
export const isRelicKind = (kind: ItemKind): kind is RelicKind =>
  (RELIC_KINDS as readonly string[]).includes(kind);

export const WEAPON_KINDS = ["bow", "dagger", "sword"] as const;
export type WeaponKind = (typeof WEAPON_KINDS)[number];

export const MELEE_KINDS = ["dagger", "sword"] as const;
export type MeleeKind = (typeof MELEE_KINDS)[number];

export const RANGED_KINDS = ["bow"] as const;
export type RangedKind = (typeof RANGED_KINDS)[number];

export const ARMOR_KINDS = ["leather_armor", "chain_mail"] as const;
export type ArmorKind = (typeof ARMOR_KINDS)[number];

export const HELMET_KINDS = ["iron_helmet"] as const;
export type HelmetKind = (typeof HELMET_KINDS)[number];

export const BOOTS_KINDS = ["swift_boots"] as const;
export type BootsKind = (typeof BOOTS_KINDS)[number];

export const POTION_KINDS = ["potion_hp", "potion_fury", "potion_tank", "potion_shield", "potion_agility"] as const;
export type PotionKind = (typeof POTION_KINDS)[number];

export const TIER_NAMES = ["Bronze", "Prata", "Ouro", "Diamante", "Obsidiana"] as const;
export const TIER_TINT  = [0xffffff, 0xb8b8d0, 0xffd700, 0x44eeff, 0xcc66ff] as const;

export interface Item {
  readonly pos: Vec2;
  readonly kind: ItemKind;
  readonly tier: number;
  readonly quantity: number;
  collected: boolean;
}

export const ITEM_HEAL_AMOUNT: Record<"potion_hp", number> = {
  potion_hp: 8,
};

export const potionHealAmount = (depth: number): number => {
  if (depth >= 15) return Math.round(ITEM_HEAL_AMOUNT.potion_hp * 2.8);
  if (depth >= 8)  return Math.round(ITEM_HEAL_AMOUNT.potion_hp * 1.8);
  return ITEM_HEAL_AMOUNT.potion_hp;
};

const WEAPON_ATK_BASE: Record<MeleeKind, number> = {
  dagger: 1,
  sword: 2,
};

export const weaponAtkBonus = (kind: WeaponKind | null, tier = 0): number => {
  if (kind == null || kind === "bow") return 0;
  return WEAPON_ATK_BASE[kind] + tier;
};

export const rangedAtkBonus = (kind: RangedKind | null, tier = 0): number =>
  kind != null ? 2 + tier : 0;

const ARMOR_DEF_BASE: Record<ArmorKind, number> = {
  leather_armor: 1,
  chain_mail: 2,
};

export const armorDefBonus = (kind: ArmorKind | null, tier = 0): number =>
  kind != null ? ARMOR_DEF_BASE[kind] + tier : 0;

export const helmetDefBonus = (kind: HelmetKind | null, tier = 0): number =>
  kind != null ? 1 + tier : 0;

export const helmetCritReduction = (kind: HelmetKind | null, tier = 0): number =>
  kind != null ? 0.04 + tier * 0.02 : 0;

export const bootsRollReduction = (kind: BootsKind | null, tier = 0): number =>
  kind != null ? 1 + Math.floor(tier / 2) : 0;

export const isPotionKind = (kind: ItemKind): kind is PotionKind =>
  (POTION_KINDS as readonly ItemKind[]).includes(kind);

export const rollPotionQuantity = (rng: Rng): number => {
  const r = rng.next();
  if (r < 0.60) return 1;
  if (r < 0.90) return 2;
  return 3;
};

export const potionSizeLabel = (quantity: number): "P" | "M" | "G" =>
  quantity >= 3 ? "G" : quantity === 2 ? "M" : "P";

export const makeItem = (x: number, y: number, kind: ItemKind, tier = 0, quantity = 1): Item => ({
  pos: { x, y },
  kind,
  tier,
  quantity,
  collected: false,
});

const ITEM_DISPLAY_NAMES: Record<ItemKind, string> = {
  potion_hp:     "Poção de cura",
  potion_fury:   "Poção de fúria",
  potion_tank:   "Poção de escudo",
  potion_shield: "Pocao de escudo",
  potion_agility:"Pocao de agilidade",
  bow:           "Arco",
  dagger:        "Adaga",
  sword:         "Espada",
  arrow_fire:    "Flechas de fogo (x3)",
  arrow_poison:  "Flechas venenosas (x3)",
  leather_armor: "Armadura de couro",
  chain_mail:    "Cota de malha",
  iron_helmet:   "Capacete de ferro",
  swift_boots:   "Botas velozes",
  artifact_atk:  "Artefato da Forca",
  artifact_def:  "Artefato do Aprimoramento",
  artifact_hp:   "Artefato da Aljava",
  relic_blood_amulet:        "Amuleto de Sangue",
  relic_wind_ring:           "Anel do Vento",
  relic_thorn_shield:        "Escudo de Espinhos",
  relic_predator_eye:        "Olho do Predador",
  relic_lead_sole:           "Sola de Chumbo",
  relic_assassin_cloak:      "Manto do Assassino",
  relic_stone_heart:         "Coracao de Pedra",
  relic_resurrection_amulet: "Amuleto da Ressurreicao",
  quest_crown:      "Coroa Antiga",
  quest_soul_blade: "Lamina da Alma",
  quest_tome:       "Tomo Proibido",
  quest_ward_rune:  "Runa de Protecao",
  quest_compass:    "Bussola Arcana",
};

export const SHOP_PRICES: Record<ItemKind, number> = {
  potion_hp:     6,
  potion_fury:   8,
  potion_tank:   8,
  potion_shield: 9,
  potion_agility: 9,
  arrow_fire:    10,
  arrow_poison:  10,
  dagger:        12,
  bow:           18,
  sword:         22,
  leather_armor: 15,
  chain_mail:    25,
  iron_helmet:   18,
  swift_boots:   20,
  artifact_atk:  50,
  artifact_def:  50,
  artifact_hp:   50,
  relic_blood_amulet:        0,
  relic_wind_ring:           0,
  relic_thorn_shield:        0,
  relic_predator_eye:        0,
  relic_lead_sole:           0,
  relic_assassin_cloak:      0,
  relic_stone_heart:         0,
  relic_resurrection_amulet: 0,
  quest_crown:      0,
  quest_soul_blade: 0,
  quest_tome:       0,
  quest_ward_rune:  0,
  quest_compass:    0,
};

const EQUIP_KINDS = new Set<ItemKind>([...MELEE_KINDS, ...ARMOR_KINDS, ...HELMET_KINDS, ...BOOTS_KINDS, "bow"]);

export const isEquipmentKind = (kind: ItemKind): boolean => EQUIP_KINDS.has(kind);

export const itemDisplayName = (kind: ItemKind, tier = 0, quantity = 1): string => {
  const base = ITEM_DISPLAY_NAMES[kind];
  if (isPotionKind(kind)) {
    return quantity > 1 ? `${base} ${potionSizeLabel(quantity)} (x${quantity})` : `${base} P`;
  }
  return EQUIP_KINDS.has(kind) && tier > 0 ? `${base} [${TIER_NAMES[tier] ?? "?"}]` : base;
};
