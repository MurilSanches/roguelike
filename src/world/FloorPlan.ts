import type { Rng } from "../utils/rng";
import { mulberry32 } from "../utils/rng";

export type DoorDir = "north" | "east" | "south" | "west";

export const DOOR_DIRS: readonly DoorDir[] = ["north", "east", "south", "west"];

export type RoomKind =
  | "start"
  | "combat"
  | "elite"
  | "treasure"
  | "npc"
  | "merchant"
  | "forge"
  | "altar"
  | "fountain"
  | "boss"
  | "exit";

export type RoomObjective =
  | "none"
  | "clear_enemies"
  | "defeat_boss"
  | "descend";

export interface FloorRoomNode {
  readonly id: string;
  readonly ordinal: number;
  readonly graphPos: { readonly x: number; readonly y: number };
  readonly kind: RoomKind;
  readonly objective: RoomObjective;
  readonly enteredFrom: DoorDir | null;
  visited: boolean;
  cleared: boolean;
}

export interface FloorPlan {
  readonly seed: number;
  readonly depth: number;
  readonly targetRoomCount: number;
  readonly fountainOrdinal: number;
  readonly bossOrdinal?: number;
  readonly exitOrdinal: number;
  currentRoomId: string;
  roomsResolved: number;
  roomsSinceCombat: number;
  rooms: Record<string, FloorRoomNode>;
  path: string[];
}

export interface FloorPlanOptions {
  seed: number;
  depth: number;
  forceBossFloor?: boolean;
}

const START_ROOM_ID = "room_1";

const DIR_DELTA: Record<DoorDir, { x: number; y: number }> = {
  north: { x: 0, y: -1 },
  east:  { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west:  { x: -1, y: 0 },
};

const OPPOSITE: Record<DoorDir, DoorDir> = {
  north: "south",
  east:  "west",
  south: "north",
  west:  "east",
};

export const oppositeDoor = (dir: DoorDir): DoorDir => OPPOSITE[dir];

export const doorDelta = (dir: DoorDir): { x: number; y: number } => DIR_DELTA[dir];

export const roomIdForOrdinal = (ordinal: number): string => `room_${ordinal}`;

export const createFloorPlan = (opts: FloorPlanOptions): FloorPlan => {
  const bossFloor = opts.forceBossFloor ?? opts.depth % 5 === 0;
  const rng = mulberry32(opts.seed ^ (opts.depth * 0x51ed270b));
  const targetRoomCount = bossFloor ? rng.int(10, 15) : rng.int(8, 13);
  const exitOrdinal = targetRoomCount;
  const bossOrdinal = bossFloor ? targetRoomCount - 1 : undefined;
  const fountainOrdinal = bossFloor ? targetRoomCount - 2 : targetRoomCount - 1;

  const start: FloorRoomNode = {
    id: START_ROOM_ID,
    ordinal: 1,
    graphPos: { x: 0, y: 0 },
    kind: "start",
    objective: "none",
    enteredFrom: null,
    visited: true,
    cleared: true,
  };

  return {
    seed: opts.seed,
    depth: opts.depth,
    targetRoomCount,
    fountainOrdinal,
    exitOrdinal,
    ...(bossOrdinal !== undefined ? { bossOrdinal } : {}),
    currentRoomId: START_ROOM_ID,
    roomsResolved: 0,
    roomsSinceCombat: 0,
    rooms: { [START_ROOM_ID]: start },
    path: [START_ROOM_ID],
  };
};

export const getCurrentRoom = (plan: FloorPlan): FloorRoomNode => {
  const room = plan.rooms[plan.currentRoomId];
  if (!room) throw new Error(`FloorPlan: missing current room ${plan.currentRoomId}`);
  return room;
};

export const currentRoomHasDoors = (plan: FloorPlan): boolean =>
  getCurrentRoom(plan).ordinal < plan.targetRoomCount;

export const completeCurrentRoom = (plan: FloorPlan): void => {
  const room = getCurrentRoom(plan);
  if (room.cleared) return;
  room.cleared = true;
  plan.roomsResolved += 1;
  if (isCombatKind(room.kind)) {
    plan.roomsSinceCombat = 0;
  } else {
    plan.roomsSinceCombat += 1;
  }
};

export const advanceFloorPlan = (plan: FloorPlan, dir: DoorDir): FloorRoomNode => {
  const current = getCurrentRoom(plan);
  if (current.ordinal >= plan.targetRoomCount) return current;

  completeCurrentRoom(plan);

  const nextOrdinal = plan.path.length + 1;
  const nextId = roomIdForOrdinal(nextOrdinal);
  const delta = DIR_DELTA[dir];
  const rng = roomRng(plan, nextOrdinal, dir);
  const kind = pickRoomKind(plan, nextOrdinal, rng);
  const next: FloorRoomNode = {
    id: nextId,
    ordinal: nextOrdinal,
    graphPos: {
      x: current.graphPos.x + delta.x,
      y: current.graphPos.y + delta.y,
    },
    kind,
    objective: objectiveForKind(kind),
    enteredFrom: OPPOSITE[dir],
    visited: true,
    cleared: kind === "start" || kind === "exit",
  };

  plan.rooms[nextId] = next;
  plan.path.push(nextId);
  plan.currentRoomId = nextId;
  return next;
};

export const roomKindLabel = (kind: RoomKind): string => {
  switch (kind) {
    case "start": return "Entrada";
    case "combat": return "Combate";
    case "elite": return "Elite";
    case "treasure": return "Tesouro";
    case "npc": return "Encontro";
    case "merchant": return "Mercador";
    case "forge": return "Forja";
    case "altar": return "Altar";
    case "fountain": return "Fonte";
    case "boss": return "Boss";
    case "exit": return "Saida";
  }
};

const isCombatKind = (kind: RoomKind): boolean =>
  kind === "combat" || kind === "elite" || kind === "boss";

const objectiveForKind = (kind: RoomKind): RoomObjective => {
  if (kind === "combat" || kind === "elite") return "clear_enemies";
  if (kind === "boss") return "defeat_boss";
  if (kind === "exit") return "descend";
  return "none";
};

const roomRng = (plan: FloorPlan, ordinal: number, dir: DoorDir): Rng => {
  const dirIdx = DOOR_DIRS.indexOf(dir) + 1;
  return mulberry32(
    plan.seed ^
    Math.imul(plan.depth, 0x9e3779b9) ^
    Math.imul(ordinal, 0x85ebca6b) ^
    Math.imul(dirIdx, 0xc2b2ae35),
  );
};

const pickRoomKind = (plan: FloorPlan, ordinal: number, rng: Rng): RoomKind => {
  if (ordinal === plan.exitOrdinal) return "exit";
  if (ordinal === plan.fountainOrdinal) return "fountain";
  if (plan.bossOrdinal !== undefined && ordinal === plan.bossOrdinal) return "boss";

  const combatChance = Math.min(
    0.88,
    0.42 + Math.max(0, ordinal - 3) * 0.035 + plan.roomsSinceCombat * 0.13,
  );
  if (rng.next() < combatChance) {
    const eliteChance = plan.depth >= 5 ? Math.min(0.18, 0.06 + plan.depth * 0.006) : 0;
    return rng.next() < eliteChance ? "elite" : "combat";
  }

  const roll = rng.next();
  if (roll < 0.34) return "treasure";
  if (roll < 0.54) return "npc";
  if (roll < 0.68) return "merchant";
  if (roll < 0.80 && plan.depth >= 4) return "forge";
  if (roll < 0.90 && plan.depth >= 2) return "altar";
  return "combat";
};
