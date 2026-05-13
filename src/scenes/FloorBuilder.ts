import * as Phaser from "phaser";
import { TILE_SIZE } from "../config/phaserConfig";
import { Enemy } from "../entities/Enemy";
import type { Item } from "../entities/Item";
import type { Prop } from "../entities/Prop";
import type { NPC } from "../entities/NPC";
import { Player } from "../entities/Player";
import type { PlayerProgress } from "../entities/PlayerProgress";
import { bossRoomIndex } from "../entities/spawnBoss";
import { rollFloorEvents, type FloorEvents } from "../systems/FloorEvents";
import { roomContains } from "../world/Room";
import type { ShopItem } from "../entities/Shop";
import type { PhaserInputAdapter } from "../input/PhaserInputAdapter";
import { WORLD_H, WORLD_W } from "../config/gameConstants";
import { getTheme } from "../config/floorTheme";
import { mulberry32, type Rng } from "../utils/rng";
import { generateDungeon } from "../world/DungeonGenerator";
import type { FloorPlan } from "../world/FloorPlan";
import { currentRoomHasDoors, getCurrentRoom } from "../world/FloorPlan";
import { generateRoomFloor } from "../world/RoomFloorGenerator";
import type { Floor } from "../world/Floor";
import { Tile } from "../world/Tile";
import { VisibilityMap } from "../world/Visibility";
import { TEX } from "../config/texKeys";
import { FogRenderer } from "./FogRenderer";
import { OverlayManager } from "./OverlayManager";
import { ENEMY_TEX_MAP, ITEM_TEX_MAP, NPC_TEX_MAP, PROP_TEX_MAP } from "./texMaps";
import { assignRooms } from "./FloorRoomAssigner";
import { spawnFloor } from "./FloorSpawner";

export interface FloorBuildInput {
  seed: number;
  depth: number;
  progress: PlayerProgress;
  inputAdapter: PhaserInputAdapter;
  enemyCooldownBonus?: number;
  portalEarly?: boolean;
  relicShop?: boolean;
  floorPlan?: FloorPlan;
}

export interface FloorBuildResult {
  lootRng: Rng;
  floor: Floor;
  floorEvents: FloorEvents;
  player: Player;
  enemies: Enemy[];
  items: Item[];
  props: Prop[];
  bossRoomIdx: number;
  arenaRoomIdx: number;
  eliteRoomIdx: number;
  densityRoomIdx: number;
  bloodPortalRoomIdx: number;
  fleetingMerchantItems: ShopItem[];
  exitRevealed: boolean;
  exitGO: Phaser.GameObjects.Image | null;
  shopItems: ShopItem[];
  tileLayer: Phaser.GameObjects.Layer;
  entityLayer: Phaser.GameObjects.Layer;
  propGOs: Map<Prop, Phaser.GameObjects.Image>;
  itemGOs: Map<Item, Phaser.GameObjects.Image>;
  enemyGOs: Map<Enemy, Phaser.GameObjects.Image>;
  npcs: NPC[];
  npcGOs: Map<NPC, Phaser.GameObjects.Image>;
  playerGO: Phaser.GameObjects.Image;
  fogGOs: Phaser.GameObjects.Rectangle[];
  fogRenderer: FogRenderer;
  visibility: VisibilityMap;
  telegraphGfx: Phaser.GameObjects.Graphics;
  mapGfx: Phaser.GameObjects.Graphics;
  miniMapGfx: Phaser.GameObjects.Graphics;
  overlay: OverlayManager;
}

export function buildFloor(scene: Phaser.Scene, input: FloorBuildInput): FloorBuildResult {
  const { seed, depth, progress, inputAdapter, enemyCooldownBonus = 0 } = input;

  const activeRoom = input.floorPlan ? getCurrentRoom(input.floorPlan) : null;
  const roomSeed = activeRoom ? activeRoom.ordinal * 0x7f4a7c15 : 0;
  const rng = mulberry32(seed ^ (depth * 0x9e3779b9) ^ roomSeed);
  const lootRng = mulberry32(seed ^ (depth * 0x1337beef) ^ roomSeed);
  const eventsRng = mulberry32(seed ^ (depth * 0xdeadbeef));
  const floorEvents = rollFloorEvents(eventsRng, depth);
  const theme = getTheme(depth);
  const wallTex  = `tile_wall_${theme.id}`;
  const floorTex = `tile_floor_${theme.id}`;

  const isBossFloor = depth % 5 === 0;
  const floor = activeRoom
    ? generateRoomFloor({
        width: WORLD_W,
        height: WORLD_H,
        kind: activeRoom.kind,
        doors: currentRoomHasDoors(input.floorPlan!),
      })
    : generateDungeon({ width: WORLD_W, height: WORLD_H, bossRoom: isBossFloor }, rng);
  const player = new Player(floor.entrance.x, floor.entrance.y, inputAdapter, {
    hp:      progress.hp,
    maxHp:   progress.maxHp,
    attack:  progress.attack,
    defense: progress.defense,
  });

  const bossRoomIdx = activeRoom?.kind === "boss" ? 0 : bossRoomIndex(floor);
  const exitRoomIdx = floor.rooms.findIndex(r =>
    roomContains(r, floor.exit.x, floor.exit.y),
  );
  const portalMinDepth = input.portalEarly ? 5 : 8;

  const roomIdxMap = activeRoom
    ? new Map<string, number>()
    : assignRooms({
        floor, depth, rng, isBossFloor, bossRoomIdx, exitRoomIdx,
        progress, portalMinDepth, floorEvents,
      });

  const { enemies, items, props, npcs, outShopItems, outFleetingMerchantItems, exitRevealed } =
    spawnFloor({
      floor, depth, rng, lootRng, progress, portalMinDepth, floorEvents,
      isBossFloor, bossRoomIdx, exitRoomIdx, roomIdxMap,
      enemyCooldownBonus, relicShop: input.relicShop ?? false,
      ...(activeRoom ? { activeRoomKind: activeRoom.kind, activeRoomOrdinal: activeRoom.ordinal } : {}),
    });

  // ── Tile layer ───────────────────────────────────────────────────────────────
  const tileLayer = scene.add.layer();
  let exitGO: Phaser.GameObjects.Image | null = null;
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      const t = floor.getTile(x, y);
      const isHiddenExitPos = !exitRevealed && x === floor.exit.x && y === floor.exit.y;
      const key = t === Tile.WALL
        ? wallTex
        : t === Tile.DOOR
          ? TEX.DOOR
          : (t === Tile.EXIT && exitRevealed) ? TEX.EXIT : floorTex;
      const go = scene.add.image(x * TILE_SIZE, y * TILE_SIZE, key).setOrigin(0);
      if (isHiddenExitPos) exitGO = go;
      tileLayer.add(go);
    }
  }

  // ── Entity layer ─────────────────────────────────────────────────────────────
  const entityLayer = scene.add.layer();
  const propGOs = new Map<Prop, Phaser.GameObjects.Image>();
  const itemGOs = new Map<Item, Phaser.GameObjects.Image>();
  const enemyGOs = new Map<Enemy, Phaser.GameObjects.Image>();

  for (const prop of props) {
    const go = scene.add.image(prop.pos.x * TILE_SIZE, prop.pos.y * TILE_SIZE, PROP_TEX_MAP[prop.kind]).setOrigin(0);
    propGOs.set(prop, go);
    entityLayer.add(go);
  }
  for (const item of items) {
    const go = scene.add.image(item.pos.x * TILE_SIZE, item.pos.y * TILE_SIZE, ITEM_TEX_MAP[item.kind]).setOrigin(0);
    itemGOs.set(item, go);
    entityLayer.add(go);
  }
  const npcGOs = new Map<NPC, Phaser.GameObjects.Image>();
  for (const npc of npcs) {
    const go = scene.add.image(
      npc.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
      npc.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
      NPC_TEX_MAP[npc.kind],
    ).setOrigin(0.5).setDisplaySize(TILE_SIZE * 1.5, TILE_SIZE * 1.5);
    npcGOs.set(npc, go);
    entityLayer.add(go);
  }
  for (const e of enemies) {
    const go = scene.add.image(
      e.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
      e.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
      ENEMY_TEX_MAP[e.kind],
    )
      .setOrigin(0.5)
      .setScale(e.displayScale);
    if (e.elite) go.setTint(0xFFD700);
    if (e.isShadow) go.setTint(0x9933ff);
    enemyGOs.set(e, go);
    entityLayer.add(go);
  }
  const playerTexKey = progress.classId ? `_class_${progress.classId}` : TEX.PLAYER;
  const playerGO = scene.add.image(
    player.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
    player.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
    playerTexKey,
    progress.classId ? 0 : undefined,
  ).setOrigin(0.5).setDisplaySize(TILE_SIZE * 3, TILE_SIZE * 3);
  entityLayer.add(playerGO);

  // ── Telegraph / map / overlay layers ─────────────────────────────────────────
  const telegraphGfx = scene.add.graphics().setDepth(11);
  const mapGfx = scene.add.graphics().setDepth(200).setScrollFactor(0);
  const miniMapGfx = scene.add.graphics().setDepth(99).setScrollFactor(0);
  const overlay = new OverlayManager(scene);
  overlay.build();

  // ── Fog layer ────────────────────────────────────────────────────────────────
  const visibility = new VisibilityMap(WORLD_W, WORLD_H);
  const fogGOs: Phaser.GameObjects.Rectangle[] = [];
  const fogLayer = scene.add.layer().setDepth(10);
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const r = scene.add.rectangle(
        x * TILE_SIZE + TILE_SIZE / 2,
        y * TILE_SIZE + TILE_SIZE / 2,
        TILE_SIZE, TILE_SIZE,
        0x000000, 1,
      );
      fogLayer.add(r);
      fogGOs.push(r);
    }
  }
  const fogRenderer = new FogRenderer(fogGOs, theme.torchColor);

  return {
    lootRng, floor, player, enemies, items, props,
    bossRoomIdx,
    arenaRoomIdx:       roomIdxMap.get("arena")          ?? -1,
    eliteRoomIdx:       roomIdxMap.get("elite")          ?? -1,
    densityRoomIdx:     roomIdxMap.get("density")        ?? -1,
    bloodPortalRoomIdx: roomIdxMap.get("bloodPortal")    ?? -1,
    fleetingMerchantItems: outFleetingMerchantItems,
    exitRevealed, exitGO,
    shopItems: outShopItems,
    floorEvents,
    tileLayer, entityLayer, propGOs, itemGOs, enemyGOs, playerGO,
    npcs, npcGOs,
    fogGOs, fogRenderer, visibility,
    telegraphGfx, mapGfx, miniMapGfx, overlay,
  };
}
