import { beforeEach, describe, expect, it } from "vitest";
import { HighScoreManager, type ScoreStorage } from "../../ui/HighScoreManager";

const makeStorage = (): ScoreStorage => {
  const store = new Map<string, string>();
  return {
    getItem:    (k) => store.get(k) ?? null,
    setItem:    (k, v) => { store.set(k, v); },
    removeItem: (k) => { store.delete(k); },
  };
};

describe("HighScoreManager", () => {
  let mgr: HighScoreManager;
  beforeEach(() => { mgr = new HighScoreManager(makeStorage()); });

  it("começa com lista vazia", () => {
    expect(mgr.load()).toEqual([]);
  });

  it("salva e recupera um score", () => {
    mgr.submit({ depth: 5, kills: 10, turns: 100, level: 3, seed: 42 });
    const s = mgr.load();
    expect(s.length).toBe(1);
    expect(s[0]!.depth).toBe(5);
    expect(s[0]!.kills).toBe(10);
  });

  it("retorna rank 1 para o melhor score", () => {
    mgr.submit({ depth: 3, kills: 5, turns: 50, level: 2, seed: 1 });
    const { rank } = mgr.submit({ depth: 10, kills: 20, turns: 200, level: 5, seed: 2 });
    expect(rank).toBe(1);
  });

  it("ordena por depth desc e kills como desempate", () => {
    mgr.submit({ depth: 3, kills: 20, turns: 50,  level: 2, seed: 1 });
    mgr.submit({ depth: 5, kills: 5,  turns: 80,  level: 3, seed: 2 });
    mgr.submit({ depth: 3, kills: 10, turns: 60,  level: 2, seed: 3 });
    const s = mgr.load();
    expect(s[0]!.depth).toBe(5);
    expect(s[1]!.kills).toBe(20);
    expect(s[2]!.kills).toBe(10);
  });

  it("limita a 10 entradas no total", () => {
    for (let i = 0; i < 15; i++) {
      mgr.submit({ depth: i, kills: 0, turns: 0, level: 1, seed: i });
    }
    expect(mgr.load().length).toBe(10);
  });

  it("guarda apenas os 10 melhores (maior depth)", () => {
    for (let i = 0; i < 15; i++) {
      mgr.submit({ depth: i, kills: 0, turns: 0, level: 1, seed: i });
    }
    const s = mgr.load();
    expect(s[0]!.depth).toBe(14);
    expect(s[9]!.depth).toBe(5);
  });

  it("clear remove todos os scores", () => {
    mgr.submit({ depth: 5, kills: 10, turns: 100, level: 3, seed: 42 });
    mgr.clear();
    expect(mgr.load()).toEqual([]);
  });

  it("retorna lista vazia com JSON corrompido", () => {
    const store = makeStorage();
    store.setItem("roguelike_hs", "not-json");
    const m = new HighScoreManager(store);
    expect(m.load()).toEqual([]);
  });

  it("score inclui campo date não vazio", () => {
    mgr.submit({ depth: 1, kills: 0, turns: 10, level: 1, seed: 0 });
    expect(mgr.load()[0]!.date.length).toBeGreaterThan(0);
  });
});
