import { describe, expect, it } from "vitest";
import {
  canForgeUpgrade, forgeUpgrade,
  findRelicCombo, combineRelics,
  extractEssence,
  applyEssence,
  FORGE_UPGRADE_COST, RELIC_COMBOS,
} from "../../systems/CraftingSystem";
import { createProgress } from "../../entities/PlayerProgress";
import type { Stats } from "../../entities/Stats";

const mkStats = (attack = 4, defense = 1): Stats => ({ hp: 20, maxHp: 20, attack, defense });

const mkLog = () => {
  const msgs: string[] = [];
  return {
    log: { push: (m: string) => { msgs.push(m); } } as unknown as import("../../ui/MessageLog").MessageLog,
    msgs,
  };
};

// ── canForgeUpgrade ────────────────────────────────────────────────────────

describe("canForgeUpgrade", () => {
  it("false sem item equipado", () => {
    const p = createProgress();
    p.gold = 100;
    expect(canForgeUpgrade(p, "melee")).toBe(false);
  });

  it("false sem ouro suficiente", () => {
    const p = createProgress();
    p.equipped.melee = "sword";
    p.equipped.meleeTier = 0;
    p.gold = FORGE_UPGRADE_COST - 1;
    expect(canForgeUpgrade(p, "melee")).toBe(false);
  });

  it("false em tier máximo (4)", () => {
    const p = createProgress();
    p.equipped.melee = "sword";
    p.equipped.meleeTier = 4;
    p.gold = 100;
    expect(canForgeUpgrade(p, "melee")).toBe(false);
  });

  it("true com arma e ouro suficiente", () => {
    const p = createProgress();
    p.equipped.melee = "sword";
    p.equipped.meleeTier = 0;
    p.gold = FORGE_UPGRADE_COST;
    expect(canForgeUpgrade(p, "melee")).toBe(true);
  });

  it("true para arco", () => {
    const p = createProgress();
    p.equipped.ranged = "bow";
    p.equipped.rangedTier = 1;
    p.gold = 50;
    expect(canForgeUpgrade(p, "ranged")).toBe(true);
  });

  it("true para armadura", () => {
    const p = createProgress();
    p.equipped.armor = "chain_mail";
    p.equipped.armorTier = 2;
    p.gold = 30;
    expect(canForgeUpgrade(p, "armor")).toBe(true);
  });
});

// ── forgeUpgrade ──────────────────────────────────────────────────────────

describe("forgeUpgrade", () => {
  it("incrementa tier da arma e aumenta ATK", () => {
    const p = createProgress();
    p.equipped.melee = "sword";
    p.equipped.meleeTier = 0;
    p.gold = 50;
    const stats = mkStats(6);
    const { log } = mkLog();
    const ok = forgeUpgrade(p, "melee", stats, log);
    expect(ok).toBe(true);
    expect(p.equipped.meleeTier).toBe(1);
    expect(stats.attack).toBeGreaterThan(6);
    expect(p.gold).toBe(50 - FORGE_UPGRADE_COST);
  });

  it("incrementa tier da armadura e aumenta DEF", () => {
    const p = createProgress();
    p.equipped.armor = "chain_mail";
    p.equipped.armorTier = 0;
    p.gold = 50;
    const stats = mkStats(4, 3);
    const { log } = mkLog();
    forgeUpgrade(p, "armor", stats, log);
    expect(p.equipped.armorTier).toBe(1);
    expect(stats.defense).toBeGreaterThan(3);
  });

  it("retorna false se não pode fazer upgrade", () => {
    const p = createProgress();
    p.gold = 0;
    const stats = mkStats();
    const { log } = mkLog();
    expect(forgeUpgrade(p, "melee", stats, log)).toBe(false);
  });
});

// ── findRelicCombo ────────────────────────────────────────────────────────

describe("findRelicCombo", () => {
  it("retorna null sem combo", () => {
    expect(findRelicCombo(["relic_wind_ring", "relic_predator_eye"])).toBeNull();
  });

  it("encontra combo da tabela", () => {
    const [a, b, result] = RELIC_COMBOS[0]!;
    const match = findRelicCombo([a, b, "relic_stone_heart"]);
    expect(match).not.toBeNull();
    expect(match!.result).toBe(result);
  });

  it("retorna null com lista vazia", () => {
    expect(findRelicCombo([])).toBeNull();
  });
});

// ── combineRelics ─────────────────────────────────────────────────────────

describe("combineRelics", () => {
  it("remove 2 relíquias e adiciona resultado", () => {
    const p = createProgress();
    const [a, b, result] = RELIC_COMBOS[0]!;
    p.relics = [a, b];
    const { log } = mkLog();
    combineRelics(p, { relic1: a, relic2: b, result }, log);
    expect(p.relics).not.toContain(a);
    expect(p.relics).not.toContain(b);
    expect(p.relics).toContain(result);
  });

  it("não adiciona se relíquia já possuída", () => {
    const p = createProgress();
    const [a, b, result] = RELIC_COMBOS[0]!;
    p.relics = [a, b, result];
    const { log } = mkLog();
    combineRelics(p, { relic1: a, relic2: b, result }, log);
    expect(p.relics.filter(r => r === result).length).toBe(1);
  });
});

// ── extractEssence ────────────────────────────────────────────────────────

describe("extractEssence", () => {
  it("remove arma e dá essência melee", () => {
    const p = createProgress();
    p.equipped.melee = "sword";
    p.equipped.meleeTier = 1;
    const stats = mkStats(8);
    const { log } = mkLog();
    const ok = extractEssence(p, "melee", stats, log);
    expect(ok).toBe(true);
    expect(p.equipped.melee).toBeNull();
    expect(p.essenceMelee).toBe(1);
    expect(stats.attack).toBeLessThan(8);
  });

  it("remove armadura e dá essência armor", () => {
    const p = createProgress();
    p.equipped.armor = "chain_mail";
    p.equipped.armorTier = 0;
    const stats = mkStats(4, 4);
    const { log } = mkLog();
    extractEssence(p, "armor", stats, log);
    expect(p.equipped.armor).toBeNull();
    expect(p.essenceArmor).toBe(1);
    expect(stats.defense).toBeLessThan(4);
  });

  it("remove arco e dá essência ranged", () => {
    const p = createProgress();
    p.equipped.ranged = "bow";
    p.equipped.rangedTier = 1;
    const stats = mkStats(8);
    const { log } = mkLog();
    const ok = extractEssence(p, "ranged", stats, log);
    expect(ok).toBe(true);
    expect(p.equipped.ranged).toBeNull();
    expect(p.essenceRanged).toBe(1);
    expect(stats.attack).toBeLessThan(8);
  });

  it("retorna false sem item equipado", () => {
    const p = createProgress();
    const stats = mkStats();
    const { log } = mkLog();
    expect(extractEssence(p, "melee", stats, log)).toBe(false);
  });
});

// ── applyEssence ──────────────────────────────────────────────────────────

describe("applyEssence", () => {
  it("consome essência melee e dá ATK+1", () => {
    const p = createProgress();
    p.equipped.melee = "dagger";
    p.essenceMelee = 2;
    const stats = mkStats(5);
    const { log } = mkLog();
    const ok = applyEssence(p, "melee", stats, log);
    expect(ok).toBe(true);
    expect(stats.attack).toBe(6);
    expect(p.essenceMelee).toBe(1);
  });

  it("consome essência armor e dá DEF+1", () => {
    const p = createProgress();
    p.equipped.armor = "leather_armor";
    p.essenceArmor = 1;
    const stats = mkStats(4, 2);
    const { log } = mkLog();
    applyEssence(p, "armor", stats, log);
    expect(stats.defense).toBe(3);
    expect(p.essenceArmor).toBe(0);
  });

  it("retorna false sem essência", () => {
    const p = createProgress();
    p.equipped.melee = "sword";
    p.essenceMelee = 0;
    const stats = mkStats();
    const { log } = mkLog();
    expect(applyEssence(p, "melee", stats, log)).toBe(false);
  });

  it("retorna false sem item equipado", () => {
    const p = createProgress();
    p.essenceMelee = 3;
    const stats = mkStats();
    const { log } = mkLog();
    expect(applyEssence(p, "melee", stats, log)).toBe(false);
  });
});
