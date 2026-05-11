import * as Phaser from "phaser";
import { TILE_SIZE } from "../config/phaserConfig";
import { Enemy, SKELETON_CONFIG, ORC_CONFIG, TROLL_CONFIG } from "../entities/Enemy";
import {
  ARTIFACT_KINDS, ARMOR_KINDS, BOOTS_KINDS, HELMET_KINDS, isPotionKind,
  makeItem, MELEE_KINDS, RELIC_KINDS, rollPotionQuantity, type Item, type ItemKind,
} from "../entities/Item";
import { makeProp, type Prop } from "../entities/Prop";
import { makeNpc, pickNpcKind, type NPC } from "../entities/NPC";
import { spawnProps } from "../entities/spawnProps";
import { rollTier } from "../entities/loot";
import { Player } from "../entities/Player";
import type { PlayerProgress } from "../entities/PlayerProgress";
import { applyEliteModifier, eliteChanceForDepth, spawnEnemies, spawnEliteRoom, spawnDensityRoom } from "../entities/spawnEnemies";
import { bossRoomIndex, spawnBoss } from "../entities/spawnBoss";
import { roomCenter, roomContains } from "../world/Room";
import { generateShopItems, type ShopItem } from "../entities/Shop";
import type { PhaserInputAdapter } from "../input/PhaserInputAdapter";
import { ENEMY_SCALE_MAP, WORLD_H, WORLD_W } from "../config/gameConstants";
import { getTheme } from "../config/floorTheme";
import { mulberry32, type Rng } from "../utils/rng";
import { generateDungeon } from "../world/DungeonGenerator";
import type { Floor } from "../world/Floor";
import { Tile } from "../world/Tile";
import { VisibilityMap } from "../world/Visibility";
import { TEX } from "../config/texKeys";
import { FogRenderer } from "./FogRenderer";
import { OverlayManager } from "./OverlayManager";
import { ENEMY_TEX_MAP, ITEM_TEX_MAP, NPC_TEX_MAP, PROP_TEX_MAP } from "./texMaps";

export interface FloorBuildInput {
  seed: number;
  depth: number;
  progress: PlayerProgress;
  inputAdapter: PhaserInputAdapter;
  enemyCooldownBonus?: number;
  portalEarly?: boolean;
  relicShop?: boolean;
}

export interface FloorBuildResult {
  lootRng: Rng;
  floor: Floor;
  player: Player;
  enemies: Enemy[];
  items: Item[];
  props: Prop[];
  bossRoomIdx: number;
  arenaRoomIdx: number;
  eliteRoomIdx: number;
  densityRoomIdx: number;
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

function spawnTreasureItems(
  floor: Floor,
  depth: number,
  items: Item[],
  rng: Rng,
  room: { x: number; y: number; w: number; h: number },
): void {
  const taken = new Set(items.map(i => `${i.pos.x},${i.pos.y}`));
  taken.add(`${floor.entrance.x},${floor.entrance.y}`);
  taken.add(`${floor.exit.x},${floor.exit.y}`);
  const allKinds: ReadonlyArray<ItemKind> = [
    "potion_hp", "potion_fury", "potion_tank", "potion_shield", "potion_agility",
    "bow", "dagger", "sword", "leather_armor", "chain_mail",
    "iron_helmet", "swift_boots",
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

export function buildFloor(scene: Phaser.Scene, input: FloorBuildInput): FloorBuildResult {
  const { seed, depth, progress, inputAdapter, enemyCooldownBonus = 0 } = input;

  const rng = mulberry32(seed ^ (depth * 0x9e3779b9));
  const lootRng = mulberry32(seed ^ (depth * 0x1337beef));
  const theme = getTheme(depth);
  const wallTex  = `tile_wall_${theme.id}`;
  const floorTex = `tile_floor_${theme.id}`;

  const isBossFloor = depth % 5 === 0;
  const floor = generateDungeon({ width: WORLD_W, height: WORLD_H, bossRoom: isBossFloor }, rng);
  const player = new Player(floor.entrance.x, floor.entrance.y, inputAdapter, {
    hp:      progress.hp,
    maxHp:   progress.maxHp,
    attack:  progress.attack,
    defense: progress.defense,
  });

  const bossRoomIdx = bossRoomIndex(floor);
  const bossIdx = bossRoomIdx;

  const exitRoomIdx = floor.rooms.findIndex(r =>
    roomContains(r, floor.exit.x, floor.exit.y),
  );

  const usedRooms = new Set<number>([0]);
  if (isBossFloor && bossIdx >= 0) usedRooms.add(bossIdx);
  if (exitRoomIdx >= 0) usedRooms.add(exitRoomIdx);
  const guaranteedFountainRoomIdx = isBossFloor && bossIdx > 1 ? bossIdx - 1 : -1;
  if (guaranteedFountainRoomIdx >= 0) usedRooms.add(guaranteedFountainRoomIdx);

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

  let treasureRoomIdx = -1;
  if (floor.rooms.length > 3) treasureRoomIdx = pickSpecialRoom(6);

  const fountainRoomIdx = guaranteedFountainRoomIdx >= 0
    ? guaranteedFountainRoomIdx
    : floor.rooms.length > 4 ? pickSpecialRoom(6) : -1;
  const merchantRoomIdx  = floor.rooms.length > 5 ? pickSpecialRoom(6) : -1;
  const arenaRoomIdx     = floor.rooms.length > 6 ? pickSpecialRoom() : -1;
  const artifactRoomIdx  = depth >= 5 && floor.rooms.length > 7 ? pickSpecialRoom(4) : -1;
  const relicRoomIdx     = depth >= 3 && floor.rooms.length > 8 ? pickSpecialRoom(4) : -1;
  const npcRoom1Idx      = floor.rooms.length > 5  ? pickSpecialRoom(4) : -1;
  const npcRoom2Idx      = floor.rooms.length > 7  ? pickSpecialRoom(4) : -1;
  const portalMinDepth   = input.portalEarly ? 5 : 8;
  const portalRoomIdx    = depth >= portalMinDepth && floor.rooms.length > 9 ? pickSpecialRoom(5) : -1;
  const eliteRoomIdx     = depth >= 5  && floor.rooms.length > 8  ? pickSpecialRoom(4) : -1;
  const densityRoomIdx   = depth >= 8  && floor.rooms.length > 9  ? pickSpecialRoom(4) : -1;

  const skipRooms: number[] = [0];
  if (isBossFloor && bossIdx >= 0) skipRooms.push(bossIdx);
  if (exitRoomIdx >= 0 && !skipRooms.includes(exitRoomIdx)) skipRooms.push(exitRoomIdx);
  if (treasureRoomIdx >= 0) skipRooms.push(treasureRoomIdx);
  if (fountainRoomIdx >= 0) skipRooms.push(fountainRoomIdx);
  if (merchantRoomIdx >= 0) skipRooms.push(merchantRoomIdx);
  if (artifactRoomIdx >= 0) skipRooms.push(artifactRoomIdx);
  if (relicRoomIdx >= 0) skipRooms.push(relicRoomIdx);
  if (npcRoom1Idx >= 0) skipRooms.push(npcRoom1Idx);
  if (npcRoom2Idx >= 0) skipRooms.push(npcRoom2Idx);
  if (portalRoomIdx >= 0) skipRooms.push(portalRoomIdx);
  if (eliteRoomIdx >= 0) skipRooms.push(eliteRoomIdx);
  if (densityRoomIdx >= 0) skipRooms.push(densityRoomIdx);

  const enemies = spawnEnemies(floor, rng, {
    minPerRoom: 0,
    maxPerRoom: 1 + Math.floor(depth * 0.7),
    depth,
    skipRoomIndices: skipRooms,
  });
  const boss = spawnBoss(floor, depth, rng);
  if (boss) enemies.push(boss);

  if (eliteRoomIdx >= 0) {
    for (const e of spawnEliteRoom(floor.rooms[eliteRoomIdx]!, floor, rng, depth)) enemies.push(e);
  }
  if (densityRoomIdx >= 0) {
    for (const e of spawnDensityRoom(floor.rooms[densityRoomIdx]!, floor, rng, depth)) enemies.push(e);
  }

  const items: Item[] = [];

  if (treasureRoomIdx >= 0) {
    spawnTreasureItems(floor, depth, items, rng, floor.rooms[treasureRoomIdx]!);
  }

  if (densityRoomIdx >= 0) {
    const dr = floor.rooms[densityRoomIdx]!;
    const dc = roomCenter(dr);
    if (floor.isWalkable(dc.x, dc.y)) {
      const equipKinds: ReadonlyArray<ItemKind> = [
        "dagger", "sword", "bow", "leather_armor", "chain_mail", "iron_helmet", "swift_boots",
      ];
      const kind = rng.pick(equipKinds);
      items.push(makeItem(dc.x, dc.y, kind, rollTier(depth, rng), 1));
    }
  }

  if (arenaRoomIdx >= 0) {
    const arenaRoom = floor.rooms[arenaRoomIdx]!;
    const arenaTaken = new Set(enemies.map(e => `${e.gridPos.x},${e.gridPos.y}`));
    arenaTaken.add(`${floor.entrance.x},${floor.entrance.y}`);
    arenaTaken.add(`${floor.exit.x},${floor.exit.y}`);
    const arenaPool = [SKELETON_CONFIG, ORC_CONFIG, TROLL_CONFIG] as const;
    for (let k = 0; k < 3; k++) {
      for (let a = 0; a < 20; a++) {
        const ex = arenaRoom.x + rng.int(0, arenaRoom.w);
        const ey = arenaRoom.y + rng.int(0, arenaRoom.h);
        const key = `${ex},${ey}`;
        if (arenaTaken.has(key) || !floor.isWalkable(ex, ey)) continue;
        arenaTaken.add(key);
        const arenaEnemy = new Enemy(ex, ey, rng.pick(arenaPool));
        if (depth >= 3 && rng.next() < eliteChanceForDepth(depth)) applyEliteModifier(arenaEnemy, rng);
        enemies.push(arenaEnemy);
        break;
      }
    }
  }

  if (artifactRoomIdx >= 0) {
    const ar = floor.rooms[artifactRoomIdx]!;
    const ac = roomCenter(ar);
    if (floor.isWalkable(ac.x, ac.y)) {
      items.push(makeItem(ac.x, ac.y, rng.pick(ARTIFACT_KINDS)));
    }
  }

  if (relicRoomIdx >= 0) {
    const rr = floor.rooms[relicRoomIdx]!;
    const rc = roomCenter(rr);
    if (floor.isWalkable(rc.x, rc.y)) {
      items.push(makeItem(rc.x, rc.y, rng.pick(RELIC_KINDS)));
    }
  }

  // ── NPCs ─────────────────────────────────────────────────────────────────
  const npcs: NPC[] = [];
  const usedNpcKinds = new Set<import("../entities/NPC").NpcKind>();
  for (const roomIdx of [npcRoom1Idx, npcRoom2Idx]) {
    if (roomIdx < 0) continue;
    const nr = floor.rooms[roomIdx]!;
    const nc = roomCenter(nr);
    if (floor.isWalkable(nc.x, nc.y)) {
      const kind = pickNpcKind(depth, rng, usedNpcKinds);
      usedNpcKinds.add(kind);
      npcs.push(makeNpc(nc.x, nc.y, kind));
    }
  }

  const propsSkip = [
    0,
    ...(isBossFloor && bossIdx >= 0 ? [bossIdx] : []),
    ...(fountainRoomIdx >= 0 ? [fountainRoomIdx] : []),
    ...(merchantRoomIdx >= 0 ? [merchantRoomIdx] : []),
    ...(artifactRoomIdx >= 0 ? [artifactRoomIdx] : []),
    ...(relicRoomIdx >= 0 ? [relicRoomIdx] : []),
  ];
  const props = spawnProps(floor, rng, { skipRoomIndices: propsSkip });
  const propGOs = new Map<Prop, Phaser.GameObjects.Image>();

  if (portalRoomIdx >= 0) {
    const pr = floor.rooms[portalRoomIdx]!;
    const pc = roomCenter(pr);
    if (floor.isWalkable(pc.x, pc.y)) props.push(makeProp(pc.x, pc.y, "portal"));
  }

  if (fountainRoomIdx >= 0) {
    const fr = floor.rooms[fountainRoomIdx]!;
    const fc = roomCenter(fr);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const fx = fc.x + dx;
        const fy = fc.y + dy;
        if (!roomContains(fr, fx, fy)) continue;
        floor.setTile(fx, fy, Tile.FLOOR);
        props.push(makeProp(fx, fy, "fountain"));
      }
    }
  }

  let shopItems: ShopItem[] = [];
  if (merchantRoomIdx >= 0) {
    shopItems = generateShopItems(lootRng, depth, input.relicShop);
    const mr = floor.rooms[merchantRoomIdx]!;
    const mc = roomCenter(mr);
    if (floor.isWalkable(mc.x, mc.y)) {
      const tentTiles = [
        { x: mc.x - 1, y: mc.y - 1 },
        { x: mc.x,     y: mc.y - 1 },
        { x: mc.x - 1, y: mc.y },
        { x: mc.x,     y: mc.y },
      ];
      for (const tile of tentTiles) {
        if (!roomContains(mr, tile.x, tile.y)) continue;
        floor.setTile(tile.x, tile.y, Tile.FLOOR);
        if (tile.x === mc.x && tile.y === mc.y) continue;
        props.push(makeProp(tile.x, tile.y, "merchant_tent"));
      }
      props.push(makeProp(mc.x, mc.y, "merchant"));
    }
  }

  for (const enemy of enemies) {
    enemy.cooldown = 0.1 + lootRng.next() * 0.2 + enemyCooldownBonus;
  }

  const exitRevealed = !isBossFloor || boss === null;
  if (!exitRevealed) {
    floor.setTile(floor.exit.x, floor.exit.y, Tile.FLOOR);
  }

  // ── tile layer ──────────────────────────────────────────────────
  const tileLayer = scene.add.layer();
  let exitGO: Phaser.GameObjects.Image | null = null;
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      const t = floor.getTile(x, y);
      const isExit = t === Tile.EXIT;
      const isHiddenExitPos = !exitRevealed && x === floor.exit.x && y === floor.exit.y;
      const key = t === Tile.WALL ? wallTex : (isExit && exitRevealed) ? TEX.EXIT : floorTex;
      const go = scene.add.image(x * TILE_SIZE, y * TILE_SIZE, key).setOrigin(0);
      if (isHiddenExitPos) exitGO = go;
      tileLayer.add(go);
    }
  }

  // ── entity layer ────────────────────────────────────────────────
  const entityLayer = scene.add.layer();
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
      .setScale(ENEMY_SCALE_MAP[e.kind]);
    if (e.elite) go.setTint(0xFFD700);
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

  // ── telegraph layer ─────────────────────────────────────────────
  const telegraphGfx = scene.add.graphics().setDepth(11);

  // ── map overlay ──────────────────────────────────────────────────
  const mapGfx = scene.add.graphics().setDepth(200).setScrollFactor(0);
  const miniMapGfx = scene.add.graphics().setDepth(99).setScrollFactor(0);

  // ── overlays ─────────────────────────────────────────────────────
  const overlay = new OverlayManager(scene);
  overlay.build();

  // ── fog layer ───────────────────────────────────────────────────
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
    bossRoomIdx, arenaRoomIdx, eliteRoomIdx, densityRoomIdx, exitRevealed, exitGO, shopItems,
    tileLayer, entityLayer, propGOs, itemGOs, enemyGOs, playerGO,
    npcs, npcGOs,
    fogGOs, fogRenderer, visibility,
    telegraphGfx, mapGfx, miniMapGfx, overlay,
  };
}
