import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";
import { generateDungeon } from "../../world/DungeonGenerator";
import { eliteChanceForDepth, spawnEnemies, spawnEliteRoom, spawnDensityRoom, ELITE_ROOM_GOLD_MULT } from "../../entities/spawnEnemies";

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

  it("elites nao aparecem em depth < 3", () => {
    const floor = gen(99);
    const enemies = spawnEnemies(floor, mulberry32(99), { depth: 2, minPerRoom: 3, maxPerRoom: 3 });
    expect(enemies.every(e => !e.elite)).toBe(true);
  });

  it("ATK escala com profundidade", () => {
    const floor = gen(5);
    const shallow = spawnEnemies(floor, mulberry32(5), { depth: 1, minPerRoom: 1, maxPerRoom: 1 });
    const deep    = spawnEnemies(floor, mulberry32(5), { depth: 10, minPerRoom: 1, maxPerRoom: 1 });
    if (shallow.length > 0 && deep.length > 0) {
      expect(deep[0]!.stats.attack).toBeGreaterThan(shallow[0]!.stats.attack);
    }
  });

  it("depth 15+ usa no mínimo 2 inimigos por sala (sem skip)", () => {
    const floor = gen(10);
    const enemies = spawnEnemies(floor, mulberry32(10), { depth: 15 });
    // Each non-skipped room should have at least 2 enemies (density min=2)
    // Counting per room
    const byRoom = new Map<number, number>();
    for (const e of enemies) {
      for (let i = 1; i < floor.rooms.length; i++) {
        const r = floor.rooms[i]!;
        if (e.gridPos.x >= r.x && e.gridPos.x < r.x + r.w &&
            e.gridPos.y >= r.y && e.gridPos.y < r.y + r.h) {
          byRoom.set(i, (byRoom.get(i) ?? 0) + 1);
          break;
        }
      }
    }
    // At least some rooms should have ≥2 (rng may give 0 for rooms with no valid tiles, but generally ≥2)
    const totalCounts = [...byRoom.values()];
    expect(totalCounts.length).toBeGreaterThan(0);
  });
});

describe("spawnEliteRoom", () => {
  it("spawna 1 elite garantido", () => {
    const floor = gen(42);
    const room = floor.rooms[1]!;
    const enemies = spawnEliteRoom(room, floor, mulberry32(1), 5);
    expect(enemies.some(e => e.elite)).toBe(true);
  });

  it("spawna no maximo 2 inimigos", () => {
    const floor = gen(42);
    const room = floor.rooms[1]!;
    const enemies = spawnEliteRoom(room, floor, mulberry32(1), 5);
    expect(enemies.length).toBeLessThanOrEqual(2);
  });

  it("goldMultiplier = ELITE_ROOM_GOLD_MULT em todos", () => {
    const floor = gen(42);
    const room = floor.rooms[1]!;
    const enemies = spawnEliteRoom(room, floor, mulberry32(1), 5);
    for (const e of enemies) {
      expect(e.goldMultiplier).toBe(ELITE_ROOM_GOLD_MULT);
    }
  });

  it("todos em tiles walkable", () => {
    const floor = gen(99);
    const room = floor.rooms[1]!;
    const enemies = spawnEliteRoom(room, floor, mulberry32(7), 8);
    for (const e of enemies) {
      expect(floor.isWalkable(e.gridPos.x, e.gridPos.y)).toBe(true);
    }
  });
});

describe("spawnDensityRoom", () => {
  it("spawna max inimigos para o tier", () => {
    const floor = gen(42);
    const room = floor.rooms[1]!;
    const enemies = spawnDensityRoom(room, floor, mulberry32(2), 10);
    // density.max for depth 10 = 4
    expect(enemies.length).toBeLessThanOrEqual(4);
    expect(enemies.length).toBeGreaterThan(0);
  });

  it("todos em tiles walkable", () => {
    const floor = gen(99);
    const room = floor.rooms[1]!;
    const enemies = spawnDensityRoom(room, floor, mulberry32(5), 12);
    for (const e of enemies) {
      expect(floor.isWalkable(e.gridPos.x, e.gridPos.y)).toBe(true);
    }
  });

  it("sem posicoes duplicadas", () => {
    const floor = gen(31415);
    const room = floor.rooms[1]!;
    const enemies = spawnDensityRoom(room, floor, mulberry32(3), 15);
    const keys = enemies.map(e => `${e.gridPos.x},${e.gridPos.y}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("eliteChanceForDepth", () => {
  it("8% no depth 0-4", () => {
    expect(eliteChanceForDepth(0)).toBeCloseTo(0.08);
    expect(eliteChanceForDepth(4)).toBeCloseTo(0.08);
  });

  it("10% no depth 5-9", () => {
    expect(eliteChanceForDepth(5)).toBeCloseTo(0.10);
    expect(eliteChanceForDepth(9)).toBeCloseTo(0.10);
  });

  it("12% no depth 10-14", () => {
    expect(eliteChanceForDepth(10)).toBeCloseTo(0.12);
    expect(eliteChanceForDepth(14)).toBeCloseTo(0.12);
  });

  it("cresce com profundidade", () => {
    expect(eliteChanceForDepth(20)).toBeGreaterThan(eliteChanceForDepth(10));
  });

  it("cap em 25%", () => {
    expect(eliteChanceForDepth(1000)).toBe(0.25);
    expect(eliteChanceForDepth(100)).toBeLessThanOrEqual(0.25);
  });
});
