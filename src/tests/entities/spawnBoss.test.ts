import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";
import { generateDungeon } from "../../world/DungeonGenerator";
import { bossRoomIndex, spawnBoss } from "../../entities/spawnBoss";

const makeFloor = (seed: number) =>
  generateDungeon({ width: 60, height: 36 }, mulberry32(seed));

const makeBossFloor = (seed: number) =>
  generateDungeon({ width: 60, height: 36, bossRoom: true }, mulberry32(seed));

describe("spawnBoss", () => {
  it("retorna null em andares não-boss", () => {
    const floor = makeFloor(1);
    expect(spawnBoss(floor, 1, mulberry32(1))).toBeNull();
    expect(spawnBoss(floor, 3, mulberry32(1))).toBeNull();
    expect(spawnBoss(floor, 7, mulberry32(1))).toBeNull();
    expect(spawnBoss(floor, 11, mulberry32(1))).toBeNull();
  });

  it("retorna GoblinKing no andar 5", () => {
    const floor = makeBossFloor(5);
    const boss = spawnBoss(floor, 5, mulberry32(5));
    expect(boss).not.toBeNull();
    expect(boss!.kind).toBe("goblin_king");
  });

  it("retorna GhostKing no andar 10", () => {
    const floor = makeFloor(10);
    const boss = spawnBoss(floor, 10, mulberry32(10));
    expect(boss).not.toBeNull();
    expect(boss!.kind).toBe("ghost_king");
  });

  it("retorna SunWukong no andar 15", () => {
    const floor = makeFloor(15);
    const boss = spawnBoss(floor, 15, mulberry32(15));
    expect(boss!.kind).toBe("sun_wukong");
  });

  it("retorna OrcKing no andar 20", () => {
    const floor = makeFloor(20);
    const boss = spawnBoss(floor, 20, mulberry32(20));
    expect(boss!.kind).toBe("orc_king");
  });

  it("retorna Lich no andar 25", () => {
    const floor = makeFloor(25);
    const boss = spawnBoss(floor, 25, mulberry32(25));
    expect(boss!.kind).toBe("lich");
  });

  it("retorna Jiangshi no andar 30", () => {
    const floor = makeFloor(30);
    const boss = spawnBoss(floor, 30, mulberry32(30));
    expect(boss!.kind).toBe("jiangshi");
  });

  it("retorna TrollKing no andar 35", () => {
    const floor = makeFloor(35);
    const boss = spawnBoss(floor, 35, mulberry32(35));
    expect(boss!.kind).toBe("troll_king");
  });

  it("retorna Dragon no andar 40", () => {
    const floor = makeFloor(40);
    const boss = spawnBoss(floor, 40, mulberry32(40));
    expect(boss!.kind).toBe("dragon");
  });

  it("retorna Kun no andar 45", () => {
    const floor = makeFloor(45);
    const boss = spawnBoss(floor, 45, mulberry32(45));
    expect(boss!.kind).toBe("kun");
  });

  it("ciclo reinicia no andar 50 (GoblinKing)", () => {
    const floor = makeFloor(50);
    const boss = spawnBoss(floor, 50, mulberry32(50));
    expect(boss!.kind).toBe("goblin_king");
  });

  it("boss spawna em posição walkable", () => {
    const floor = makeBossFloor(5);
    const boss = spawnBoss(floor, 5, mulberry32(5));
    expect(boss).not.toBeNull();
    expect(floor.isWalkable(boss!.gridPos.x, boss!.gridPos.y)).toBe(true);
  });

  it("boss não spawna na entrada", () => {
    const floor = makeBossFloor(5);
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

  it("GoblinKing usa HP base 160 no andar 5", () => {
    expect(spawnBoss(makeBossFloor(5), 5, mulberry32(5))!.stats.maxHp).toBe(160);
  });

  it("SunWukong usa HP base 400 no andar 15", () => {
    expect(spawnBoss(makeBossFloor(15), 15, mulberry32(15))!.stats.maxHp).toBe(400);
  });

  it("OrcKing usa HP base 240 no andar 20", () => {
    expect(spawnBoss(makeBossFloor(20), 20, mulberry32(20))!.stats.maxHp).toBe(240);
  });

  it("Lich usa HP base 300 no andar 25 e escala por aparicao", () => {
    expect(spawnBoss(makeBossFloor(25), 25, mulberry32(25))!.stats.maxHp).toBe(300);
    expect(spawnBoss(makeBossFloor(70), 70, mulberry32(70))!.stats.maxHp).toBe(450);
  });

  it("Jiangshi usa HP base 300 no andar 30 e escala por aparicao", () => {
    expect(spawnBoss(makeBossFloor(30), 30, mulberry32(30))!.stats.maxHp).toBe(300);
    expect(spawnBoss(makeBossFloor(75), 75, mulberry32(75))!.stats.maxHp).toBe(450);
  });

  it("Dragon usa HP base 500 no andar 40 e escala por aparicao", () => {
    expect(spawnBoss(makeBossFloor(40), 40, mulberry32(40))!.stats.maxHp).toBe(500);
    expect(spawnBoss(makeBossFloor(85), 85, mulberry32(85))!.stats.maxHp).toBe(800);
  });

  it("Kun usa HP base 450 no andar 45 e escala por aparicao", () => {
    expect(spawnBoss(makeBossFloor(45), 45, mulberry32(45))!.stats.maxHp).toBe(450);
    expect(spawnBoss(makeBossFloor(90), 90, mulberry32(90))!.stats.maxHp).toBe(Math.round(450 * 1.6));
  });

  it("GhostKing começa invulneravel (invulnerableFor > 0)", () => {
    const floor = makeFloor(10);
    const boss = spawnBoss(floor, 10, mulberry32(10));
    expect(boss!.invulnerableFor).toBeGreaterThan(0);
  });

  it("prefere a sala fixa de boss quando ela existe", () => {
    const floor = makeBossFloor(5);
    expect(bossRoomIndex(floor)).toBe(floor.rooms.length - 1);
    const boss = spawnBoss(floor, 5, mulberry32(5));
    expect(boss!.gridPos).toEqual(floor.exit);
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
