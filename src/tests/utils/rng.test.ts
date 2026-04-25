import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";

describe("mulberry32", () => {
  it("produz sequencia identica para mesma seed (determinismo)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it("produz sequencias diferentes para seeds diferentes", () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).not.toEqual(seqB);
  });

  it("next() retorna valores em [0, 1)", () => {
    const rng = mulberry32(12345);
    for (let i = 0; i < 1000; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("int(min, max) retorna valor em [min, max)", () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 500; i++) {
      const v = rng.int(5, 10);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThan(10);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it("int aceita range com inicio negativo", () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 200; i++) {
      const v = rng.int(-3, 3);
      expect(v).toBeGreaterThanOrEqual(-3);
      expect(v).toBeLessThan(3);
    }
  });

  it("pick retorna sempre um item do array", () => {
    const rng = mulberry32(31);
    const items = ["a", "b", "c", "d"] as const;
    for (let i = 0; i < 100; i++) {
      expect(items).toContain(rng.pick(items));
    }
  });

  it("pick e deterministico dada seed fixa", () => {
    const items = [10, 20, 30, 40, 50];
    const a = mulberry32(123);
    const b = mulberry32(123);
    const picksA = Array.from({ length: 30 }, () => a.pick(items));
    const picksB = Array.from({ length: 30 }, () => b.pick(items));
    expect(picksA).toEqual(picksB);
  });

  it("seed 0 funciona (edge case)", () => {
    const rng = mulberry32(0);
    const v = rng.next();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  });
});
