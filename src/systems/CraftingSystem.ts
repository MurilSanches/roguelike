import {
  weaponAtkBonus, rangedAtkBonus, armorDefBonus, TIER_NAMES,
  type RelicKind,
} from "../entities/Item";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { Stats } from "../entities/Stats";
import type { MessageLog } from "../ui/MessageLog";

export const FORGE_UPGRADE_COST = 20;

export const RELIC_COMBOS: readonly [RelicKind, RelicKind, RelicKind][] = [
  ["relic_blood_amulet",   "relic_thorn_shield",  "relic_predator_eye"],
  ["relic_wind_ring",      "relic_lead_sole",     "relic_blood_amulet"],
  ["relic_predator_eye",   "relic_stone_heart",   "relic_resurrection_amulet"],
  ["relic_assassin_cloak", "relic_wind_ring",     "relic_stone_heart"],
  ["relic_thorn_shield",   "relic_lead_sole",     "relic_assassin_cloak"],
];

export interface ComboMatch { relic1: RelicKind; relic2: RelicKind; result: RelicKind }

export function findRelicCombo(relics: RelicKind[]): ComboMatch | null {
  for (const [a, b, result] of RELIC_COMBOS) {
    if (relics.includes(a) && relics.includes(b)) {
      return { relic1: a, relic2: b, result };
    }
  }
  return null;
}

export type ForgeSlot = "melee" | "ranged" | "armor";

export function canForgeUpgrade(progress: PlayerProgress, slot: ForgeSlot): boolean {
  const { equipped, gold } = progress;
  if (gold < FORGE_UPGRADE_COST) return false;
  switch (slot) {
    case "melee":  return equipped.melee  !== null && equipped.meleeTier  < 4;
    case "ranged": return equipped.ranged !== null && equipped.rangedTier < 4;
    case "armor":  return equipped.armor  !== null && equipped.armorTier  < 4;
  }
}

export function forgeUpgrade(progress: PlayerProgress, slot: ForgeSlot, stats: Stats, log: MessageLog): boolean {
  if (!canForgeUpgrade(progress, slot)) return false;
  progress.gold -= FORGE_UPGRADE_COST;
  const { equipped } = progress;
  const tier = (t: number) => TIER_NAMES[t] ?? "?";
  switch (slot) {
    case "melee": {
      const gain = weaponAtkBonus(equipped.melee!, equipped.meleeTier + 1) - weaponAtkBonus(equipped.melee!, equipped.meleeTier);
      equipped.meleeTier++;
      stats.attack += gain;
      log.push(`Arma forjada! [${tier(equipped.meleeTier)}]. ATK +${gain}.`, "good");
      return true;
    }
    case "ranged": {
      const gain = rangedAtkBonus(equipped.ranged!, equipped.rangedTier + 1) - rangedAtkBonus(equipped.ranged!, equipped.rangedTier);
      equipped.rangedTier++;
      log.push(`Arco forjado! [${tier(equipped.rangedTier)}]. Ranged ATK +${gain}.`, "good");
      return true;
    }
    case "armor": {
      const gain = armorDefBonus(equipped.armor!, equipped.armorTier + 1) - armorDefBonus(equipped.armor!, equipped.armorTier);
      equipped.armorTier++;
      stats.defense += gain;
      log.push(`Armadura forjada! [${tier(equipped.armorTier)}]. DEF +${gain}.`, "good");
      return true;
    }
  }
}

export function combineRelics(progress: PlayerProgress, match: ComboMatch, log: MessageLog): void {
  progress.relics = progress.relics.filter(r => r !== match.relic1 && r !== match.relic2);
  if (!progress.relics.includes(match.result) && progress.relics.length < 3) {
    progress.relics.push(match.result);
    log.push("Relíquias combinadas! Obteve relíquia especial.", "good");
  } else {
    log.push("Relíquias fundidas! Sem espaço para nova relíquia.", "info");
  }
}

export function canExtractEssence(progress: PlayerProgress, slot: ForgeSlot): boolean {
  switch (slot) {
    case "melee":  return progress.equipped.melee  !== null;
    case "ranged": return progress.equipped.ranged !== null;
    case "armor":  return progress.equipped.armor  !== null;
  }
}

export function extractEssence(progress: PlayerProgress, slot: ForgeSlot, stats: Stats, log: MessageLog): boolean {
  if (!canExtractEssence(progress, slot)) return false;
  const { equipped } = progress;
  switch (slot) {
    case "melee": {
      stats.attack = Math.max(1, stats.attack - weaponAtkBonus(equipped.melee!, equipped.meleeTier));
      equipped.melee = null;
      equipped.meleeTier = 0;
      progress.essenceMelee++;
      log.push(`Essência extraída! Arma destruída. Essências arma: ${progress.essenceMelee}.`, "info");
      return true;
    }
    case "ranged": {
      stats.attack = Math.max(1, stats.attack - rangedAtkBonus(equipped.ranged!, equipped.rangedTier));
      equipped.ranged = null;
      equipped.rangedTier = 0;
      progress.essenceRanged++;
      log.push(`Essência extraída! Arco destruído. Essências arco: ${progress.essenceRanged}.`, "info");
      return true;
    }
    case "armor": {
      stats.defense = Math.max(0, stats.defense - armorDefBonus(equipped.armor!, equipped.armorTier));
      equipped.armor = null;
      equipped.armorTier = 0;
      progress.essenceArmor++;
      log.push(`Essência extraída! Armadura destruída. Essências armadura: ${progress.essenceArmor}.`, "info");
      return true;
    }
  }
}

export function canApplyEssence(progress: PlayerProgress, slot: ForgeSlot): boolean {
  switch (slot) {
    case "melee":  return progress.essenceMelee  > 0 && progress.equipped.melee  !== null;
    case "ranged": return progress.essenceRanged > 0 && progress.equipped.ranged !== null;
    case "armor":  return progress.essenceArmor  > 0 && progress.equipped.armor  !== null;
  }
}

export function applyEssence(progress: PlayerProgress, slot: ForgeSlot, stats: Stats, log: MessageLog): boolean {
  if (!canApplyEssence(progress, slot)) return false;
  switch (slot) {
    case "melee":
      progress.essenceMelee--;
      stats.attack += 1;
      log.push("Essência aplicada! ATK +1.", "good");
      return true;
    case "ranged":
      progress.essenceRanged--;
      stats.attack += 1;
      log.push("Essência aplicada ao arco! ATK +1.", "good");
      return true;
    case "armor":
      progress.essenceArmor--;
      stats.defense += 1;
      log.push("Essência aplicada! DEF +1.", "good");
      return true;
  }
}
