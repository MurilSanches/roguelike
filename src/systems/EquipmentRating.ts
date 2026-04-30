import {
  armorDefBonus,
  BOOTS_KINDS,
  bootsRollReduction,
  HELMET_KINDS,
  helmetCritReduction,
  helmetDefBonus,
  itemDisplayName,
  MELEE_KINDS,
  rangedAtkBonus,
  weaponAtkBonus,
  type BootsKind,
  type HelmetKind,
  type ItemKind,
  type MeleeKind,
} from "../entities/Item";
import type { Equipped } from "../entities/PlayerProgress";

export function equipmentScore(kind: ItemKind, tier: number): number {
  if ((MELEE_KINDS as readonly string[]).includes(kind)) return weaponAtkBonus(kind as MeleeKind, tier);
  if (kind === "bow") return rangedAtkBonus("bow", tier);
  if (kind === "leather_armor" || kind === "chain_mail") return armorDefBonus(kind, tier);
  if ((HELMET_KINDS as readonly string[]).includes(kind)) {
    return helmetDefBonus(kind as HelmetKind, tier) + Math.round(helmetCritReduction(kind as HelmetKind, tier) * 100);
  }
  if ((BOOTS_KINDS as readonly string[]).includes(kind)) return bootsRollReduction(kind as BootsKind, tier);
  return 0;
}

export function currentEquipmentScore(kind: ItemKind, equipped: Equipped): number {
  const e = equipped;
  if ((MELEE_KINDS as readonly string[]).includes(kind)) return weaponAtkBonus(e.melee, e.meleeTier);
  if (kind === "bow") return rangedAtkBonus(e.ranged, e.rangedTier);
  if (kind === "leather_armor" || kind === "chain_mail") return armorDefBonus(e.armor, e.armorTier);
  if ((HELMET_KINDS as readonly string[]).includes(kind)) {
    return helmetDefBonus(e.helmet, e.helmetTier) + Math.round(helmetCritReduction(e.helmet, e.helmetTier) * 100);
  }
  if ((BOOTS_KINDS as readonly string[]).includes(kind)) return bootsRollReduction(e.boots, e.bootsTier);
  return 0;
}

export function equipmentLabel(kind: ItemKind, tier: number): string {
  const score = equipmentScore(kind, tier);
  if ((MELEE_KINDS as readonly string[]).includes(kind)) return `${itemDisplayName(kind, tier)} +${score} ATK`;
  if (kind === "bow") return `${itemDisplayName(kind, tier)} +${score} ATK ranged`;
  if (kind === "leather_armor" || kind === "chain_mail") return `${itemDisplayName(kind, tier)} +${score} DEF`;
  if ((HELMET_KINDS as readonly string[]).includes(kind)) {
    return `${itemDisplayName(kind, tier)} +${helmetDefBonus(kind as HelmetKind, tier)} DEF / crit -${Math.round(helmetCritReduction(kind as HelmetKind, tier) * 100)}%`;
  }
  if ((BOOTS_KINDS as readonly string[]).includes(kind)) return `${itemDisplayName(kind, tier)} roll -${score}`;
  return itemDisplayName(kind, tier);
}

export function currentEquipmentLabel(kind: ItemKind, equipped: Equipped): string {
  const e = equipped;
  if ((MELEE_KINDS as readonly string[]).includes(kind)) return e.melee ? equipmentLabel(e.melee, e.meleeTier) : "(vazio)";
  if (kind === "bow") return e.ranged ? equipmentLabel(e.ranged, e.rangedTier) : "(vazio)";
  if (kind === "leather_armor" || kind === "chain_mail") return e.armor ? equipmentLabel(e.armor, e.armorTier) : "(vazio)";
  if ((HELMET_KINDS as readonly string[]).includes(kind)) return e.helmet ? equipmentLabel(e.helmet, e.helmetTier) : "(vazio)";
  if ((BOOTS_KINDS as readonly string[]).includes(kind)) return e.boots ? equipmentLabel(e.boots, e.bootsTier) : "(vazio)";
  return "(vazio)";
}
