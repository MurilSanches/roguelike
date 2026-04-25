import { describe, expect, it } from "vitest";
import { cloneStats, healStats, isDead, type Stats } from "../../entities/Stats";

const make = (over: Partial<Stats> = {}): Stats => ({
  hp: 10,
  maxHp: 10,
  attack: 3,
  defense: 1,
  ...over,
});

describe("Stats", () => {
  describe("isDead", () => {
    it("retorna false quando hp > 0", () => {
      expect(isDead(make({ hp: 1 }))).toBe(false);
    });
    it("retorna true quando hp === 0", () => {
      expect(isDead(make({ hp: 0 }))).toBe(true);
    });
    it("retorna true quando hp < 0 (overkill)", () => {
      expect(isDead(make({ hp: -5 }))).toBe(true);
    });
  });

  describe("healStats", () => {
    it("recupera ate amount e retorna quanto curou", () => {
      const s = make({ hp: 4, maxHp: 10 });
      const healed = healStats(s, 3);
      expect(s.hp).toBe(7);
      expect(healed).toBe(3);
    });
    it("nao excede maxHp", () => {
      const s = make({ hp: 8, maxHp: 10 });
      const healed = healStats(s, 50);
      expect(s.hp).toBe(10);
      expect(healed).toBe(2);
    });
    it("ignora amount negativo (retorna 0)", () => {
      const s = make({ hp: 5 });
      const healed = healStats(s, -3);
      expect(s.hp).toBe(5);
      expect(healed).toBe(0);
    });
  });

  describe("cloneStats", () => {
    it("cria copia independente", () => {
      const a = make();
      const b = cloneStats(a);
      b.hp = 1;
      expect(a.hp).toBe(10);
      expect(b.hp).toBe(1);
    });
  });
});
