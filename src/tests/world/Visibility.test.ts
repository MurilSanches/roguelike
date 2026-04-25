import { describe, expect, it } from "vitest";
import { SIGHT_RADIUS, VIS, VisibilityMap } from "../../world/Visibility";

const noWalls = () => false;

describe("VisibilityMap", () => {
  it("origem e sempre VISIBLE", () => {
    const v = new VisibilityMap(20, 20);
    v.computeFov(10, 10, SIGHT_RADIUS, noWalls);
    expect(v.get(10, 10)).toBe(VIS.VISIBLE);
  });

  it("tiles dentro do raio ficam VISIBLE (campo aberto)", () => {
    const v = new VisibilityMap(40, 40);
    v.computeFov(20, 20, 5, noWalls);
    expect(v.get(20, 18)).toBe(VIS.VISIBLE);
    expect(v.get(23, 20)).toBe(VIS.VISIBLE);
  });

  it("tiles fora do raio ficam HIDDEN", () => {
    const v = new VisibilityMap(40, 40);
    v.computeFov(5, 5, 3, noWalls);
    expect(v.get(5, 15)).toBe(VIS.HIDDEN);
  });

  it("tile atras de parede fica HIDDEN", () => {
    const v = new VisibilityMap(20, 20);
    // parede na linha y=8, bloqueando visao para y>8
    v.computeFov(10, 10, 7, (x, y) => y === 8 && x >= 8 && x <= 12);
    expect(v.get(10, 5)).toBe(VIS.HIDDEN);
  });

  it("tiles explorados ficam EXPLORED apos mover", () => {
    const v = new VisibilityMap(40, 40);
    v.computeFov(10, 10, 5, noWalls);
    expect(v.get(10, 12)).toBe(VIS.VISIBLE);
    v.computeFov(20, 10, 5, noWalls); // move para longe
    expect(v.get(10, 12)).toBe(VIS.EXPLORED);
  });

  it("tiles nunca vistos ficam HIDDEN", () => {
    const v = new VisibilityMap(40, 40);
    v.computeFov(5, 5, 3, noWalls);
    expect(v.get(35, 35)).toBe(VIS.HIDDEN);
  });

  it("out-of-bounds retorna HIDDEN", () => {
    const v = new VisibilityMap(10, 10);
    expect(v.get(-1, 5)).toBe(VIS.HIDDEN);
    expect(v.get(10, 5)).toBe(VIS.HIDDEN);
    expect(v.get(5, 100)).toBe(VIS.HIDDEN);
  });
});
