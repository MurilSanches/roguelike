import type { Rng } from "../utils/rng";
import type { Floor } from "../world/Floor";
import type { Room } from "../world/Room";
import { makeProp, type Prop } from "./Prop";

export interface SpawnPropsOptions {
  skipRoomIndices?: ReadonlyArray<number>;
}

export const spawnProps = (
  floor: Floor,
  rng: Rng,
  opts: SpawnPropsOptions = {},
): Prop[] => {
  const skip = new Set(opts.skipRoomIndices ?? [0]);
  const props: Prop[] = [];
  const taken = new Set<string>();
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);

  for (let i = 0; i < floor.rooms.length; i++) {
    if (skip.has(i)) continue;
    const room = floor.rooms[i]!;

    // Torches: placed in room corners (up to 2)
    if (rng.next() < 0.7) {
      const corners = roomCorners(room).filter(
        c => floor.isWalkable(c.x, c.y) && !taken.has(`${c.x},${c.y}`),
      );
      const maxTorches = rng.next() < 0.4 ? 2 : 1;
      for (let t = 0; t < maxTorches && corners.length > 0; t++) {
        const idx = rng.int(0, corners.length);
        const pos = corners.splice(idx, 1)[0]!;
        taken.add(`${pos.x},${pos.y}`);
        props.push(makeProp(pos.x, pos.y, "torch"));
      }
    }

    // Boxes: clustered near a corner (1–3 tiles)
    if (rng.next() < 0.4) {
      const anchor = pickCorner(room, floor, rng, taken);
      if (anchor) {
        const count = rng.next() < 0.3 ? 3 : rng.next() < 0.5 ? 2 : 1;
        for (let b = 0; b < count; b++) {
          const pos = b === 0 ? anchor : pickNearby(anchor, room, floor, rng, taken, 2);
          if (pos) { taken.add(`${pos.x},${pos.y}`); props.push(makeProp(pos.x, pos.y, "box")); }
        }
      }
    }

    // Traps: small cluster (1–2 adjacent tiles)
    if (rng.next() < 0.25) {
      const anchor = pickTile(room, floor, rng, taken);
      if (anchor) {
        taken.add(`${anchor.x},${anchor.y}`);
        props.push(makeProp(anchor.x, anchor.y, "trap"));
        if (rng.next() < 0.5) {
          const nearby = pickNearby(anchor, room, floor, rng, taken, 1);
          if (nearby) {
            taken.add(`${nearby.x},${nearby.y}`);
            props.push(makeProp(nearby.x, nearby.y, "trap"));
          }
        }
      }
    }
  }

  return props;
};

// Inner corners (offset by 1 from walls)
const roomCorners = (room: Room): Array<{ x: number; y: number }> => [
  { x: room.x + 1,              y: room.y + 1 },
  { x: room.x + room.w - 2,     y: room.y + 1 },
  { x: room.x + 1,              y: room.y + room.h - 2 },
  { x: room.x + room.w - 2,     y: room.y + room.h - 2 },
];

const pickCorner = (
  room: Room,
  floor: Floor,
  rng: Rng,
  taken: ReadonlySet<string>,
): { x: number; y: number } | null => {
  const corners = roomCorners(room).filter(
    c => floor.isWalkable(c.x, c.y) && !taken.has(`${c.x},${c.y}`),
  );
  if (corners.length === 0) return pickTile(room, floor, rng, taken);
  return corners[rng.int(0, corners.length)]!;
};

const pickNearby = (
  origin: { x: number; y: number },
  room: Room,
  floor: Floor,
  rng: Rng,
  taken: ReadonlySet<string>,
  radius: number,
): { x: number; y: number } | null => {
  for (let a = 0; a < 10; a++) {
    const dx = rng.int(-radius, radius + 1);
    const dy = rng.int(-radius, radius + 1);
    if (dx === 0 && dy === 0) continue;
    const x = origin.x + dx;
    const y = origin.y + dy;
    if (x < room.x || x >= room.x + room.w || y < room.y || y >= room.y + room.h) continue;
    if (taken.has(`${x},${y}`) || !floor.isWalkable(x, y)) continue;
    return { x, y };
  }
  return null;
};

const pickTile = (
  room: Room,
  floor: Floor,
  rng: Rng,
  taken: ReadonlySet<string>,
  attempts = 12,
): { x: number; y: number } | null => {
  for (let a = 0; a < attempts; a++) {
    const x = room.x + rng.int(0, room.w);
    const y = room.y + rng.int(0, room.h);
    if (taken.has(`${x},${y}`) || !floor.isWalkable(x, y)) continue;
    return { x, y };
  }
  return null;
};
