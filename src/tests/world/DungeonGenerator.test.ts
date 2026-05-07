import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../utils/rng";
import type { Vec2 } from "../../utils/math";
import { generateDungeon } from "../../world/DungeonGenerator";
import type { Floor } from "../../world/Floor";
import { roomCenter, roomsOverlap } from "../../world/Room";
import { Tile } from "../../world/Tile";

const SEEDS = [1, 42, 1337, 9999, 31415];

const collectTiles = (floor: Floor): number[] => {
  const out: number[] = [];
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      out.push(floor.getTile(x, y));
    }
  }
  return out;
};

const bfsReachable = (floor: Floor, start: Vec2): Set<string> => {
  const visited = new Set<string>();
  const queue: Vec2[] = [start];
  visited.add(`${start.x},${start.y}`);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (!visited.has(key) && floor.isWalkable(nx, ny)) {
        visited.add(key);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return visited;
};

describe("generateDungeon", () => {
  it("produz floor identico para mesma seed (determinismo)", () => {
    const seed = 12345;
    const a = generateDungeon(
      { width: 40, height: 30 },
      mulberry32(seed),
    );
    const b = generateDungeon(
      { width: 40, height: 30 },
      mulberry32(seed),
    );
    expect(collectTiles(a)).toEqual(collectTiles(b));
    expect(a.rooms).toEqual(b.rooms);
    expect(a.entrance).toEqual(b.entrance);
    expect(a.exit).toEqual(b.exit);
  });

  it("produz floors diferentes para seeds diferentes", () => {
    const a = generateDungeon({ width: 40, height: 30 }, mulberry32(1));
    const b = generateDungeon({ width: 40, height: 30 }, mulberry32(2));
    expect(collectTiles(a)).not.toEqual(collectTiles(b));
  });

  it.each(SEEDS)("seed %i: salas nao se sobrepoem (margem 1)", (seed) => {
    const floor = generateDungeon({ width: 50, height: 30 }, mulberry32(seed));
    expect(floor.rooms.length).toBeGreaterThan(0);
    for (let i = 0; i < floor.rooms.length; i++) {
      for (let j = i + 1; j < floor.rooms.length; j++) {
        expect(
          roomsOverlap(floor.rooms[i]!, floor.rooms[j]!, 1),
        ).toBe(false);
      }
    }
  });

  it.each(SEEDS)(
    "seed %i: todas as salas sao alcancaveis a partir do entrance",
    (seed) => {
      const floor = generateDungeon(
        { width: 50, height: 30 },
        mulberry32(seed),
      );
      const reachable = bfsReachable(floor, floor.entrance);
      for (const room of floor.rooms) {
        const center = roomCenter(room);
        expect(reachable.has(`${center.x},${center.y}`)).toBe(true);
      }
    },
  );

  it.each(SEEDS)(
    "seed %i: exit existe, esta em tile EXIT, e e diferente do entrance",
    (seed) => {
      const floor = generateDungeon(
        { width: 50, height: 30 },
        mulberry32(seed),
      );
      expect(floor.getTile(floor.exit.x, floor.exit.y)).toBe(Tile.EXIT);
      expect(floor.isWalkable(floor.exit.x, floor.exit.y)).toBe(true);
      const sameSpot =
        floor.entrance.x === floor.exit.x && floor.entrance.y === floor.exit.y;
      if (floor.rooms.length > 1) {
        expect(sameSpot).toBe(false);
      }
    },
  );

  it.each(SEEDS)("seed %i: entrance esta em tile walkable", (seed) => {
    const floor = generateDungeon({ width: 50, height: 30 }, mulberry32(seed));
    expect(floor.isWalkable(floor.entrance.x, floor.entrance.y)).toBe(true);
  });

  it.each(SEEDS)("seed %i: bordas externas continuam WALL", (seed) => {
    const floor = generateDungeon({ width: 50, height: 30 }, mulberry32(seed));
    for (let x = 0; x < floor.width; x++) {
      expect(floor.getTile(x, 0)).toBe(Tile.WALL);
      expect(floor.getTile(x, floor.height - 1)).toBe(Tile.WALL);
    }
    for (let y = 0; y < floor.height; y++) {
      expect(floor.getTile(0, y)).toBe(Tile.WALL);
      expect(floor.getTile(floor.width - 1, y)).toBe(Tile.WALL);
    }
  });

  it("rejeita dimensoes menores que sala maxima + borda", () => {
    expect(() =>
      generateDungeon({ width: 8, height: 8 }, mulberry32(1)),
    ).toThrow(/too small/);
  });

  it("respeita roomMinSize e roomMaxSize quando customizados", () => {
    const floor = generateDungeon(
      {
        width: 50,
        height: 30,
        roomMinSize: 3,
        roomMaxSize: 5,
      },
      mulberry32(7),
    );
    for (const r of floor.rooms) {
      expect(r.w).toBeGreaterThanOrEqual(3);
      expect(r.w).toBeLessThanOrEqual(5);
      expect(r.h).toBeGreaterThanOrEqual(3);
      expect(r.h).toBeLessThanOrEqual(5);
    }
  });

  it("gera sala fixa de boss quando solicitado", () => {
    const floor = generateDungeon(
      { width: 60, height: 36, bossRoom: true },
      mulberry32(5),
    );
    const bossRoom = floor.rooms[floor.rooms.length - 1]!;
    expect(bossRoom.w).toBe(20);
    expect(bossRoom.h).toBe(16);
    expect(roomCenter(bossRoom)).toEqual(floor.exit);
    expect(floor.getTile(floor.exit.x, floor.exit.y)).toBe(Tile.EXIT);
  });

  it("sala de boss nao se sobrepoe as salas comuns", () => {
    const floor = generateDungeon(
      { width: 60, height: 36, bossRoom: true },
      mulberry32(42),
    );
    const bossRoom = floor.rooms[floor.rooms.length - 1]!;
    for (const room of floor.rooms.slice(0, -1)) {
      expect(roomsOverlap(room, bossRoom, 1)).toBe(false);
    }
  });

  it("sala de boss tem corredor unico de entrada", () => {
    const floor = generateDungeon(
      { width: 60, height: 36, bossRoom: true },
      mulberry32(1337),
    );
    const room = floor.rooms[floor.rooms.length - 1]!;
    let entrances = 0;
    for (let x = room.x; x < room.x + room.w; x++) {
      if (floor.isWalkable(x, room.y - 1)) entrances++;
      if (floor.isWalkable(x, room.y + room.h)) entrances++;
    }
    for (let y = room.y; y < room.y + room.h; y++) {
      if (floor.isWalkable(room.x - 1, y)) entrances++;
      if (floor.isWalkable(room.x + room.w, y)) entrances++;
    }
    expect(entrances).toBe(1);
  });
});
