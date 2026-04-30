import type { Rng } from "../utils/rng";
import type { Floor } from "../world/Floor";
import type { Room } from "../world/Room";
import { makeItem, rollPotionQuantity, ARMOR_KINDS, WEAPON_KINDS, type Item } from "./Item";
import { rollTier } from "./loot";

export interface ItemSpawnOptions {
  potionChancePerRoom?: number;
  skipRoomIndices?: ReadonlyArray<number>;
  depth?: number;
}

const DEFAULTS = {
  potionChancePerRoom: 0.5,
  depth: 1,
};

export const spawnItems = (
  floor: Floor,
  rng: Rng,
  opts: ItemSpawnOptions = {},
): Item[] => {
  const chance = opts.potionChancePerRoom ?? DEFAULTS.potionChancePerRoom;
  const skip  = new Set(opts.skipRoomIndices ?? [0]);
  const depth = opts.depth ?? DEFAULTS.depth;

  const items: Item[] = [];
  const taken = new Set<string>();
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);

  for (let i = 0; i < floor.rooms.length; i++) {
    if (skip.has(i)) continue;
    if (rng.next() > chance) continue;
    const pos = pickTile(floor.rooms[i]!, floor, rng, taken);
    if (!pos) continue;
    taken.add(`${pos.x},${pos.y}`);
    items.push(makeItem(pos.x, pos.y, "potion_hp", 0, rollPotionQuantity(rng)));
  }

  const eligible = floor.rooms.filter((_, i) => !skip.has(i));

  // one weapon guaranteed per floor (random kind)
  if (eligible.length > 0) {
    const room = eligible[rng.int(0, eligible.length)]!;
    const kind = WEAPON_KINDS[rng.int(0, WEAPON_KINDS.length)]!;
    const pos = pickTile(room, floor, rng, taken);
    if (pos) {
      taken.add(`${pos.x},${pos.y}`);
      items.push(makeItem(pos.x, pos.y, kind, rollTier(depth, rng)));
    }
  }

  // one armor guaranteed per floor (random kind)
  if (eligible.length > 0) {
    const room = eligible[rng.int(0, eligible.length)]!;
    const kind = ARMOR_KINDS[rng.int(0, ARMOR_KINDS.length)]!;
    const pos = pickTile(room, floor, rng, taken);
    if (pos) {
      taken.add(`${pos.x},${pos.y}`);
      items.push(makeItem(pos.x, pos.y, kind, rollTier(depth, rng)));
    }
  }

  return items;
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
    if (taken.has(`${x},${y}`)) continue;
    if (!floor.isWalkable(x, y)) continue;
    return { x, y };
  }
  return null;
};
