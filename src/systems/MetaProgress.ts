import type { PlayerProgress } from "../entities/PlayerProgress";

export type UpgradeId = "hp" | "atk" | "def" | "xp_mult" | "gold_mult" | "enemy_slow";

export interface MetaUpgrades {
  hp: number;
  atk: number;
  def: number;
  xp_mult: number;
  gold_mult: number;
  enemy_slow: number;
}

export type UnlockId =
  | "unlock_parry"
  | "unlock_kite_range"
  | "unlock_combo_cap"
  | "unlock_shadow_turns"
  | "unlock_relic_shop"
  | "unlock_portal_early";

export interface MetaUnlocks {
  unlock_parry: boolean;
  unlock_kite_range: boolean;
  unlock_combo_cap: boolean;
  unlock_shadow_turns: boolean;
  unlock_relic_shop: boolean;
  unlock_portal_early: boolean;
}

export interface MetaData {
  lifetimeKills: number;
  spentKills: number;
  upgrades: MetaUpgrades;
  unlocks: MetaUnlocks;
}

export const UPGRADE_MAX: Record<UpgradeId, number> = {
  hp: 5, atk: 3, def: 2, xp_mult: 3, gold_mult: 3, enemy_slow: 3,
};

export const UPGRADE_LABEL: Record<UpgradeId, string> = {
  hp:         "HP Inicial",
  atk:        "ATK Inicial",
  def:        "DEF Inicial",
  xp_mult:    "XP Ganho",
  gold_mult:  "Ouro Ganho",
  enemy_slow: "Cooldown Inimigos",
};

export const UPGRADE_EFFECT: Record<UpgradeId, string> = {
  hp:         "+2 HP por nível",
  atk:        "+1 ATK por nível",
  def:        "+1 DEF por nível",
  xp_mult:    "+10% XP por nível",
  gold_mult:  "+15% ouro por nível",
  enemy_slow: "+0.2s cooldown inicial por nível",
};

// Cost to buy level N (0-indexed: index 0 = cost to go 0→1, index 1 = cost to go 1→2, etc.)
export const UPGRADE_LEVEL_COSTS: readonly number[] = [50, 120, 250, 500, 1000];

export const UPGRADE_ORDER: UpgradeId[] = [
  "hp", "atk", "def", "xp_mult", "gold_mult", "enemy_slow",
];

export const UNLOCK_COST: Record<UnlockId, number> = {
  unlock_parry:         200,
  unlock_kite_range:    150,
  unlock_combo_cap:     300,
  unlock_shadow_turns:  150,
  unlock_relic_shop:    500,
  unlock_portal_early:  250,
};

export const UNLOCK_LABEL: Record<UnlockId, string> = {
  unlock_parry:         "Aparada",
  unlock_kite_range:    "Kite Longo",
  unlock_combo_cap:     "Combo Letal",
  unlock_shadow_turns:  "Sombra Profunda",
  unlock_relic_shop:    "Mercado de Relíquias",
  unlock_portal_early:  "Portal Prematuro",
};

export const UNLOCK_EFFECT: Record<UnlockId, string> = {
  unlock_parry:         "Guerreiro: aparada reflete 2 dmg",
  unlock_kite_range:    "Arqueiro: +1 tile de distância de kite",
  unlock_combo_cap:     "Mago: comboStack máx 4→6",
  unlock_shadow_turns:  "Bandoleiro: sombra após 1 turno (era 2)",
  unlock_relic_shop:    "Relíquias vendidas por 80g no mercador",
  unlock_portal_early:  "Portal disponível a partir de depth 5 (era 8)",
};

export const UNLOCK_ORDER: UnlockId[] = [
  "unlock_parry", "unlock_kite_range", "unlock_combo_cap",
  "unlock_shadow_turns", "unlock_relic_shop", "unlock_portal_early",
];

export function availableKills(meta: MetaData): number {
  return meta.lifetimeKills - meta.spentKills;
}

export function hasUnlock(meta: MetaData, id: UnlockId): boolean {
  return meta.unlocks[id];
}

export function canBuyUnlock(meta: MetaData, id: UnlockId): boolean {
  if (meta.unlocks[id]) return false;
  return availableKills(meta) >= UNLOCK_COST[id];
}

export function buyUnlock(meta: MetaData, id: UnlockId): boolean {
  if (!canBuyUnlock(meta, id)) return false;
  meta.spentKills += UNLOCK_COST[id];
  meta.unlocks[id] = true;
  return true;
}

export function upgradeCost(meta: MetaData, id: UpgradeId): number {
  const level = meta.upgrades[id];
  return UPGRADE_LEVEL_COSTS[level] ?? Infinity;
}

export function canBuyUpgrade(meta: MetaData, id: UpgradeId): boolean {
  if (meta.upgrades[id] >= UPGRADE_MAX[id]) return false;
  return availableKills(meta) >= upgradeCost(meta, id);
}

export function buyUpgrade(meta: MetaData, id: UpgradeId): boolean {
  if (!canBuyUpgrade(meta, id)) return false;
  meta.spentKills += upgradeCost(meta, id);
  meta.upgrades[id]++;
  return true;
}

export function addLifetimeKill(meta: MetaData): void {
  meta.lifetimeKills++;
}

export function applyMetaToProgress(meta: MetaData, progress: PlayerProgress): void {
  const u = meta.upgrades;
  const hpBonus = u.hp * 2;
  progress.maxHp   += hpBonus;
  progress.hp      += hpBonus;
  progress.attack  += u.atk;
  progress.defense += u.def;
  progress.xpMult   = 1 + u.xp_mult * 0.1;
  progress.goldMult = 1 + u.gold_mult * 0.15;
}

export function enemyCooldownBonus(meta: MetaData): number {
  return meta.upgrades.enemy_slow * 0.2;
}

// ── persistence ────────────────────────────────────────────────────────────

const META_KEY = "roguelike_meta";

function defaultMeta(): MetaData {
  return {
    lifetimeKills: 0,
    spentKills: 0,
    upgrades: { hp: 0, atk: 0, def: 0, xp_mult: 0, gold_mult: 0, enemy_slow: 0 },
    unlocks: {
      unlock_parry: false,
      unlock_kite_range: false,
      unlock_combo_cap: false,
      unlock_shadow_turns: false,
      unlock_relic_shop: false,
      unlock_portal_early: false,
    },
  };
}

export function loadMeta(): MetaData {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return defaultMeta();
    const p = JSON.parse(raw) as Partial<MetaData>;
    const u = p.upgrades ?? {};
    const ul = (p.unlocks ?? {}) as Partial<MetaUnlocks>;
    return {
      lifetimeKills: p.lifetimeKills ?? 0,
      spentKills:    p.spentKills    ?? 0,
      upgrades: {
        hp:         (u as Partial<MetaUpgrades>).hp         ?? 0,
        atk:        (u as Partial<MetaUpgrades>).atk        ?? 0,
        def:        (u as Partial<MetaUpgrades>).def        ?? 0,
        xp_mult:    (u as Partial<MetaUpgrades>).xp_mult    ?? 0,
        gold_mult:  (u as Partial<MetaUpgrades>).gold_mult  ?? 0,
        enemy_slow: (u as Partial<MetaUpgrades>).enemy_slow ?? 0,
      },
      unlocks: {
        unlock_parry:         ul.unlock_parry         ?? false,
        unlock_kite_range:    ul.unlock_kite_range    ?? false,
        unlock_combo_cap:     ul.unlock_combo_cap     ?? false,
        unlock_shadow_turns:  ul.unlock_shadow_turns  ?? false,
        unlock_relic_shop:    ul.unlock_relic_shop    ?? false,
        unlock_portal_early:  ul.unlock_portal_early  ?? false,
      },
    };
  } catch {
    return defaultMeta();
  }
}

export function saveMeta(meta: MetaData): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // storage quota or private mode — ignore
  }
}
