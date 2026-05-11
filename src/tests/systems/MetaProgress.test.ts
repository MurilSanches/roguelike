import { describe, it, expect } from "vitest";
import {
  availableKills,
  upgradeCost,
  canBuyUpgrade,
  buyUpgrade,
  addLifetimeKill,
  applyMetaToProgress,
  enemyCooldownBonus,
  canBuyUnlock,
  buyUnlock,
  hasUnlock,
  UNLOCK_COST,
  type MetaData,
} from "../../systems/MetaProgress";
import { createProgress } from "../../entities/PlayerProgress";

function freshMeta(): MetaData {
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

describe("availableKills", () => {
  it("returns lifetimeKills - spentKills", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 200;
    meta.spentKills = 50;
    expect(availableKills(meta)).toBe(150);
  });
});

describe("upgradeCost", () => {
  it("level 0 costs 50", () => {
    expect(upgradeCost(freshMeta(), "hp")).toBe(50);
  });

  it("level 1 costs 120", () => {
    const meta = freshMeta();
    meta.upgrades.hp = 1;
    expect(upgradeCost(meta, "hp")).toBe(120);
  });

  it("at max level returns Infinity", () => {
    const meta = freshMeta();
    meta.upgrades.hp = 5;
    expect(upgradeCost(meta, "hp")).toBe(Infinity);
  });
});

describe("canBuyUpgrade", () => {
  it("false when not enough kills", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 30;
    expect(canBuyUpgrade(meta, "hp")).toBe(false);
  });

  it("true when enough kills", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 50;
    expect(canBuyUpgrade(meta, "hp")).toBe(true);
  });

  it("false when at max level", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 99999;
    meta.upgrades.atk = 3;
    expect(canBuyUpgrade(meta, "atk")).toBe(false);
  });
});

describe("buyUpgrade", () => {
  it("returns false when cannot buy", () => {
    expect(buyUpgrade(freshMeta(), "hp")).toBe(false);
  });

  it("deducts spentKills and increments level", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 100;
    expect(buyUpgrade(meta, "hp")).toBe(true);
    expect(meta.upgrades.hp).toBe(1);
    expect(meta.spentKills).toBe(50);
    expect(availableKills(meta)).toBe(50);
  });

  it("can chain two upgrades", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 200;
    buyUpgrade(meta, "hp");
    expect(buyUpgrade(meta, "hp")).toBe(true);
    expect(meta.upgrades.hp).toBe(2);
    expect(meta.spentKills).toBe(170);
  });
});

describe("addLifetimeKill", () => {
  it("increments lifetimeKills", () => {
    const meta = freshMeta();
    addLifetimeKill(meta);
    addLifetimeKill(meta);
    expect(meta.lifetimeKills).toBe(2);
  });
});

describe("applyMetaToProgress", () => {
  it("adds hp bonus", () => {
    const meta = freshMeta();
    meta.upgrades.hp = 3;
    const prog = createProgress();
    const baseHp = prog.hp;
    applyMetaToProgress(meta, prog);
    expect(prog.hp).toBe(baseHp + 6);
    expect(prog.maxHp).toBe(baseHp + 6);
  });

  it("sets xpMult correctly", () => {
    const meta = freshMeta();
    meta.upgrades.xp_mult = 2;
    const prog = createProgress();
    applyMetaToProgress(meta, prog);
    expect(prog.xpMult).toBeCloseTo(1.2);
  });

  it("sets goldMult correctly", () => {
    const meta = freshMeta();
    meta.upgrades.gold_mult = 1;
    const prog = createProgress();
    applyMetaToProgress(meta, prog);
    expect(prog.goldMult).toBeCloseTo(1.15);
  });

  it("no effect with all zeros", () => {
    const meta = freshMeta();
    const prog = createProgress();
    const before = { hp: prog.hp, atk: prog.attack, def: prog.defense };
    applyMetaToProgress(meta, prog);
    expect(prog.hp).toBe(before.hp);
    expect(prog.attack).toBe(before.atk);
    expect(prog.defense).toBe(before.def);
    expect(prog.xpMult).toBe(1.0);
    expect(prog.goldMult).toBe(1.0);
  });
});

describe("enemyCooldownBonus", () => {
  it("0 when no upgrades", () => {
    expect(enemyCooldownBonus(freshMeta())).toBe(0);
  });

  it("0.2 per level", () => {
    const meta = freshMeta();
    meta.upgrades.enemy_slow = 3;
    expect(enemyCooldownBonus(meta)).toBeCloseTo(0.6);
  });
});

describe("hasUnlock", () => {
  it("false by default", () => {
    expect(hasUnlock(freshMeta(), "unlock_parry")).toBe(false);
  });
});

describe("canBuyUnlock", () => {
  it("false when not enough kills", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 100;
    expect(canBuyUnlock(meta, "unlock_parry")).toBe(false);
  });

  it("true when enough kills", () => {
    const meta = freshMeta();
    meta.lifetimeKills = UNLOCK_COST.unlock_parry;
    expect(canBuyUnlock(meta, "unlock_parry")).toBe(true);
  });

  it("false when already unlocked", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 9999;
    meta.unlocks.unlock_parry = true;
    expect(canBuyUnlock(meta, "unlock_parry")).toBe(false);
  });
});

describe("buyUnlock", () => {
  it("returns false when cannot buy", () => {
    expect(buyUnlock(freshMeta(), "unlock_parry")).toBe(false);
  });

  it("deducts spentKills and sets flag", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 500;
    expect(buyUnlock(meta, "unlock_parry")).toBe(true);
    expect(meta.unlocks.unlock_parry).toBe(true);
    expect(meta.spentKills).toBe(UNLOCK_COST.unlock_parry);
  });

  it("cannot buy the same unlock twice", () => {
    const meta = freshMeta();
    meta.lifetimeKills = 9999;
    buyUnlock(meta, "unlock_relic_shop");
    expect(buyUnlock(meta, "unlock_relic_shop")).toBe(false);
  });
});
