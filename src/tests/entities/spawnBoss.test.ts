import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";
import { generateDungeon } from "../../world/DungeonGenerator";
import { bossRoomIndex, spawnBoss } from "../../entities/spawnBoss";

const makeFloor = (seed: number) =>
  generateDungeon({ width: 60, height: 36 }, mulberry32(seed));

describe("spawnBoss", () => {
  it("retorna null em andares não-boss", () => {
    const floor = makeFloor(1);
    expect(spawnBoss(floor, 1, mulberry32(1))).toBeNull();
    expect(spawnBoss(floor, 3, mulberry32(1))).toBeNull();
    expect(spawnBoss(floor, 7, mulberry32(1))).toBeNull();
    expect(spawnBoss(floor, 11, mulberry32(1))).toBeNull();
  });

  it("retorna Lich no andar 5", () => {
    const floor = makeFloor(5);
    const boss = spawnBoss(floor, 5, mulberry32(5));
    expect(boss).not.toBeNull();
    expect(boss!.kind).toBe("lich");
  });

  it("retorna Dragon no andar 10", () => {
    const floor = makeFloor(10);
    const boss = spawnBoss(floor, 10, mulberry32(10));
    expect(boss).not.toBeNull();
    expect(boss!.kind).toBe("dragon");
  });

  it("retorna Lich no andar 15", () => {
    const floor = makeFloor(15);
    const boss = spawnBoss(floor, 15, mulberry32(15));
    expect(boss!.kind).toBe("lich");
  });

  it("retorna Dragon no andar 20", () => {
    const floor = makeFloor(20);
    const boss = spawnBoss(floor, 20, mulberry32(20));
    expect(boss!.kind).toBe("dragon");
  });

  it("boss spawna em posição walkable", () => {
    const floor = makeFloor(5);
    const boss = spawnBoss(floor, 5, mulberry32(5));
    expect(boss).not.toBeNull();
    expect(floor.isWalkable(boss!.gridPos.x, boss!.gridPos.y)).toBe(true);
  });

  it("boss não spawna na entrada", () => {
    const floor = makeFloor(5);
    const boss = spawnBoss(floor, 5, mulberry32(5));
    expect(boss).not.toBeNull();
    const atEntrance =
      boss!.gridPos.x === floor.entrance.x && boss!.gridPos.y === floor.entrance.y;
    expect(atEntrance).toBe(false);
  });

  it("boss começa na fase 1 com specialCooldown 0", () => {
    const floor = makeFloor(5);
    const boss = spawnBoss(floor, 5, mulberry32(5));
    expect(boss!.phase).toBe(1);
    expect(boss!.specialCooldown).toBe(0);
  });
});

describe("bossRoomIndex", () => {
  it("retorna índice válido", () => {
    const floor = makeFloor(1);
    const idx = bossRoomIndex(floor);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(idx).toBeLessThan(floor.rooms.length);
  });

  it("sala boss não contém a entrada", () => {
    const floor = makeFloor(1);
    const idx = bossRoomIndex(floor);
    const room = floor.rooms[idx]!;
    const containsEntrance =
      floor.entrance.x >= room.x && floor.entrance.x < room.x + room.w &&
      floor.entrance.y >= room.y && floor.entrance.y < room.y + room.h;
    expect(containsEntrance).toBe(false);
  });
});
