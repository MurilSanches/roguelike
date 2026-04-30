import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";
import { rollLoot } from "../../entities/loot";

describe("rollLoot", () => {
  it("deterministica para mesmo seed", () => {
    expect(rollLoot("goblin", mulberry32(42))).toBe(rollLoot("goblin", mulberry32(42)));
    expect(rollLoot("troll",  mulberry32(7))).toBe(rollLoot("troll",  mulberry32(7)));
  });

  it("goblin so dropa pocoes simples ou null", () => {
    for (let s = 0; s < 100; s++) {
      const r = rollLoot("goblin", mulberry32(s));
      expect(r === null || r === "potion_hp" || r === "potion_agility").toBe(true);
    }
  });

  it("orc pode dropar sword", () => {
    const drops = new Set<string | null>();
    for (let s = 0; s < 200; s++) drops.add(rollLoot("orc", mulberry32(s)));
    expect(drops.has("sword")).toBe(true);
  });

  it("skeleton pode dropar dagger", () => {
    const drops = new Set<string | null>();
    for (let s = 0; s < 200; s++) drops.add(rollLoot("skeleton", mulberry32(s)));
    expect(drops.has("dagger")).toBe(true);
  });

  it("troll pode dropar armor", () => {
    const drops = new Set<string | null>();
    for (let s = 0; s < 200; s++) drops.add(rollLoot("troll", mulberry32(s)));
    expect(drops.has("leather_armor") || drops.has("chain_mail")).toBe(true);
  });

  it("retorna null com frequencia esperada para goblin (~80%)", () => {
    let nullCount = 0;
    const N = 1000;
    for (let s = 0; s < N; s++) if (rollLoot("goblin", mulberry32(s)) === null) nullCount++;
    expect(nullCount / N).toBeGreaterThan(0.70);
    expect(nullCount / N).toBeLessThan(0.90);
  });
});
