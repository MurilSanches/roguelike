import { describe, expect, it } from "vitest";
import {
  equipmentScore,
  currentEquipmentScore,
  equipmentLabel,
  currentEquipmentLabel,
} from "../../systems/EquipmentRating";
import type { Equipped } from "../../entities/PlayerProgress";

const emptyEquipped = (): Equipped => ({
  melee: null, ranged: null, armor: null, helmet: null, boots: null,
  meleeTier: 0, rangedTier: 0, armorTier: 0, helmetTier: 0, bootsTier: 0,
});

describe("equipmentScore", () => {
  it("retorna bonus de ATK para melee tier 0", () => {
    expect(equipmentScore("dagger", 0)).toBeGreaterThan(0);
  });

  it("retorna bonus de ATK para sword tier 2", () => {
    expect(equipmentScore("sword", 2)).toBeGreaterThan(equipmentScore("sword", 0));
  });

  it("retorna bonus de ATK ranged para bow", () => {
    expect(equipmentScore("bow", 0)).toBeGreaterThan(0);
  });

  it("retorna bonus de DEF para leather_armor", () => {
    expect(equipmentScore("leather_armor", 0)).toBeGreaterThan(0);
  });

  it("retorna bonus de DEF para chain_mail", () => {
    expect(equipmentScore("chain_mail", 1)).toBeGreaterThan(equipmentScore("chain_mail", 0));
  });

  it("retorna bonus combinado DEF+crit para capacete", () => {
    expect(equipmentScore("iron_helmet", 0)).toBeGreaterThan(0);
  });

  it("retorna bonus de roll para botas", () => {
    expect(equipmentScore("swift_boots", 0)).toBeGreaterThanOrEqual(0);
  });

  it("retorna 0 para item desconhecido (poção)", () => {
    expect(equipmentScore("potion_hp", 0)).toBe(0);
  });
});

describe("currentEquipmentScore", () => {
  it("retorna 0 quando slot vazio", () => {
    expect(currentEquipmentScore("dagger", emptyEquipped())).toBe(0);
  });

  it("retorna score do item equipado", () => {
    const equipped = { ...emptyEquipped(), melee: "dagger" as const, meleeTier: 1 };
    expect(currentEquipmentScore("dagger", equipped)).toBeGreaterThan(0);
  });

  it("retorna score para armadura equipada", () => {
    const equipped = { ...emptyEquipped(), armor: "leather_armor" as const, armorTier: 0 };
    expect(currentEquipmentScore("leather_armor", equipped)).toBeGreaterThan(0);
  });
});

describe("equipmentLabel", () => {
  it("inclui nome e bonus ATK para melee", () => {
    const label = equipmentLabel("dagger", 0);
    expect(label).toContain("ATK");
  });

  it("inclui 'ATK ranged' para bow", () => {
    const label = equipmentLabel("bow", 0);
    expect(label).toContain("ATK ranged");
  });

  it("inclui 'DEF' para armadura", () => {
    const label = equipmentLabel("leather_armor", 0);
    expect(label).toContain("DEF");
  });

  it("inclui 'DEF' e 'crit' para capacete", () => {
    const label = equipmentLabel("iron_helmet", 0);
    expect(label).toContain("DEF");
    expect(label).toContain("crit");
  });

  it("inclui 'roll' para botas", () => {
    const label = equipmentLabel("swift_boots", 0);
    expect(label).toContain("roll");
  });

  it("tier mais alto resulta em label com valor maior", () => {
    const low = equipmentLabel("sword", 0);
    const high = equipmentLabel("sword", 3);
    expect(high).not.toBe(low);
  });
});

describe("currentEquipmentLabel", () => {
  it("retorna (vazio) quando slot vazio", () => {
    expect(currentEquipmentLabel("dagger", emptyEquipped())).toBe("(vazio)");
    expect(currentEquipmentLabel("bow", emptyEquipped())).toBe("(vazio)");
    expect(currentEquipmentLabel("leather_armor", emptyEquipped())).toBe("(vazio)");
    expect(currentEquipmentLabel("iron_helmet", emptyEquipped())).toBe("(vazio)");
    expect(currentEquipmentLabel("swift_boots", emptyEquipped())).toBe("(vazio)");
  });

  it("retorna label do item equipado para melee", () => {
    const equipped = { ...emptyEquipped(), melee: "sword" as const, meleeTier: 0 };
    const label = currentEquipmentLabel("dagger", equipped);
    expect(label).toContain("ATK");
    expect(label).not.toBe("(vazio)");
  });

  it("retorna label do arco equipado", () => {
    const equipped = { ...emptyEquipped(), ranged: "bow" as const, rangedTier: 1 };
    const label = currentEquipmentLabel("bow", equipped);
    expect(label).toContain("ATK ranged");
  });
});
