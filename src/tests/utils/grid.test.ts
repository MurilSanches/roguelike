import { describe, it, expect } from "vitest";
import { bresenhamLine } from "../../utils/grid";

describe("bresenhamLine", () => {
  it("linha horizontal leste", () => {
    const pts = bresenhamLine(0, 0, 3, 0);
    expect(pts).toEqual([{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }]);
  });

  it("linha horizontal oeste", () => {
    const pts = bresenhamLine(3, 0, 0, 0);
    expect(pts).toEqual([{ x: 2, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }]);
  });

  it("linha vertical sul", () => {
    const pts = bresenhamLine(0, 0, 0, 2);
    expect(pts).toEqual([{ x: 0, y: 1 }, { x: 0, y: 2 }]);
  });

  it("diagonal 45 graus", () => {
    const pts = bresenhamLine(0, 0, 2, 2);
    expect(pts).toEqual([{ x: 1, y: 1 }, { x: 2, y: 2 }]);
  });

  it("nao inclui o ponto de origem", () => {
    const pts = bresenhamLine(5, 5, 6, 5);
    expect(pts[0]).toEqual({ x: 6, y: 5 });
    expect(pts.length).toBe(1);
  });

  it("inclui o ponto final", () => {
    const pts = bresenhamLine(0, 0, 3, 0);
    expect(pts.at(-1)).toEqual({ x: 3, y: 0 });
  });

  it("ponto a si mesmo retorna vazio", () => {
    expect(bresenhamLine(2, 2, 2, 2)).toEqual([]);
  });

  it("linha longa tem comprimento correto", () => {
    const pts = bresenhamLine(0, 0, 9, 0);
    expect(pts.length).toBe(9);
  });

  it("linha diagonal cobre todas as colunas", () => {
    const pts = bresenhamLine(0, 0, 4, 2);
    const xs = pts.map(p => p.x);
    expect(xs).toContain(4);
    expect(Math.max(...xs)).toBe(4);
  });
});
