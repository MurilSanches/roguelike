import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";
import { generateDungeon } from "../../world/DungeonGenerator";
import { bossRoomIndex, spawnBoss, spawnShadow } from "../../entities/spawnBoss";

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

  // 12-boss 60-floor super-cycle:
  // idx 0: GoblinKing(5), 1: GhostKing(10), 2: SunWukong(15), 3: MidgardSerpente(20)
  // idx 4: OrcKing(25),   5: Lich(30),      6: Jiangshi(35),  7: Thor(40)
  // idx 8: TrollKing(45), 9: Dragon(50),   10: Kun(55),      11: Loki(60)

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

  it("retorna MidgardSerpente no andar 20", () => {
    const floor = makeFloor(20);
    const boss = spawnBoss(floor, 20, mulberry32(20));
    expect(boss!.kind).toBe("midgard_serpente");
  });

  it("retorna OrcKing no andar 25", () => {
    const floor = makeFloor(25);
    const boss = spawnBoss(floor, 25, mulberry32(25));
    expect(boss!.kind).toBe("orc_king");
  });

  it("retorna Lich no andar 30", () => {
    const floor = makeFloor(30);
    const boss = spawnBoss(floor, 30, mulberry32(30));
    expect(boss!.kind).toBe("lich");
  });

  it("retorna Jiangshi no andar 35", () => {
    const floor = makeFloor(35);
    const boss = spawnBoss(floor, 35, mulberry32(35));
    expect(boss!.kind).toBe("jiangshi");
  });

  it("retorna Thor no andar 40", () => {
    const floor = makeFloor(40);
    const boss = spawnBoss(floor, 40, mulberry32(40));
    expect(boss!.kind).toBe("thor");
  });

  it("retorna TrollKing no andar 45", () => {
    const floor = makeFloor(45);
    const boss = spawnBoss(floor, 45, mulberry32(45));
    expect(boss!.kind).toBe("troll_king");
  });

  it("retorna Dragon no andar 50", () => {
    const floor = makeFloor(50);
    const boss = spawnBoss(floor, 50, mulberry32(50));
    expect(boss!.kind).toBe("dragon");
  });

  it("retorna Kun no andar 55", () => {
    const floor = makeFloor(55);
    const boss = spawnBoss(floor, 55, mulberry32(55));
    expect(boss!.kind).toBe("kun");
  });

  it("retorna Loki no andar 60", () => {
    const floor = makeFloor(60);
    const boss = spawnBoss(floor, 60, mulberry32(60));
    expect(boss!.kind).toBe("loki");
  });

  it("ciclo reinicia no andar 65 (GoblinKing)", () => {
    const floor = makeFloor(65);
    const boss = spawnBoss(floor, 65, mulberry32(65));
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

  it("MidgardSerpente usa HP base 280 no andar 20", () => {
    expect(spawnBoss(makeBossFloor(20), 20, mulberry32(20))!.stats.maxHp).toBe(280);
  });

  it("OrcKing usa HP base 240 no andar 25", () => {
    expect(spawnBoss(makeBossFloor(25), 25, mulberry32(25))!.stats.maxHp).toBe(240);
  });

  it("Lich usa HP base 300 no andar 30 e escala por aparicao", () => {
    expect(spawnBoss(makeBossFloor(30), 30, mulberry32(30))!.stats.maxHp).toBe(300);
    // 2ª aparição: depth 30 + 60 = 90; depthSteps=1; HP=300*1.5=450
    expect(spawnBoss(makeBossFloor(90), 90, mulberry32(90))!.stats.maxHp).toBe(450);
  });

  it("Jiangshi usa HP base 300 no andar 35 e escala por aparicao", () => {
    expect(spawnBoss(makeBossFloor(35), 35, mulberry32(35))!.stats.maxHp).toBe(300);
    expect(spawnBoss(makeBossFloor(95), 95, mulberry32(95))!.stats.maxHp).toBe(450);
  });

  it("Thor usa HP base 500 no andar 40", () => {
    expect(spawnBoss(makeBossFloor(40), 40, mulberry32(40))!.stats.maxHp).toBe(500);
  });

  it("Dragon usa HP base 500 no andar 50 e escala por aparicao", () => {
    expect(spawnBoss(makeBossFloor(50), 50, mulberry32(50))!.stats.maxHp).toBe(500);
    // 2ª aparição: depth 50 + 60 = 110; depthSteps=1; HP=500*1.6=800
    expect(spawnBoss(makeBossFloor(110), 110, mulberry32(110))!.stats.maxHp).toBe(800);
  });

  it("Kun usa HP base 450 no andar 55 e escala por aparicao", () => {
    expect(spawnBoss(makeBossFloor(55), 55, mulberry32(55))!.stats.maxHp).toBe(450);
    expect(spawnBoss(makeBossFloor(115), 115, mulberry32(115))!.stats.maxHp).toBe(Math.round(450 * 1.6));
  });

  it("Loki usa HP base 400 no andar 60", () => {
    expect(spawnBoss(makeBossFloor(60), 60, mulberry32(60))!.stats.maxHp).toBe(400);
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

describe("spawnShadow", () => {
  it("retorna null quando boss de depth-10 não foi derrotado", () => {
    const floor = makeFloor(15);
    expect(spawnShadow(floor, 15, [], mulberry32(15))).toBeNull();
    expect(spawnShadow(floor, 15, [5], mulberry32(15))).not.toBeNull();
  });

  it("retorna null quando depth <= 10", () => {
    const floor = makeFloor(5);
    expect(spawnShadow(floor, 5, [5], mulberry32(5))).toBeNull();
    expect(spawnShadow(floor, 10, [10], mulberry32(10))).toBeNull();
  });

  it("retorna null quando depth-10 não é andar de boss (não múltiplo de 5)", () => {
    const floor = makeFloor(16);
    // depth 16: depth-10 = 6, não múltiplo de 5
    expect(spawnShadow(floor, 16, [6], mulberry32(16))).toBeNull();
  });

  it("shadow tem HP ×1.5 do boss original escalado", () => {
    const floor = makeFloor(15);
    // GoblinKing base HP = 160; shadow at depth 15 (source depth 5) → 160 × 1.5 = 240
    const shadow = spawnShadow(floor, 15, [5], mulberry32(15));
    expect(shadow).not.toBeNull();
    expect(shadow!.stats.maxHp).toBe(240);
  });

  it("shadow tem isShadow = true", () => {
    const floor = makeFloor(15);
    const shadow = spawnShadow(floor, 15, [5], mulberry32(15));
    expect(shadow!.isShadow).toBe(true);
  });

  it("shadow do GoblinKing (depth 5) aparece no andar 15", () => {
    const floor = makeFloor(15);
    const shadow = spawnShadow(floor, 15, [5], mulberry32(15));
    expect(shadow!.kind).toBe("goblin_king");
  });

  it("shadow do Lich (depth 30) aparece no andar 40", () => {
    const floor = makeFloor(40);
    const shadow = spawnShadow(floor, 40, [30], mulberry32(40));
    expect(shadow!.kind).toBe("lich");
  });

  it("shadow tem posição diferente do boss principal", () => {
    const floor = makeFloor(15);
    const boss = spawnBoss(floor, 15, mulberry32(15));
    const shadow = spawnShadow(floor, 15, [5], mulberry32(15));
    expect(shadow!.gridPos).not.toEqual(boss!.gridPos);
  });

  it("shadow não spawna quando defeated list está vazia", () => {
    const floor = makeFloor(20);
    expect(spawnShadow(floor, 20, [], mulberry32(20))).toBeNull();
  });

  it("shadow tem kind do boss de 10 andares atrás, não do boss atual", () => {
    const floor = makeFloor(20);
    // depth 20 boss = midgard_serpente; depth 10 boss = ghost_king
    const shadow = spawnShadow(floor, 20, [10], mulberry32(20));
    expect(shadow!.kind).toBe("ghost_king");
    const boss = spawnBoss(floor, 20, mulberry32(20));
    expect(boss!.kind).toBe("midgard_serpente");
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
