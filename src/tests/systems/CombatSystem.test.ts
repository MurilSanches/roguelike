import { describe, expect, it } from "vitest";
import { Actor } from "../../entities/Actor";
import type { Stats } from "../../entities/Stats";
import { resolveAttack } from "../../systems/CombatSystem";

class TestActor extends Actor {
  constructor(stats: Stats) {
    super({ x: 0, y: 0 }, stats);
  }
  update(): null {
    return null;
  }
}

const mk = (over: Partial<Stats> = {}): Stats => ({
  hp: 10,
  maxHp: 10,
  attack: 3,
  defense: 1,
  ...over,
});

describe("resolveAttack", () => {
  it("calcula dano como attack - defense", () => {
    const a = new TestActor(mk({ attack: 5 }));
    const d = new TestActor(mk({ defense: 2 }));
    const r = resolveAttack(a, d);
    expect(r.dealt).toBe(3);
    expect(d.stats.hp).toBe(7);
  });

  it("garante dano minimo de 1 mesmo com defense maior", () => {
    const a = new TestActor(mk({ attack: 2 }));
    const d = new TestActor(mk({ defense: 10 }));
    const r = resolveAttack(a, d);
    expect(r.dealt).toBe(1);
    expect(d.stats.hp).toBe(9);
  });

  it("marca killed quando hp chega a 0", () => {
    const a = new TestActor(mk({ attack: 10 }));
    const d = new TestActor(mk({ hp: 5, defense: 0 }));
    const r = resolveAttack(a, d);
    expect(r.killed).toBe(true);
    expect(d.stats.hp).toBe(0);
  });

  it("nao permite hp negativo (clampa em 0)", () => {
    const a = new TestActor(mk({ attack: 100 }));
    const d = new TestActor(mk({ hp: 3, defense: 0 }));
    const r = resolveAttack(a, d);
    expect(d.stats.hp).toBe(0);
    expect(r.dealt).toBe(100);
  });

  it("retorna defenderHpBefore e defenderHpAfter corretos", () => {
    const a = new TestActor(mk({ attack: 3 }));
    const d = new TestActor(mk({ hp: 8, defense: 1 }));
    const r = resolveAttack(a, d);
    expect(r.defenderHpBefore).toBe(8);
    expect(r.defenderHpAfter).toBe(6);
  });

  it("ataque em sequencia acumula dano", () => {
    const a = new TestActor(mk({ attack: 3 }));
    const d = new TestActor(mk({ hp: 10, defense: 1 }));
    resolveAttack(a, d);
    resolveAttack(a, d);
    expect(d.stats.hp).toBe(6);
  });

  it("killed e false quando defender sobrevive", () => {
    const a = new TestActor(mk({ attack: 2 }));
    const d = new TestActor(mk({ hp: 10, defense: 0 }));
    const r = resolveAttack(a, d);
    expect(r.killed).toBe(false);
  });

  it("retorna attacker e defender nas references originais", () => {
    const a = new TestActor(mk());
    const d = new TestActor(mk());
    const r = resolveAttack(a, d);
    expect(r.attacker).toBe(a);
    expect(r.defender).toBe(d);
  });
});
