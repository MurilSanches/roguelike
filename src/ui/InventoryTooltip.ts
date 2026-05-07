import {
  weaponAtkBonus, rangedAtkBonus, armorDefBonus,
  helmetDefBonus, helmetCritReduction, bootsRollReduction,
  TIER_NAMES,
} from "../entities/Item";
import type { Equipped } from "../entities/PlayerProgress";

export type TooltipLine = { text: string; color: string };

function tierLadder(
  header: string,
  currentTier: number,
  valueFn: (t: number) => string,
): TooltipLine[] {
  const lines: TooltipLine[] = [{ text: header, color: "#4ea1ff" }];
  for (let t = 0; t < 5; t++) {
    const mark  = t === currentTier ? "▶ " : "  ";
    const color = t === currentTier ? "#f0c864" : t < currentTier ? "#666666" : "#c0c0c0";
    lines.push({ text: `${mark}${TIER_NAMES[t]}: ${valueFn(t)}`, color });
  }
  return lines;
}

export function buildMeleeTooltip(equipped: Equipped): TooltipLine[] | null {
  if (!equipped.melee) return null;
  const label = equipped.melee === "sword" ? "Espada" : "Adaga";
  return tierLadder(
    `${label} — progressão`,
    equipped.meleeTier,
    t => `+${weaponAtkBonus(equipped.melee, t)} ATK`,
  );
}

export function buildRangedTooltip(equipped: Equipped): TooltipLine[] | null {
  if (!equipped.ranged) return null;
  return tierLadder(
    "Arco — progressão",
    equipped.rangedTier,
    t => `+${rangedAtkBonus(equipped.ranged, t)} ATK`,
  );
}

export function buildArmorTooltip(equipped: Equipped): TooltipLine[] | null {
  if (!equipped.armor) return null;
  const label = equipped.armor === "chain_mail" ? "Cota de Malha" : "Couro";
  return tierLadder(
    `${label} — progressão`,
    equipped.armorTier,
    t => `+${armorDefBonus(equipped.armor, t)} DEF`,
  );
}

export function buildHelmetTooltip(equipped: Equipped): TooltipLine[] | null {
  if (!equipped.helmet) return null;
  return tierLadder(
    "Capacete — progressão",
    equipped.helmetTier,
    t => {
      const def  = helmetDefBonus(equipped.helmet, t);
      const crit = Math.round(helmetCritReduction(equipped.helmet, t) * 100);
      return `+${def} DEF / crit -${crit}%`;
    },
  );
}

export function buildBootsTooltip(equipped: Equipped): TooltipLine[] | null {
  if (!equipped.boots) return null;
  return tierLadder(
    "Botas — progressão",
    equipped.bootsTier,
    t => `-${bootsRollReduction(equipped.boots, t)} roll CD`,
  );
}
