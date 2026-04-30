import { describe, expect, it } from "vitest";
import { armorDefBonus, bootsRollReduction, helmetCritReduction, helmetDefBonus, isPotionKind, itemDisplayName, makeItem, potionSizeLabel, rangedAtkBonus, weaponAtkBonus } from "../../entities/Item";

describe("weaponAtkBonus", () => {
  it("null retorna 0", () => expect(weaponAtkBonus(null)).toBe(0));
  it("bow retorna 0", () => expect(weaponAtkBonus("bow")).toBe(0));
  it("dagger retorna 1", () => expect(weaponAtkBonus("dagger")).toBe(1));
  it("sword retorna 2", () => expect(weaponAtkBonus("sword")).toBe(2));
});

describe("rangedAtkBonus", () => {
  it("arco escala por tier", () => {
    expect(rangedAtkBonus(null)).toBe(0);
    expect(rangedAtkBonus("bow")).toBe(2);
    expect(rangedAtkBonus("bow", 3)).toBe(5);
  });
});

describe("armorDefBonus", () => {
  it("null retorna 0", () => expect(armorDefBonus(null)).toBe(0));
  it("leather_armor retorna 1", () => expect(armorDefBonus("leather_armor")).toBe(1));
  it("chain_mail retorna 2", () => expect(armorDefBonus("chain_mail")).toBe(2));
});

describe("helmet bonuses", () => {
  it("capacete soma defesa por tier", () => {
    expect(helmetDefBonus(null)).toBe(0);
    expect(helmetDefBonus("iron_helmet")).toBe(1);
    expect(helmetDefBonus("iron_helmet", 2)).toBe(3);
  });

  it("capacete reduz chance de critico por tier", () => {
    expect(helmetCritReduction(null)).toBe(0);
    expect(helmetCritReduction("iron_helmet")).toBeCloseTo(0.04);
    expect(helmetCritReduction("iron_helmet", 2)).toBeCloseTo(0.08);
  });
});

describe("bootsRollReduction", () => {
  it("botas reduzem cooldown de roll por tier", () => {
    expect(bootsRollReduction(null)).toBe(0);
    expect(bootsRollReduction("swift_boots")).toBe(1);
    expect(bootsRollReduction("swift_boots", 2)).toBe(2);
  });
});

describe("potion doses", () => {
  it("makeItem guarda quantidade de doses", () => {
    expect(makeItem(1, 2, "potion_hp", 0, 3).quantity).toBe(3);
  });

  it("identifica tipos de pocao e rotulos P/M/G", () => {
    expect(isPotionKind("potion_agility")).toBe(true);
    expect(isPotionKind("sword")).toBe(false);
    expect(potionSizeLabel(1)).toBe("P");
    expect(potionSizeLabel(2)).toBe("M");
    expect(potionSizeLabel(3)).toBe("G");
  });

  it("display de pocao inclui tamanho/doses", () => {
    expect(itemDisplayName("potion_shield", 0, 2)).toContain("x2");
  });
});
