import type { Floor } from "../world/Floor";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { FloorEvents } from "../systems/FloorEvents";
import { ROOM_REGISTRY, type RoomPickCtx } from "../config/roomRegistry";
import type { Rng } from "../utils/rng";

export interface RoomAssignInput {
  floor: Floor;
  depth: number;
  rng: Rng;
  isBossFloor: boolean;
  bossRoomIdx: number;
  exitRoomIdx: number;
  progress: PlayerProgress;
  portalMinDepth: number;
  floorEvents: FloorEvents;
}

export function assignRooms(input: RoomAssignInput): Map<string, number> {
  const { floor, depth, rng, isBossFloor, bossRoomIdx, exitRoomIdx, progress, portalMinDepth, floorEvents } = input;

  const usedRooms = new Set<number>([0]);
  if (isBossFloor && bossRoomIdx >= 0) usedRooms.add(bossRoomIdx);
  if (exitRoomIdx >= 0) usedRooms.add(exitRoomIdx);

  const guaranteedFountainIdx = isBossFloor && bossRoomIdx > 1 ? bossRoomIdx - 1 : -1;
  if (guaranteedFountainIdx >= 0) usedRooms.add(guaranteedFountainIdx);

  const specialCandidates = floor.rooms
    .map((_, i) => i)
    .filter(i => !usedRooms.has(i));

  const pickSpecialRoom = (minSize = 0): number => {
    const eligible = specialCandidates
      .map((roomIdx, pickIdx) => ({ roomIdx, pickIdx, room: floor.rooms[roomIdx]! }))
      .filter(({ room }) => room.w >= minSize && room.h >= minSize);
    if (eligible.length === 0) return -1;
    const picked = rng.pick(eligible);
    specialCandidates.splice(picked.pickIdx, 1);
    return picked.roomIdx;
  };

  const pickCtx: RoomPickCtx = { depth, progress, portalMinDepth, floorEvents };
  const roomIdxMap = new Map<string, number>();

  if (guaranteedFountainIdx >= 0) roomIdxMap.set("fountain", guaranteedFountainIdx);

  for (const [id, entry] of Object.entries(ROOM_REGISTRY)) {
    if (id === "fountain" && roomIdxMap.has("fountain")) continue;
    if (floor.rooms.length <= entry.minRooms) continue;
    if (entry.minDepth !== undefined && depth < entry.minDepth) continue;
    if (entry.condition && !entry.condition(pickCtx)) continue;
    if (entry.rngGate !== undefined && rng.next() >= entry.rngGate) continue;
    const idx = pickSpecialRoom(entry.minSize ?? 0);
    if (idx >= 0) roomIdxMap.set(id, idx);
  }

  return roomIdxMap;
}
