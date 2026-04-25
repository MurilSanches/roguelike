import type { Rng } from "../utils/rng";
import { Floor } from "./Floor";
import { roomCenter, roomsOverlap, type Room } from "./Room";
import { Tile } from "./Tile";

export interface DungeonOptions {
  width: number;
  height: number;
  maxRoomAttempts?: number;
  roomMinSize?: number;
  roomMaxSize?: number;
  roomMargin?: number;
}

const DEFAULTS = {
  maxRoomAttempts: 30,
  roomMinSize: 4,
  roomMaxSize: 12,
  roomMargin: 1,
} as const;

const carveRoom = (tiles: Uint8Array, width: number, room: Room): void => {
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      tiles[y * width + x] = Tile.FLOOR;
    }
  }
};

const carveHorizontal = (
  tiles: Uint8Array,
  width: number,
  x1: number,
  x2: number,
  y: number,
): void => {
  const start = Math.min(x1, x2);
  const end = Math.max(x1, x2);
  for (let x = start; x <= end; x++) {
    tiles[y * width + x] = Tile.FLOOR;
  }
};

const carveVertical = (
  tiles: Uint8Array,
  width: number,
  y1: number,
  y2: number,
  x: number,
): void => {
  const start = Math.min(y1, y2);
  const end = Math.max(y1, y2);
  for (let y = start; y <= end; y++) {
    tiles[y * width + x] = Tile.FLOOR;
  }
};

export const generateDungeon = (opts: DungeonOptions, rng: Rng): Floor => {
  const width = opts.width;
  const height = opts.height;
  const maxRoomAttempts = opts.maxRoomAttempts ?? DEFAULTS.maxRoomAttempts;
  const roomMinSize = opts.roomMinSize ?? DEFAULTS.roomMinSize;
  const roomMaxSize = opts.roomMaxSize ?? DEFAULTS.roomMaxSize;
  const roomMargin = opts.roomMargin ?? DEFAULTS.roomMargin;

  if (width < roomMaxSize + 2 || height < roomMaxSize + 2) {
    throw new Error(
      `dungeon ${width}x${height} too small for rooms up to ${roomMaxSize}`,
    );
  }

  const tiles = new Uint8Array(width * height);
  const rooms: Room[] = [];

  for (let attempt = 0; attempt < maxRoomAttempts; attempt++) {
    const w = rng.int(roomMinSize, roomMaxSize + 1);
    const h = rng.int(roomMinSize, roomMaxSize + 1);
    const x = rng.int(1, width - w - 1);
    const y = rng.int(1, height - h - 1);
    const candidate: Room = { x, y, w, h };
    const collides = rooms.some((r) => roomsOverlap(r, candidate, roomMargin));
    if (collides) continue;
    rooms.push(candidate);
    carveRoom(tiles, width, candidate);
  }

  if (rooms.length === 0) {
    throw new Error("DungeonGenerator: failed to place any room");
  }

  rooms.sort((a, b) => roomCenter(a).x - roomCenter(b).x);

  for (let i = 1; i < rooms.length; i++) {
    const a = roomCenter(rooms[i - 1]!);
    const b = roomCenter(rooms[i]!);
    if (rng.next() < 0.5) {
      carveHorizontal(tiles, width, a.x, b.x, a.y);
      carveVertical(tiles, width, a.y, b.y, b.x);
    } else {
      carveVertical(tiles, width, a.y, b.y, a.x);
      carveHorizontal(tiles, width, a.x, b.x, b.y);
    }
  }

  // Pillars inside large rooms (13.4) — placed after corridors so they survive carving
  for (const room of rooms) {
    if (room.w < 6 || room.h < 6) continue;
    const cx = room.x + Math.floor(room.w / 2);
    const cy = room.y + Math.floor(room.h / 2);
    const count = rng.int(1, 3);
    for (let p = 0; p < count; p++) {
      const px = rng.int(room.x + 2, room.x + room.w - 1);
      const py = rng.int(room.y + 2, room.y + room.h - 1);
      if (px === cx || py === cy) continue; // keep corridor axes free
      if (tiles[py * width + px] === Tile.FLOOR) {
        tiles[py * width + px] = Tile.WALL;
      }
    }
  }

  const entrance = roomCenter(rooms[0]!);
  const exitRoom = rooms.length > 1 ? rng.pick(rooms.slice(1)) : rooms[0]!;
  const exit = roomCenter(exitRoom);
  tiles[exit.y * width + exit.x] = Tile.EXIT;

  return new Floor({ width, height, tiles, rooms, entrance, exit });
};
