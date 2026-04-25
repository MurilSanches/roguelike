import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";
import { generateDungeon } from "../../world/DungeonGenerator";
import { spawnItems } from "../../entities/spawnItems";

const gen = (seed: number) =>
  generateDungeon({ width: 60, height: 36 }, mulberry32(seed));

describe("spawnItems", () => {
  it("todos os items estao em tiles walkable", () => {
    const floor = gen(42);
    const items = spawnItems(floor, mulberry32(1), { potionChancePerRoom: 1 });
    for (const item of items) {
      expect(floor.isWalkable(item.pos.x, item.pos.y)).toBe(true);
    }
  });

  it("nenhum item na entrance ou exit", () => {
    const floor = gen(1337);
    const items = spawnItems(floor, mulberry32(2), { potionChancePerRoom: 1 });
    for (const item of items) {
      expect(item.pos).not.toEqual(floor.entrance);
      expect(item.pos).not.toEqual(floor.exit);
    }
  });

  it("nao spawna no quarto inicial (indice 0)", () => {
    const floor = gen(42);
    const items = spawnItems(floor, mulberry32(3), { potionChancePerRoom: 1 });
    const r0 = floor.rooms[0]!;
    for (const item of items) {
      const inside =
        item.pos.x >= r0.x && item.pos.x < r0.x + r0.w &&
        item.pos.y >= r0.y && item.pos.y < r0.y + r0.h;
      expect(inside).toBe(false);
    }
  });

  it("chance 0 nao spawna nenhuma pocao (weapon + armor spawnam)", () => {
    const floor = gen(9999);
    const items = spawnItems(floor, mulberry32(0), { potionChancePerRoom: 0 });
    expect(items.filter((i) => i.kind === "potion_hp").length).toBe(0);
    // one weapon + one armor guaranteed per floor
    expect(items.filter((i) => i.kind !== "potion_hp").length).toBe(2);
  });

  it("chance 1 spawna no maximo um item por quarto elegivel + 1 weapon + 1 armor", () => {
    const floor = gen(31415);
    const items = spawnItems(floor, mulberry32(5), { potionChancePerRoom: 1 });
    // at most (rooms - 1) potions + 1 weapon + 1 armor
    expect(items.length).toBeLessThanOrEqual(floor.rooms.length + 1);
  });

  it("deterministica para mesmo seed", () => {
    const floor = gen(42);
    const a = spawnItems(floor, mulberry32(7), { potionChancePerRoom: 0.7 });
    const b = spawnItems(floor, mulberry32(7), { potionChancePerRoom: 0.7 });
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i++) {
      expect(a[i]!.pos).toEqual(b[i]!.pos);
    }
  });

  it("dois items nunca na mesma posicao", () => {
    const floor = gen(1);
    const items = spawnItems(floor, mulberry32(4), { potionChancePerRoom: 1 });
    const keys = items.map((it) => `${it.pos.x},${it.pos.y}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
