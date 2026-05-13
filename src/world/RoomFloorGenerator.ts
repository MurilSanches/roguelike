import { WORLD_H, WORLD_W } from "../config/gameConstants";
import { Floor } from "./Floor";
import type { Room } from "./Room";
import { roomCenter } from "./Room";
import { Tile } from "./Tile";
import type { DoorDir, RoomKind } from "./FloorPlan";

export interface RoomFloorOptions {
  width?: number;
  height?: number;
  kind: RoomKind;
  doors: boolean;
}

const NORMAL_ROOM_W = 25;
const NORMAL_ROOM_H = 17;
const BOSS_ROOM_W = 33;
const BOSS_ROOM_H = 23;

export const generateRoomFloor = (opts: RoomFloorOptions): Floor => {
  const width = opts.width ?? WORLD_W;
  const height = opts.height ?? WORLD_H;
  const roomW = opts.kind === "boss" ? BOSS_ROOM_W : NORMAL_ROOM_W;
  const roomH = opts.kind === "boss" ? BOSS_ROOM_H : NORMAL_ROOM_H;

  if (width < roomW + 4 || height < roomH + 4) {
    throw new Error(`room floor ${width}x${height} too small for ${roomW}x${roomH}`);
  }

  const room: Room = {
    x: Math.ceil((width - roomW) / 2),
    y: Math.ceil((height - roomH) / 2),
    w: roomW,
    h: roomH,
  };

  const tiles = new Uint8Array(width * height);
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      tiles[y * width + x] = Tile.FLOOR;
    }
  }

  const center = roomCenter(room);
  let exit = center;
  if (opts.kind === "exit") {
    exit = { x: center.x, y: Math.max(room.y + 2, center.y - 4) };
    tiles[exit.y * width + exit.x] = Tile.EXIT;
  } else if (opts.doors) {
    for (const pos of Object.values(doorPositions(room))) {
      tiles[pos.y * width + pos.x] = Tile.DOOR;
    }
  }

  return new Floor({
    width,
    height,
    tiles,
    rooms: [room],
    entrance: center,
    exit,
  });
};

export const doorPositions = (room: Room): Record<DoorDir, { x: number; y: number }> => {
  const c = roomCenter(room);
  return {
    north: { x: c.x, y: room.y },
    east:  { x: room.x + room.w - 1, y: c.y },
    south: { x: c.x, y: room.y + room.h - 1 },
    west:  { x: room.x, y: c.y },
  };
};

export const bossSpawnPosition = (room: Room): { x: number; y: number } => {
  const c = roomCenter(room);
  return { x: c.x, y: Math.max(room.y + 3, c.y - 4) };
};
