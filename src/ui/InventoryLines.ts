import {
  armorDefBonus,
  helmetCritReduction,
  helmetDefBonus,
  itemDisplayName,
  rangedAtkBonus,
  TIER_NAMES,
  weaponAtkBonus,
} from "../entities/Item";
import type { Equipped, PlayerProgress, WeaponMode } from "../entities/PlayerProgress";
import type { RelicKind } from "../entities/Item";
import type { ShopItem } from "../entities/Shop";
import type { Item } from "../entities/Item";
import { currentEquipmentLabel, equipmentLabel } from "../systems/EquipmentRating";
import { COMPANION_DISPLAY_NAME, type CompanionState } from "../entities/Companion";

export type DisplayLine = { text: string; color: string; dy: number };

export function buildCompareLines(item: Item, equipped: Equipped): DisplayLine[] {
  return [
    { text: "** COMPARAR ITEM **",                         dy: -78, color: "#4ea1ff" },
    { text: `Atual: ${currentEquipmentLabel(item.kind, equipped)}`, dy: -36, color: "#b8b8d0" },
    { text: `Novo:  ${equipmentLabel(item.kind, item.tier)}`,       dy:  -8, color: "#64f078" },
    { text: "[Enter] equipar    [Esc] manter atual",        dy:  48, color: "#f0c864" },
  ];
}

export function buildInventoryLines(
  progress: PlayerProgress,
  rollCooldownBase: number,
  weaponMode: WeaponMode,
  companion?: CompanionState | null,
): DisplayLine[] {
  const { equipped, potions, potionsFury, potionsTank, potionsShield, potionsAgility } = progress;
  const meleeName = equipped.melee
    ? `${equipped.melee === "dagger" ? "Adaga" : "Espada"} [${TIER_NAMES[equipped.meleeTier] ?? ""}] +${weaponAtkBonus(equipped.melee, equipped.meleeTier)} ATK`
    : "(vazio)";
  const armorName = equipped.armor
    ? `${equipped.armor === "leather_armor" ? "Armadura de couro" : "Cota de malha"} [${TIER_NAMES[equipped.armorTier] ?? ""}] +${armorDefBonus(equipped.armor, equipped.armorTier)} DEF`
    : "(vazio)";
  const helmetName = equipped.helmet
    ? `Capacete [${TIER_NAMES[equipped.helmetTier] ?? ""}] +${helmetDefBonus(equipped.helmet, equipped.helmetTier)} DEF / crit -${Math.round(helmetCritReduction(equipped.helmet, equipped.helmetTier) * 100)}%`
    : "(vazio)";
  const bootsName = equipped.boots
    ? `Botas [${TIER_NAMES[equipped.bootsTier] ?? ""}] roll ${rollCooldownBase} turnos`
    : "(vazio)";
  const rangedName = equipped.ranged
    ? `Arco [${TIER_NAMES[equipped.rangedTier] ?? ""}] +${rangedAtkBonus(equipped.ranged, equipped.rangedTier)} ATK modo ${weaponMode} [V]`
    : "(vazio)";
  return [
    { text: "** INVENTÁRIO **",                                          dy: -108, color: "#4ea1ff" },
    { text: `Melee:  ${meleeName}`,                                      dy:  -72, color: equipped.melee  ? "#e0e0e0" : "#555555" },
    { text: `Ranged: ${rangedName}`,                                     dy:  -44, color: equipped.ranged ? "#c8a035" : "#555555" },
    { text: `Armadura: ${armorName}`,                                    dy:  -16, color: equipped.armor  ? "#8888cc" : "#555555" },
    { text: `Capacete: ${helmetName}`,                                   dy:   86, color: equipped.helmet ? "#b8b8d0" : "#555555" },
    { text: `Botas: ${bootsName}`,                                       dy:  102, color: equipped.boots  ? "#3ad68a" : "#555555" },
    { text: `! Poções HP: ${potions} [Q]`,                               dy:   18, color: potions        > 0 ? "#e06cf0" : "#555555" },
    { text: `! Poções Fúria: ${potionsFury} [E]`,                        dy:   46, color: potionsFury     > 0 ? "#ff4400" : "#555555" },
    { text: `! Poções Escudo: ${potionsTank} [R]`,                       dy:   74, color: potionsTank     > 0 ? "#4466ff" : "#555555" },
    { text: `Escudo:${potionsShield} [T]  Agilidade:${potionsAgility} [G]`, dy: 112, color: "#88ff66" },
    { text: "[I / Esc] Fechar",                                          dy:  132, color: "#555555" },
    ...buildRelicLines(progress.relics),
    ...buildCompanionLines(companion ?? null),
  ];
}

function buildRelicLines(relics: RelicKind[]): DisplayLine[] {
  if (relics.length === 0) return [];
  const lines: DisplayLine[] = [
    { text: `Reliquias (${relics.length}/3):`, dy: 152, color: "#cc88ff" },
  ];
  relics.forEach((r, i) => {
    lines.push({ text: `  + ${itemDisplayName(r)}`, dy: 168 + i * 16, color: "#cc88ff" });
  });
  return lines;
}

function buildCompanionLines(companion: CompanionState | null): DisplayLine[] {
  if (!companion) return [];
  const name = COMPANION_DISPLAY_NAME[companion.kind];
  const baseOffset = 168; // after relics section
  return [
    { text: `Aliado: ${name}`,                                    dy: baseOffset,      color: "#55ee55" },
    { text: `  HP ${companion.hp}/${companion.maxHp}  ATK ${companion.attack}  Kills ${companion.kills}`, dy: baseOffset + 16, color: "#aaffaa" },
  ];
}

export function buildShopLines(gold: number, shopItems: ShopItem[]): DisplayLine[] {
  const lines: DisplayLine[] = [
    { text: "** MERCADOR **",    dy: -72, color: "#f0c040" },
    { text: `Ouro: ${gold}`,     dy: -48, color: "#f0c040" },
  ];
  shopItems.forEach((item, idx) => {
    lines.push({
      text:  `[${idx + 1}] ${itemDisplayName(item.kind, item.tier)}${item.quantity > 1 ? ` x${item.quantity}` : ""}  — ${item.price} ouro`,
      dy:    -16 + idx * 28,
      color: gold >= item.price ? "#cccccc" : "#555555",
    });
  });
  lines.push({ text: "[Esc] Fechar", dy: 72, color: "#555555" });
  return lines;
}
