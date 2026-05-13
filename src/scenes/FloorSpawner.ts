import type { Enemy } from "../entities/Enemy";
import type { Item } from "../entities/Item";
import { makeProp, type Prop } from "../entities/Prop";
import type { NPC, NpcKind } from "../entities/NPC";
import { spawnProps } from "../entities/spawnProps";
import { spawnEnemies, spawnEnemiesInRoom, spawnEliteRoom } from "../entities/spawnEnemies";
import { spawnBoss, spawnBossAt, spawnShadow, spawnShadowAt } from "../entities/spawnBoss";
import type { Floor } from "../world/Floor";
import { Tile } from "../world/Tile";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { FloorEvents } from "../systems/FloorEvents";
import type { ShopItem } from "../entities/Shop";
import { ROOM_REGISTRY, type RoomCtx } from "../config/roomRegistry";
import { roomCenter, roomContains } from "../world/Room";
import { bossSpawnPosition } from "../world/RoomFloorGenerator";
import type { RoomKind } from "../world/FloorPlan";
import type { Rng } from "../utils/rng";

export interface SpawnInput {
  floor: Floor;
  depth: number;
  rng: Rng;
  lootRng: Rng;
  progress: PlayerProgress;
  portalMinDepth: number;
  floorEvents: FloorEvents;
  isBossFloor: boolean;
  bossRoomIdx: number;
  exitRoomIdx: number;
  roomIdxMap: Map<string, number>;
  enemyCooldownBonus: number;
  relicShop: boolean;
  activeRoomKind?: RoomKind;
  activeRoomOrdinal?: number;
}

export interface SpawnResult {
  enemies: Enemy[];
  items: Item[];
  props: Prop[];
  npcs: NPC[];
  outShopItems: ShopItem[];
  outFleetingMerchantItems: ShopItem[];
  exitRevealed: boolean;
}

export function spawnFloor(input: SpawnInput): SpawnResult {
  const {
    floor, depth, rng, lootRng, progress, portalMinDepth, floorEvents,
    isBossFloor, bossRoomIdx, exitRoomIdx, roomIdxMap, enemyCooldownBonus, relicShop,
  } = input;

  if (input.activeRoomKind !== undefined) {
    return spawnActiveRoom(input);
  }

  const skipRooms: number[] = [0];
  if (isBossFloor && bossRoomIdx >= 0) skipRooms.push(bossRoomIdx);
  if (exitRoomIdx >= 0 && !skipRooms.includes(exitRoomIdx)) skipRooms.push(exitRoomIdx);
  for (const idx of roomIdxMap.values()) {
    if (!skipRooms.includes(idx)) skipRooms.push(idx);
  }

  const enemies = spawnEnemies(floor, rng, {
    minPerRoom: 0,
    maxPerRoom: 1 + Math.floor(depth * 0.7),
    depth,
    skipRoomIndices: skipRooms,
  });
  const boss = spawnBoss(floor, depth, rng);
  if (boss) enemies.push(boss);
  const shadow = spawnShadow(floor, depth, progress.defeatedBossDepths, rng);
  if (shadow) enemies.push(shadow);

  const items: Item[] = [];
  const props: Prop[] = [];
  const npcs: NPC[] = [];
  const outShopItems: ShopItem[] = [];
  const outFleetingMerchantItems: ShopItem[] = [];
  const usedNpcKinds = new Set<NpcKind>();

  const baseCtx: Omit<RoomCtx, "room"> = {
    floor, depth, rng, lootRng, items, props, enemies, npcs, usedNpcKinds,
    progress, portalMinDepth, relicShop, floorEvents,
    outShopItems, outFleetingMerchantItems,
  };

  for (const [id, idx] of roomIdxMap) {
    ROOM_REGISTRY[id]!.populate({ ...baseCtx, room: floor.rooms[idx]! });
  }

  const propsSkip = [0, ...(isBossFloor && bossRoomIdx >= 0 ? [bossRoomIdx] : [])];
  for (const [id, idx] of roomIdxMap) {
    if (ROOM_REGISTRY[id]!.skipProps) propsSkip.push(idx);
  }
  props.push(...spawnProps(floor, rng, { skipRoomIndices: propsSkip }));

  for (const enemy of enemies) {
    enemy.cooldown = 0.1 + lootRng.next() * 0.2 + enemyCooldownBonus;
  }

  const exitRevealed = !isBossFloor || boss === null;
  if (!exitRevealed) {
    floor.setTile(floor.exit.x, floor.exit.y, Tile.FLOOR);
  }

  // Guarantee: every normal room has ≥1 element (enemy, item, or prop)
  const skipRoomSet = new Set(skipRooms);
  for (let ri = 0; ri < floor.rooms.length; ri++) {
    if (skipRoomSet.has(ri)) continue;
    const room = floor.rooms[ri]!;
    const hasContent =
      enemies.some(e => roomContains(room, e.gridPos.x, e.gridPos.y)) ||
      items.some(it => roomContains(room, it.pos.x, it.pos.y)) ||
      props.some(p => roomContains(room, p.pos.x, p.pos.y));
    if (!hasContent) {
      const center = roomCenter(room);
      if (floor.isWalkable(center.x, center.y)) {
        props.push(makeProp(center.x, center.y, "torch"));
      }
    }
  }

  return { enemies, items, props, npcs, outShopItems, outFleetingMerchantItems, exitRevealed };
}

function spawnActiveRoom(input: SpawnInput): SpawnResult {
  const {
    floor, depth, rng, lootRng, progress, portalMinDepth, floorEvents,
    enemyCooldownBonus, relicShop,
  } = input;
  const kind = input.activeRoomKind ?? "start";
  const ordinal = input.activeRoomOrdinal ?? 1;
  const room = floor.rooms[0]!;
  const enemies: Enemy[] = [];
  const items: Item[] = [];
  const props: Prop[] = [];
  const npcs: NPC[] = [];
  const outShopItems: ShopItem[] = [];
  const outFleetingMerchantItems: ShopItem[] = [];
  const usedNpcKinds = new Set<NpcKind>();

  const baseCtx: Omit<RoomCtx, "room"> = {
    floor, depth, rng, lootRng, items, props, enemies, npcs, usedNpcKinds,
    progress, portalMinDepth, relicShop, floorEvents,
    outShopItems, outFleetingMerchantItems,
  };
  const populate = (id: keyof typeof ROOM_REGISTRY): void => {
    ROOM_REGISTRY[id].populate({ ...baseCtx, room });
  };

  switch (kind) {
    case "start":
      break;
    case "combat": {
      const bonus = Math.min(2, Math.floor(Math.max(0, ordinal - 2) / 4));
      enemies.push(...spawnEnemiesInRoom(room, floor, rng, depth, { min: 1, max: 2 + bonus }));
      break;
    }
    case "elite":
      enemies.push(...spawnEliteRoom(room, floor, rng, depth));
      break;
    case "treasure":
      populate("treasure");
      break;
    case "npc":
      populate("npc1");
      break;
    case "merchant":
      populate("merchant");
      break;
    case "forge":
      populate("forge");
      break;
    case "altar":
      populate("altar");
      break;
    case "fountain":
      populate("fountain");
      break;
    case "boss": {
      const boss = spawnBossAt(depth, bossSpawnPosition(room));
      if (boss) enemies.push(boss);
      break;
    }
    case "exit":
      break;
  }

  if (kind !== "start" && kind !== "fountain" && kind !== "merchant" && kind !== "forge" && kind !== "altar" && kind !== "exit") {
    props.push(...spawnProps(floor, rng, { skipRoomIndices: [] }));
  }

  if (kind !== "boss") {
    const shadowPos = { ...roomCenter(room), x: roomCenter(room).x + 3 };
    const shadow = spawnShadowAt(depth, progress.defeatedBossDepths, shadowPos);
    if (shadow && kind === "elite") enemies.push(shadow);
  }

  for (const enemy of enemies) {
    enemy.cooldown = 0.1 + lootRng.next() * 0.2 + enemyCooldownBonus;
  }

  return {
    enemies,
    items,
    props,
    npcs,
    outShopItems,
    outFleetingMerchantItems,
    exitRevealed: true,
  };
}
