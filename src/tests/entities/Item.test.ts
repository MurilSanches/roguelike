import { describe, expect, it } from "vitest";
import { armorDefBonus, weaponAtkBonus } from "../../entities/Item";

describe("weaponAtkBonus", () => {
  it("null retorna 0", () => expect(weaponAtkBonus(null)).toBe(0));
  it("bow retorna 0", () => expect(weaponAtkBonus("bow")).toBe(0));
  it("dagger retorna 1", () => expect(weaponAtkBonus("dagger")).toBe(1));
  it("sword retorna 2", () => expect(weaponAtkBonus("sword")).toBe(2));
});

describe("armorDefBonus", () => {
  it("null retorna 0", () => expect(armorDefBonus(null)).toBe(0));
  it("leather_armor retorna 1", () => expect(armorDefBonus("leather_armor")).toBe(1));
  it("chain_mail retorna 2", () => expect(armorDefBonus("chain_mail")).toBe(2));
});
