import { describe, it, expect } from "vitest";
import { generateShopItems, SHOP_PRICES } from "../../entities/Shop";
import { mulberry32 } from "../../utils/rng";

describe("generateShopItems", () => {
  it("retorna exatamente 3 items", () => {
    const items = generateShopItems(mulberry32(12345));
    expect(items.length).toBe(3);
  });

  it("cada item tem preco positivo", () => {
    const items = generateShopItems(mulberry32(99999));
    for (const item of items) expect(item.price).toBeGreaterThan(0);
  });

  it("precos batem com SHOP_PRICES vezes quantidade", () => {
    const items = generateShopItems(mulberry32(777));
    for (const item of items) {
      expect(item.price).toBe(Math.round(SHOP_PRICES[item.kind] * (1 + item.tier * 0.5)) * item.quantity);
    }
  });

  it("consumiveis podem vir em pilhas de 2 a 3 unidades", () => {
    const stackable = new Set(["potion_hp", "potion_fury", "potion_tank", "potion_shield", "potion_agility", "arrow_fire", "arrow_poison"]);
    for (let s = 0; s < 80; s++) {
      const items = generateShopItems(mulberry32(s));
      for (const item of items) {
        if (stackable.has(item.kind)) {
          expect(item.quantity).toBeGreaterThanOrEqual(1);
          expect(item.quantity).toBeLessThanOrEqual(3);
        } else {
          expect(item.quantity).toBe(1);
        }
      }
    }
  });

  it("nao repete itens nao-pocao", () => {
    for (let s = 0; s < 50; s++) {
      const items = generateShopItems(mulberry32(s));
      const nonPotion = items.filter(i => i.kind !== "potion_hp").map(i => i.kind);
      expect(new Set(nonPotion).size).toBe(nonPotion.length);
    }
  });

  it("items sao de tipos validos", () => {
    const valid = new Set(["potion_hp", "potion_fury", "potion_tank", "potion_shield", "potion_agility", "arrow_fire", "arrow_poison", "dagger", "bow", "sword", "leather_armor", "chain_mail", "iron_helmet", "swift_boots"]);
    const items = generateShopItems(mulberry32(42));
    for (const item of items) expect(valid.has(item.kind)).toBe(true);
  });

  it("SHOP_PRICES cobre todos os ItemKinds", () => {
    const kinds = ["potion_hp", "potion_fury", "potion_tank", "potion_shield", "potion_agility", "arrow_fire", "arrow_poison", "bow", "dagger", "sword", "leather_armor", "chain_mail", "iron_helmet", "swift_boots"] as const;
    for (const k of kinds) expect(SHOP_PRICES[k]).toBeGreaterThan(0);
  });
});
