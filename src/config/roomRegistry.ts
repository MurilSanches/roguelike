import {
  ARTIFACT_KINDS, ARMOR_KINDS, BOOTS_KINDS, HELMET_KINDS, isPotionKind,
  makeItem, MELEE_KINDS, RELIC_KINDS, rollPotionQuantity, type Item, type ItemKind,
} from "../entities/Item";
import { makeProp, type Prop } from "../entities/Prop";
import { makeNpc, pickNpcKind, type NPC, type NpcKind } from "../entities/NPC";
import {
  applyEliteModifier, eliteChanceForDepth, spawnEliteRoom, spawnDensityRoom,
} from "../entities/spawnEnemies";
import { Enemy, ORC_CONFIG, SKELETON_CONFIG, TROLL_CONFIG } from "../entities/Enemy";
import { rollTier } from "../entities/loot";
import { roomCenter, roomContains, type Room } from "../world/Room";
import { generateShopItems, SHOP_PRICES, type ShopItem } from "../entities/Shop";
import { FLEEING_MERCHANT_ACTIONS } from "./gameConstants";
import type { Floor } from "../world/Floor";
import type { Rng } from "../utils/rng";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { FloorEvents } from "../systems/FloorEvents";
import { Tile } from "../world/Tile";

export interface RoomPickCtx {
  depth: number;
  progress: PlayerProgress;
  portalMinDepth: number;
  floorEvents: FloorEvents;
}

export interface RoomCtx extends RoomPickCtx {
  floor: Floor;
  room: Room;
  rng: Rng;
  lootRng: Rng;
  items: Item[];
  props: Prop[];
  enemies: Enemy[];
  npcs: NPC[];
  usedNpcKinds: Set<NpcKind>;
  relicShop: boolean;
  outShopItems: ShopItem[];
  outFleetingMerchantItems: ShopItem[];
}

export interface RoomTypeEntry {
  minRooms: number;
  minSize?: number;
  minDepth?: number;
  condition?: (ctx: RoomPickCtx) => boolean;
  rngGate?: number;
  skipEnemies: boolean;
  skipProps: boolean;
  populate: (ctx: RoomCtx) => void;
}

// ── Populate helpers ──────────────────────────────────────────────────────────

function populateTreasure(ctx: RoomCtx): void {
  const { floor, room, depth, rng, items } = ctx;
  const taken = new Set(items.map(i => `${i.pos.x},${i.pos.y}`));
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);
  const allKinds: ReadonlyArray<ItemKind> = [
    "potion_hp", "potion_fury", "potion_tank", "potion_shield", "potion_agility",
    "bow", "dagger", "sword", "leather_armor", "chain_mail", "iron_helmet", "swift_boots",
  ];
  let spawned = 0;
  for (let attempt = 0; attempt < 40 && spawned < 3; attempt++) {
    const x = room.x + rng.int(0, room.w);
    const y = room.y + rng.int(0, room.h);
    if (taken.has(`${x},${y}`) || !floor.isWalkable(x, y)) continue;
    taken.add(`${x},${y}`);
    const kind = rng.pick(allKinds);
    const isEquip = (MELEE_KINDS as readonly string[]).includes(kind)
      || (ARMOR_KINDS as readonly string[]).includes(kind)
      || (HELMET_KINDS as readonly string[]).includes(kind)
      || (BOOTS_KINDS as readonly string[]).includes(kind)
      || kind === "bow";
    items.push(makeItem(
      x, y, kind,
      isEquip ? rollTier(depth, rng) : 0,
      isPotionKind(kind) ? rollPotionQuantity(rng) : 1,
    ));
    spawned++;
  }
}

function populateFountain(ctx: RoomCtx): void {
  const { floor, room, props } = ctx;
  const fc = roomCenter(room);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const fx = fc.x + dx;
      const fy = fc.y + dy;
      if (!roomContains(room, fx, fy)) continue;
      floor.setTile(fx, fy, Tile.FLOOR);
      props.push(makeProp(fx, fy, "fountain"));
    }
  }
}

function populateMerchant(ctx: RoomCtx): void {
  const { floor, room, depth, lootRng, props, relicShop, outShopItems } = ctx;
  outShopItems.push(...generateShopItems(lootRng, depth, relicShop));
  const mc = roomCenter(room);
  if (!floor.isWalkable(mc.x, mc.y)) return;
  const tentTiles = [
    { x: mc.x - 1, y: mc.y - 1 }, { x: mc.x, y: mc.y - 1 },
    { x: mc.x - 1, y: mc.y },     { x: mc.x, y: mc.y },
  ];
  for (const tile of tentTiles) {
    if (!roomContains(room, tile.x, tile.y)) continue;
    floor.setTile(tile.x, tile.y, Tile.FLOOR);
    if (tile.x === mc.x && tile.y === mc.y) continue;
    props.push(makeProp(tile.x, tile.y, "merchant_tent"));
  }
  props.push(makeProp(mc.x, mc.y, "merchant"));
}

function populateArena(ctx: RoomCtx): void {
  const { floor, room, depth, rng, enemies } = ctx;
  const taken = new Set(enemies.map(e => `${e.gridPos.x},${e.gridPos.y}`));
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);
  const pool = [SKELETON_CONFIG, ORC_CONFIG, TROLL_CONFIG] as const;
  for (let k = 0; k < 3; k++) {
    for (let a = 0; a < 20; a++) {
      const ex = room.x + rng.int(0, room.w);
      const ey = room.y + rng.int(0, room.h);
      const key = `${ex},${ey}`;
      if (taken.has(key) || !floor.isWalkable(ex, ey)) continue;
      taken.add(key);
      const e = new Enemy(ex, ey, rng.pick(pool));
      if (depth >= 3 && rng.next() < eliteChanceForDepth(depth)) applyEliteModifier(e, rng);
      enemies.push(e);
      break;
    }
  }
}

function populateArtifact(ctx: RoomCtx): void {
  const { floor, room, rng, items } = ctx;
  const c = roomCenter(room);
  if (floor.isWalkable(c.x, c.y)) items.push(makeItem(c.x, c.y, rng.pick(ARTIFACT_KINDS)));
}

function populateRelic(ctx: RoomCtx): void {
  const { floor, room, rng, items } = ctx;
  const c = roomCenter(room);
  if (floor.isWalkable(c.x, c.y)) items.push(makeItem(c.x, c.y, rng.pick(RELIC_KINDS)));
}

function populateForge(ctx: RoomCtx): void {
  const { floor, room, props } = ctx;
  const c = roomCenter(room);
  if (floor.isWalkable(c.x, c.y)) props.push(makeProp(c.x, c.y, "forge"));
}

function populateNpc(ctx: RoomCtx): void {
  const { floor, room, depth, rng, npcs, usedNpcKinds } = ctx;
  const c = roomCenter(room);
  if (!floor.isWalkable(c.x, c.y)) return;
  const kind = pickNpcKind(depth, rng, usedNpcKinds);
  usedNpcKinds.add(kind);
  npcs.push(makeNpc(c.x, c.y, kind));
}

function populatePortal(ctx: RoomCtx): void {
  const { floor, room, props } = ctx;
  const c = roomCenter(room);
  if (floor.isWalkable(c.x, c.y)) props.push(makeProp(c.x, c.y, "portal"));
}

function populateElite(ctx: RoomCtx): void {
  const { floor, room, rng, depth, enemies } = ctx;
  for (const e of spawnEliteRoom(room, floor, rng, depth)) enemies.push(e);
}

function populateDensity(ctx: RoomCtx): void {
  const { floor, room, rng, lootRng, depth, enemies, items } = ctx;
  for (const e of spawnDensityRoom(room, floor, rng, depth)) enemies.push(e);
  const c = roomCenter(room);
  if (floor.isWalkable(c.x, c.y)) {
    const equipKinds: ReadonlyArray<ItemKind> = [
      "dagger", "sword", "bow", "leather_armor", "chain_mail", "iron_helmet", "swift_boots",
    ];
    items.push(makeItem(c.x, c.y, lootRng.pick(equipKinds), rollTier(depth, lootRng), 1));
  }
}

function populateAltar(ctx: RoomCtx): void {
  const { floor, room, props } = ctx;
  const c = roomCenter(room);
  if (floor.isWalkable(c.x, c.y)) props.push(makeProp(c.x, c.y, "cursed_altar"));
}

function populateFleetingMerchant(ctx: RoomCtx): void {
  const { floor, room, depth, lootRng, props, outFleetingMerchantItems } = ctx;
  const c = roomCenter(room);
  if (!floor.isWalkable(c.x, c.y)) return;
  props.push(makeProp(c.x, c.y, "fleeing_merchant", undefined, FLEEING_MERCHANT_ACTIONS));
  const equipKinds: ReadonlyArray<ItemKind> = [
    "dagger", "sword", "bow", "leather_armor", "chain_mail", "iron_helmet", "swift_boots",
  ];
  const kind = lootRng.pick(equipKinds);
  const tier = Math.max(2, rollTier(depth, lootRng));
  const price = Math.round((SHOP_PRICES[kind] ?? 15) * (1 + tier * 0.35));
  outFleetingMerchantItems.push({ kind, tier, price, quantity: 1 });
}

function populateBloodPortal(ctx: RoomCtx): void {
  const { floor, room, props } = ctx;
  const c = roomCenter(room);
  if (floor.isWalkable(c.x, c.y)) props.push(makeProp(c.x, c.y, "blood_portal"));
}

function populateCaptiveAlly(ctx: RoomCtx): void {
  const { floor, room, props } = ctx;
  const c = roomCenter(room);
  if (floor.isWalkable(c.x, c.y)) props.push(makeProp(c.x, c.y, "captive_ally"));
}

// ── Registry (picking order) ──────────────────────────────────────────────────
// Order determines which rooms are assigned first (earlier = higher priority).

export const ROOM_REGISTRY: Record<string, RoomTypeEntry> = {
  treasure: {
    minRooms: 3, minSize: 6,
    skipEnemies: true, skipProps: false,
    populate: populateTreasure,
  },
  fountain: {
    minRooms: 4, minSize: 6,
    skipEnemies: true, skipProps: true,
    populate: populateFountain,
  },
  merchant: {
    minRooms: 5, minSize: 6,
    skipEnemies: true, skipProps: true,
    populate: populateMerchant,
  },
  arena: {
    minRooms: 6,
    skipEnemies: true, skipProps: false,
    populate: populateArena,
  },
  artifact: {
    minRooms: 7, minSize: 4, minDepth: 5,
    skipEnemies: true, skipProps: true,
    populate: populateArtifact,
  },
  relic: {
    minRooms: 8, minSize: 4, minDepth: 3,
    skipEnemies: true, skipProps: true,
    populate: populateRelic,
  },
  forge: {
    minRooms: 9, minSize: 4, minDepth: 4,
    skipEnemies: true, skipProps: true,
    populate: populateForge,
  },
  npc1: {
    minRooms: 5, minSize: 4,
    skipEnemies: true, skipProps: false,
    populate: populateNpc,
  },
  npc2: {
    minRooms: 7, minSize: 4,
    skipEnemies: true, skipProps: false,
    populate: populateNpc,
  },
  portal: {
    minRooms: 9, minSize: 5,
    condition: (ctx) => ctx.depth >= ctx.portalMinDepth,
    skipEnemies: true, skipProps: false,
    populate: populatePortal,
  },
  elite: {
    minRooms: 8, minSize: 4, minDepth: 5,
    skipEnemies: true, skipProps: false,
    populate: populateElite,
  },
  density: {
    minRooms: 9, minSize: 4, minDepth: 8,
    skipEnemies: true, skipProps: false,
    populate: populateDensity,
  },
  altar: {
    minRooms: 10, minSize: 4,
    condition: (ctx) => ctx.floorEvents.hasAltarRoom,
    skipEnemies: true, skipProps: true,
    populate: populateAltar,
  },
  fleetingMerchant: {
    minRooms: 10, minSize: 4,
    condition: (ctx) => ctx.floorEvents.hasFleetingMerchant,
    skipEnemies: true, skipProps: true,
    populate: populateFleetingMerchant,
  },
  bloodPortal: {
    minRooms: 10, minSize: 5,
    condition: (ctx) => ctx.floorEvents.hasBloodPortal,
    skipEnemies: true, skipProps: true,
    populate: populateBloodPortal,
  },
  captiveAlly: {
    minRooms: 10, minSize: 4, minDepth: 5,
    condition: (ctx) => !ctx.progress.companion,
    rngGate: 0.30,
    skipEnemies: true, skipProps: true,
    populate: populateCaptiveAlly,
  },
};
