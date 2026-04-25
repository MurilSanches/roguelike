import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";
import { generateDungeon } from "../../world/DungeonGenerator";
import { spawnEnemies } from "../../entities/spawnEnemies";

const gen = (seed: number) =>
  generateDungeon({ width: 60, height: 36 }, mulberry32(seed));

describe("spawnEnemies", () => {
  it("nao spawna no quarto inicial (indice 0 por default)", () => {
    const floor = gen(42);
    const enemies = spawnEnemies(floor, mulberry32(1), {
      minPerRoom: 2,
      maxPerRoom: 2,
    });
    const room0 = floor.rooms[0]!;
    for (const e of enemies) {
      const inRoom0 =
        e.gridPos.x >= room0.x &&
        e.gridPos.x < room0.x + room0.w &&
        e.gridPos.y >= room0.y &&
        e.gridPos.y < room0.y + room0.h;
      expect(inRoom0).toBe(false);
    }
  });

  it("todos os inimigos estao em tiles walkable", () => {
    const floor = gen(1337);
    const enemies = spawnEnemies(floor, mulberry32(7));
    for (const e of enemies) {
      expect(floor.isWalkable(e.gridPos.x, e.gridPos.y)).toBe(true);
    }
  });

  it("nao spawna sobre entrance ou exit", () => {
    const floor = gen(9999);
    const enemies = spawnEnemies(floor, mulberry32(3), {
      minPerRoom: 3,
      maxPerRoom: 3,
    });
    for (const e of enemies) {
      expect(e.gridPos).not.toEqual(floor.entrance);
      expect(e.gridPos).not.toEqual(floor.exit);
    }
  });

  it("nao spawna dois inimigos na mesma posicao", () => {
    const floor = gen(31415);
    const enemies = spawnEnemies(floor, mulberry32(5), {
      minPerRoom: 3,
      maxPerRoom: 3,
    });
    const keys = enemies.map((e) => `${e.gridPos.x},${e.gridPos.y}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("deterministica para mesmo seed", () => {
    const floor = gen(42);
    const a = spawnEnemies(floor, mulberry32(10));
    const b = spawnEnemies(floor, mulberry32(10));
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i++) {
      expect(a[i]!.gridPos).toEqual(b[i]!.gridPos);
    }
  });

  it("minPerRoom 0 pode retornar zero inimigos em algumas seeds", () => {
    const floor = gen(1);
    const enemies = spawnEnemies(floor, mulberry32(0), {
      minPerRoom: 0,
      maxPerRoom: 0,
    });
    expect(enemies.length).toBe(0);
  });

  it("respeita skipRoomIndices customizado", () => {
    const floor = gen(42);
    const skip = [0, 1];
    const enemies = spawnEnemies(floor, mulberry32(2), {
      minPerRoom: 2,
      maxPerRoom: 2,
      skipRoomIndices: skip,
    });
    for (const e of enemies) {
      for (const idx of skip) {
        const r = floor.rooms[idx]!;
        const inside =
          e.gridPos.x >= r.x &&
          e.gridPos.x < r.x + r.w &&
          e.gridPos.y >= r.y &&
          e.gridPos.y < r.y + r.h;
        expect(inside).toBe(false);
      }
    }
  });
});
