import { describe, expect, it } from "vitest";
import { Floor } from "../../world/Floor";
import { Tile } from "../../world/Tile";

const makeFloor = (width = 5, height = 5): Floor => {
  const tiles = new Uint8Array(width * height);
  tiles.fill(Tile.FLOOR);
  return new Floor({
    width,
    height,
    tiles,
    rooms: [],
    entrance: { x: 0, y: 0 },
    exit: { x: width - 1, y: height - 1 },
  });
};

describe("Floor", () => {
  describe("constructor", () => {
    it("aceita tiles com length = width*height", () => {
      expect(() => makeFloor(3, 4)).not.toThrow();
    });

    it("rejeita tiles com length errado", () => {
      expect(
        () =>
          new Floor({
            width: 3,
            height: 3,
            tiles: new Uint8Array(8),
            rooms: [],
            entrance: { x: 0, y: 0 },
            exit: { x: 0, y: 0 },
          }),
      ).toThrow(/length/);
    });
  });

  describe("inBounds", () => {
    const floor = makeFloor(5, 5);

    it("aceita coordenadas dentro", () => {
      expect(floor.inBounds(0, 0)).toBe(true);
      expect(floor.inBounds(4, 4)).toBe(true);
    });

    it("rejeita negativas", () => {
      expect(floor.inBounds(-1, 0)).toBe(false);
      expect(floor.inBounds(0, -1)).toBe(false);
    });

    it("rejeita iguais ou acima do tamanho", () => {
      expect(floor.inBounds(5, 0)).toBe(false);
      expect(floor.inBounds(0, 5)).toBe(false);
    });
  });

  describe("getTile / setTile", () => {
    it("set seguido de get retorna mesmo valor", () => {
      const floor = makeFloor();
      floor.setTile(2, 3, Tile.EXIT);
      expect(floor.getTile(2, 3)).toBe(Tile.EXIT);
    });

    it("getTile fora dos limites retorna WALL", () => {
      const floor = makeFloor();
      expect(floor.getTile(-1, 0)).toBe(Tile.WALL);
      expect(floor.getTile(0, 99)).toBe(Tile.WALL);
    });

    it("setTile fora dos limites e no-op (nao throws)", () => {
      const floor = makeFloor();
      expect(() => floor.setTile(-1, 0, Tile.FLOOR)).not.toThrow();
      expect(() => floor.setTile(99, 99, Tile.FLOOR)).not.toThrow();
    });
  });

  describe("isWalkable", () => {
    it("FLOOR e walkable", () => {
      const floor = makeFloor();
      expect(floor.isWalkable(0, 0)).toBe(true);
    });

    it("WALL nao e walkable", () => {
      const floor = makeFloor();
      floor.setTile(2, 2, Tile.WALL);
      expect(floor.isWalkable(2, 2)).toBe(false);
    });

    it("EXIT e walkable", () => {
      const floor = makeFloor();
      floor.setTile(1, 1, Tile.EXIT);
      expect(floor.isWalkable(1, 1)).toBe(true);
    });

    it("fora dos limites nao e walkable", () => {
      const floor = makeFloor();
      expect(floor.isWalkable(-1, -1)).toBe(false);
    });
  });
});
