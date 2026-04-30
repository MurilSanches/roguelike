import {
  armorDefBonus,
  bootsRollReduction,
  helmetCritReduction,
  helmetDefBonus,
  rangedAtkBonus,
  TIER_NAMES,
  weaponAtkBonus,
  type ArmorKind,
  type BootsKind,
  type HelmetKind,
  type MeleeKind,
  type RangedKind,
} from "../entities/Item";
import type { Equipped } from "../entities/PlayerProgress";
import type { Stats } from "../entities/Stats";
import type { MessageLog } from "../ui/MessageLog";
import { ROLL_COOLDOWN_TURNS } from "../config/gameConstants";

export interface EquipContext {
  equipped: Equipped;
  stats: Stats;
  log: MessageLog;
}

// ── melee ─────────────────────────────────────────────────────────

export function tryEquipMelee(ctx: EquipContext, kind: MeleeKind, tier = 0): void {
  const { equipped, log } = ctx;
  if (equipped.melee !== null && weaponAtkBonus(equipped.melee, equipped.meleeTier) >= weaponAtkBonus(kind, tier)) {
    log.push("Voce ja tem arma melhor.", "bad");
    return;
  }
  equipMelee(ctx, kind, tier);
}

export function equipMelee(ctx: EquipContext, kind: MeleeKind, tier = 0): void {
  const { equipped, stats, log } = ctx;
  const old = equipped.melee;
  const oldBonus = weaponAtkBonus(old, equipped.meleeTier);
  const newBonus = weaponAtkBonus(kind, tier);
  stats.attack = Math.max(1, stats.attack - oldBonus + newBonus);
  equipped.melee = kind;
  equipped.meleeTier = tier;
  const NAMES: Record<MeleeKind, string> = { dagger: "adaga", sword: "espada" };
  const tierStr = tier > 0 ? ` [${TIER_NAMES[tier] ?? ""}]` : "";
  const base = old ? `Você troca por ${NAMES[kind]}${tierStr}.` : `Você equipa ${NAMES[kind]}${tierStr}.`;
  log.push(`${base} ATK +${newBonus}.`, "good");
}

// ── ranged ────────────────────────────────────────────────────────

export function tryEquipRanged(ctx: EquipContext, kind: RangedKind, tier = 0): void {
  const { equipped, log } = ctx;
  if (equipped.ranged !== null && rangedAtkBonus(equipped.ranged, equipped.rangedTier) >= rangedAtkBonus(kind, tier)) {
    log.push("Voce ja tem arco melhor.", "bad");
    return;
  }
  equipRanged(ctx, kind, tier);
}

export function equipRanged(ctx: EquipContext, kind: RangedKind, tier = 0): void {
  const { equipped, log } = ctx;
  equipped.ranged = kind;
  equipped.rangedTier = tier;
  const tierStr = tier > 0 ? ` [${TIER_NAMES[tier] ?? ""}]` : "";
  log.push(`Voce equipa o arco${tierStr}. ATK ranged +${rangedAtkBonus(kind, tier)}. [F] para mirar.`, "good");
}

// ── armor ─────────────────────────────────────────────────────────

export function tryEquipArmor(ctx: EquipContext, kind: ArmorKind, tier = 0): void {
  const { equipped, log } = ctx;
  if (equipped.armor !== null && armorDefBonus(equipped.armor, equipped.armorTier) >= armorDefBonus(kind, tier)) {
    log.push("Voce ja tem armadura melhor.", "bad");
    return;
  }
  equipArmor(ctx, kind, tier);
}

export function equipArmor(ctx: EquipContext, kind: ArmorKind, tier = 0): void {
  const { equipped, stats, log } = ctx;
  const old = equipped.armor;
  const oldBonus = armorDefBonus(old, equipped.armorTier);
  const newBonus = armorDefBonus(kind, tier);
  stats.defense = Math.max(0, stats.defense - oldBonus + newBonus);
  equipped.armor = kind;
  equipped.armorTier = tier;
  const NAMES: Record<ArmorKind, string> = { leather_armor: "armadura de couro", chain_mail: "cota de malha" };
  const tierStr = tier > 0 ? ` [${TIER_NAMES[tier] ?? ""}]` : "";
  const base = old ? `Você troca por ${NAMES[kind]}${tierStr}.` : `Você equipa ${NAMES[kind]}${tierStr}.`;
  log.push(`${base} DEF +${newBonus}.`, "good");
}

// ── helmet ────────────────────────────────────────────────────────

export function tryEquipHelmet(ctx: EquipContext, kind: HelmetKind, tier = 0): void {
  const { equipped, log } = ctx;
  const oldScore = helmetDefBonus(equipped.helmet, equipped.helmetTier)
    + Math.round(helmetCritReduction(equipped.helmet, equipped.helmetTier) * 100);
  const newScore = helmetDefBonus(kind, tier) + Math.round(helmetCritReduction(kind, tier) * 100);
  if (equipped.helmet !== null && oldScore >= newScore) {
    log.push("Voce ja tem capacete melhor.", "bad");
    return;
  }
  equipHelmet(ctx, kind, tier);
}

export function equipHelmet(ctx: EquipContext, kind: HelmetKind, tier = 0): void {
  const { equipped, stats, log } = ctx;
  const old = equipped.helmet;
  const oldBonus = helmetDefBonus(old, equipped.helmetTier);
  const newBonus = helmetDefBonus(kind, tier);
  stats.defense = Math.max(0, stats.defense - oldBonus + newBonus);
  equipped.helmet = kind;
  equipped.helmetTier = tier;
  const tierStr = tier > 0 ? ` [${TIER_NAMES[tier] ?? ""}]` : "";
  const crit = Math.round(helmetCritReduction(kind, tier) * 100);
  const base = old ? `Voce troca por capacete${tierStr}.` : `Voce equipa capacete${tierStr}.`;
  log.push(`${base} DEF +${newBonus}, crit inimigo -${crit}%.`, "good");
}

// ── boots ─────────────────────────────────────────────────────────

export function tryEquipBoots(ctx: EquipContext, kind: BootsKind, tier = 0): void {
  const { equipped, log } = ctx;
  if (equipped.boots !== null && bootsRollReduction(equipped.boots, equipped.bootsTier) >= bootsRollReduction(kind, tier)) {
    log.push("Voce ja tem botas melhores.", "bad");
    return;
  }
  equipBoots(ctx, kind, tier);
}

export function equipBoots(ctx: EquipContext, kind: BootsKind, tier = 0): void {
  const { equipped, log } = ctx;
  const old = equipped.boots;
  equipped.boots = kind;
  equipped.bootsTier = tier;
  const tierStr = tier > 0 ? ` [${TIER_NAMES[tier] ?? ""}]` : "";
  const rollBase = Math.max(1, ROLL_COOLDOWN_TURNS - bootsRollReduction(kind, tier));
  const base = old ? `Voce troca por botas${tierStr}.` : `Voce equipa botas${tierStr}.`;
  log.push(`${base} Roll recarrega em ${rollBase} turnos.`, "good");
}
