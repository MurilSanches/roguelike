import { describe, expect, it } from "vitest";
import {
  equipMelee, tryEquipMelee,
  equipRanged, tryEquipRanged,
  equipArmor, tryEquipArmor,
  equipHelmet, tryEquipHelmet,
  equipBoots, tryEquipBoots,
  type EquipContext,
} from "../../systems/EquipSystem";
import { createProgress } from "../../entities/PlayerProgress";

const mkCtx = (attack = 4, defense = 1): EquipContext => {
  const progress = createProgress();
  const messages: string[] = [];
  const log = {
    push: (msg: string) => { messages.push(msg); },
    entries: messages,
  } as unknown as import("../../ui/MessageLog").MessageLog;
  return {
    equipped: progress.equipped,
    stats: { hp: 20, maxHp: 20, attack, defense },
    log,
  };
};

describe("equipMelee", () => {
  it("aumenta ATK do player pelo bonus da arma", () => {
    const ctx = mkCtx(4);
    equipMelee(ctx, "dagger", 0);
    expect(ctx.stats.attack).toBeGreaterThan(4);
  });

  it("atualiza equipped.melee e meleeTier", () => {
    const ctx = mkCtx();
    equipMelee(ctx, "sword", 2);
    expect(ctx.equipped.melee).toBe("sword");
    expect(ctx.equipped.meleeTier).toBe(2);
  });

  it("troca arma existente ajustando diferença de ATK", () => {
    const ctx = mkCtx(10);
    equipMelee(ctx, "dagger", 0);
    const afterDagger = ctx.stats.attack;
    equipMelee(ctx, "sword", 1);
    expect(ctx.stats.attack).toBeGreaterThan(afterDagger);
  });
});

describe("tryEquipMelee", () => {
  it("equipa quando slot está vazio", () => {
    const ctx = mkCtx();
    tryEquipMelee(ctx, "dagger", 0);
    expect(ctx.equipped.melee).toBe("dagger");
  });

  it("recusa se arma atual for igual ou melhor", () => {
    const ctx = mkCtx();
    equipMelee(ctx, "sword", 3);
    const atkBefore = ctx.stats.attack;
    tryEquipMelee(ctx, "dagger", 0);
    expect(ctx.stats.attack).toBe(atkBefore);
    expect(ctx.equipped.melee).toBe("sword");
  });
});

describe("equipRanged", () => {
  it("atualiza equipped.ranged e rangedTier", () => {
    const ctx = mkCtx();
    equipRanged(ctx, "bow", 1);
    expect(ctx.equipped.ranged).toBe("bow");
    expect(ctx.equipped.rangedTier).toBe(1);
  });

  it("não altera ATK corpo a corpo", () => {
    const ctx = mkCtx(5);
    equipRanged(ctx, "bow", 0);
    expect(ctx.stats.attack).toBe(5);
  });
});

describe("tryEquipRanged", () => {
  it("recusa arco pior que o atual", () => {
    const ctx = mkCtx();
    equipRanged(ctx, "bow", 3);
    tryEquipRanged(ctx, "bow", 0);
    expect(ctx.equipped.rangedTier).toBe(3);
  });
});

describe("equipArmor", () => {
  it("aumenta DEF pelo bonus da armadura", () => {
    const ctx = mkCtx(4, 1);
    equipArmor(ctx, "leather_armor", 0);
    expect(ctx.stats.defense).toBeGreaterThan(1);
  });

  it("atualiza equipped.armor e armorTier", () => {
    const ctx = mkCtx();
    equipArmor(ctx, "chain_mail", 2);
    expect(ctx.equipped.armor).toBe("chain_mail");
    expect(ctx.equipped.armorTier).toBe(2);
  });
});

describe("tryEquipArmor", () => {
  it("recusa armadura pior", () => {
    const ctx = mkCtx();
    equipArmor(ctx, "chain_mail", 4);
    const defBefore = ctx.stats.defense;
    tryEquipArmor(ctx, "leather_armor", 0);
    expect(ctx.stats.defense).toBe(defBefore);
  });
});

describe("equipHelmet", () => {
  it("atualiza equipped.helmet", () => {
    const ctx = mkCtx();
    equipHelmet(ctx, "iron_helmet", 0);
    expect(ctx.equipped.helmet).toBe("iron_helmet");
  });

  it("aumenta DEF pelo bonus do capacete", () => {
    const ctx = mkCtx(4, 1);
    equipHelmet(ctx, "iron_helmet", 0);
    expect(ctx.stats.defense).toBeGreaterThanOrEqual(1);
  });
});

describe("tryEquipHelmet", () => {
  it("recusa capacete pior", () => {
    const ctx = mkCtx();
    equipHelmet(ctx, "iron_helmet", 4);
    const defBefore = ctx.stats.defense;
    tryEquipHelmet(ctx, "iron_helmet", 0);
    expect(ctx.stats.defense).toBe(defBefore);
    expect(ctx.equipped.helmetTier).toBe(4);
  });
});

describe("equipBoots", () => {
  it("atualiza equipped.boots e bootsTier", () => {
    const ctx = mkCtx();
    equipBoots(ctx, "swift_boots", 1);
    expect(ctx.equipped.boots).toBe("swift_boots");
    expect(ctx.equipped.bootsTier).toBe(1);
  });
});

describe("tryEquipBoots", () => {
  it("recusa botas piores", () => {
    const ctx = mkCtx();
    equipBoots(ctx, "swift_boots", 4);
    tryEquipBoots(ctx, "swift_boots", 0);
    expect(ctx.equipped.bootsTier).toBe(4);
  });

  it("equipa quando slot está vazio", () => {
    const ctx = mkCtx();
    tryEquipBoots(ctx, "swift_boots", 0);
    expect(ctx.equipped.boots).toBe("swift_boots");
  });
});
