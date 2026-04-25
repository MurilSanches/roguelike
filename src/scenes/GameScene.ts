import * as Phaser from "phaser";
import { SoundSystem } from "../audio/SoundSystem";
import { COLOR } from "../config/colors";
import { FOG_MAX_ALPHA, FOG_EXPLORED_ALPHA } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH, TILE_SIZE } from "../config/phaserConfig";
import type { Action } from "../core/Action";
import type { Actor } from "../entities/Actor";
import { Enemy, SKELETON_CONFIG, ORC_CONFIG, TROLL_CONFIG, type EnemyKind } from "../entities/Enemy";
import { armorDefBonus, ITEM_HEAL_AMOUNT, itemDisplayName, makeItem, weaponAtkBonus, type ArmorKind, type Item, type ItemKind, type MeleeKind } from "../entities/Item";
import { makeProp, TRAP_DAMAGE, type Prop, type PropKind } from "../entities/Prop";
import { spawnProps } from "../entities/spawnProps";
import { rollLoot } from "../entities/loot";
import { Player, PLAYER_TURN_COOLDOWN } from "../entities/Player";
import { addXp, createProgress, type PlayerProgress } from "../entities/PlayerProgress";
import { spawnEnemies } from "../entities/spawnEnemies";
import { bossRoomIndex, spawnBoss } from "../entities/spawnBoss";
import { roomCenter, roomContains } from "../world/Room";
import { spawnItems } from "../entities/spawnItems";
import { generateShopItems, type ShopItem } from "../entities/Shop";
import { PhaserInputAdapter } from "../input/PhaserInputAdapter";
import { resolveAttack, type AttackResult } from "../systems/CombatSystem";
import { decideGoblin, decideLich, decideDragon, hasLineOfSight, LICH_SPECIAL_COOLDOWN, DRAGON_SPECIAL_COOLDOWN } from "../systems/AISystem";
import { buildAttackTiles } from "../systems/AttackPatterns";
import { manhattan } from "../utils/math";
import { bresenhamLine } from "../utils/grid";
import { healStats } from "../entities/Stats";
import { MessageLog } from "../ui/MessageLog";
import { mulberry32, randomSeed, type Rng } from "../utils/rng";
import { loadVolume } from "../scenes/OptionsScene";
import { generateDungeon } from "../world/DungeonGenerator";
import type { Floor } from "../world/Floor";
import { Tile } from "../world/Tile";
import { SIGHT_RADIUS, VIS, VisibilityMap } from "../world/Visibility";
import { TEX } from "./BootScene";
import { GameHUD } from "./GameHUD";
import { OverlayManager } from "./OverlayManager";
import type { GameOverData } from "./GameOverScene";

// ── world ────────────────────────────────────────────────────────
const WORLD_W = 60;
const WORLD_H = 36;

// ── combat ───────────────────────────────────────────────────────
const ATTACK_TELEGRAPH_S = 0.6;
const BUFF_ATK           = 3;
const BUFF_TURNS         = 10;
const FURY_TURNS         = 5;
const TANK_DEF           = 2;
const TANK_TURNS         = 8;
const BOW_RANGE          = 6;
const GAME_OVER_DELAY    = 800;

// ── camera ───────────────────────────────────────────────────────
const BOSS_ZOOM_IN     = 2.5;
const ZOOM_TRANS_MS    = 1400;
const SHAKE_MS         = 160;
const SHAKE_BOSS_MS    = 280;
const SHAKE_INT        = 0.004;
const SHAKE_BOSS_INT   = 0.009;

// ── projectiles ──────────────────────────────────────────────────
const PROJ_SPEED_TILES = 10;
const PROJ_MIN_S       = 0.12;
const PROJ_SIZE_PX     = 6;

// ── AI ───────────────────────────────────────────────────────────
const AI_NOISE_DIST   = 4;
const AI_NOISE_CHANCE = 0.2;

// ── lookup maps (switch-case → Record) ──────────────────────────
const ENEMY_COOLDOWN_S: Record<EnemyKind, number> = {
  goblin:   0.55,
  orc:      0.80,
  troll:    1.00,
  skeleton: 0.65,
  lich:     0.90,
  dragon:   1.10,
};

const ENEMY_TEX_MAP: Record<EnemyKind, string> = {
  goblin:   TEX.GOBLIN,
  orc:      TEX.ORC,
  troll:    TEX.TROLL,
  skeleton: TEX.SKELETON,
  lich:     TEX.LICH,
  dragon:   TEX.DRAGON,
};

const ENEMY_SCALE_MAP: Record<EnemyKind, number> = {
  goblin:   1.00,
  orc:      1.15,
  troll:    1.30,
  skeleton: 1.00,
  lich:     1.25,
  dragon:   1.50,
};

const ENEMY_PARTICLE_COLOR: Record<EnemyKind, number> = {
  goblin:   COLOR.GOBLIN_BORDER,
  orc:      COLOR.ORC_BORDER,
  troll:    COLOR.TROLL_BORDER,
  skeleton: COLOR.SKELETON_BORDER,
  lich:     COLOR.LICH_BORDER,
  dragon:   COLOR.DRAGON_BORDER,
};

const ENEMY_LABEL: Record<EnemyKind, string> = {
  goblin:   "goblin",
  orc:      "orc",
  troll:    "troll",
  skeleton: "esqueleto",
  lich:     "lich",
  dragon:   "dragão",
};

const ITEM_TEX_MAP: Record<ItemKind, string> = {
  potion_hp:     TEX.POTION,
  potion_fury:   TEX.POTION_FURY,
  potion_tank:   TEX.POTION_TANK,
  bow:           TEX.BOW,
  dagger:        TEX.DAGGER,
  sword:         TEX.SWORD,
  leather_armor: TEX.LEATHER,
  chain_mail:    TEX.CHAIN,
};

const PROP_TEX_MAP: Record<PropKind, string> = {
  box:      TEX.BOX,
  trap:     TEX.TRAP,
  torch:    TEX.TORCH,
  fountain: TEX.FOUNTAIN,
  merchant: TEX.MERCHANT,
};

// ─────────────────────────────────────────────────────────────────

interface PendingAttack {
  attacker: Enemy;
  targetTiles: ReadonlyArray<{ x: number; y: number }>;
  elapsed: number;
  duration: number;
  isRanged: boolean;
  kind?: "breath";
}

interface Projectile {
  attacker: Enemy;
  targetTile: { x: number; y: number };
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  elapsed: number;
  duration: number;
  go: Phaser.GameObjects.Rectangle;
}

export interface GameSceneData {
  seed?: number;
  depth?: number;
  progress?: PlayerProgress;
}

export class GameScene extends Phaser.Scene {
  // ── game state ──────────────────────────────────────────────
  private seed!: number;
  private depth!: number;
  private progress!: PlayerProgress;
  private floor!: Floor;
  private player!: Player;
  private enemies!: Enemy[];
  private items!: Item[];
  private log!: MessageLog;

  // ── phaser objects ───────────────────────────────────────────
  private inputAdapter!: PhaserInputAdapter;
  private tileLayer!: Phaser.GameObjects.Layer;
  private entityLayer!: Phaser.GameObjects.Layer;

  private playerGO!: Phaser.GameObjects.Image;
  private enemyGOs: Map<Enemy, Phaser.GameObjects.Image> = new Map();
  private itemGOs: Map<Item, Phaser.GameObjects.Image> = new Map();
  private fogGOs: Phaser.GameObjects.Rectangle[] = [];
  private visibility!: VisibilityMap;

  private lootRng!: Rng;
  private sounds!: SoundSystem;

  // props
  private props: Prop[] = [];
  private propGOs: Map<Prop, Phaser.GameObjects.Image> = new Map();

  // real-time combat
  private pendingAttacks: PendingAttack[] = [];
  private projectiles: Projectile[] = [];
  private telegraphGfx!: Phaser.GameObjects.Graphics;
  private gameOverScheduled = false;
  private descending = false;

  // AI
  private lastPlayerDir: { x: number; y: number } | null = null;

  // special rooms
  private bossRoomIdx = -1;
  private arenaRoomIdx = -1;
  private arenaCleared = false;
  private fountainMode = false;
  private pendingFountain: Prop | null = null;
  private shopMode = false;
  private shopItems: ShopItem[] = [];

  // player buffs
  private playerBuffTurns    = 0;
  private playerDefBuffTurns = 0;

  // inventory
  private inventoryMode = false;

  // global map
  private mapMode = false;
  private mapGfx!: Phaser.GameObjects.Graphics;

  // hud & overlays
  private hud!: GameHUD;
  private overlay!: OverlayManager;

  // aim mode
  private aimMode = false;
  private aimCursor = { x: 0, y: 0 };
  private aimOverlay!: Phaser.GameObjects.Graphics;
  private get bowRange(): number {
    return this.progress.equipped.ranged === "bow" ? BOW_RANGE : 0;
  }

  // input
  private keyQ!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keyR!: Phaser.Input.Keyboard.Key;
  private keyI!: Phaser.Input.Keyboard.Key;
  private keyM!: Phaser.Input.Keyboard.Key;
  private keyN!: Phaser.Input.Keyboard.Key;
  private keyF!: Phaser.Input.Keyboard.Key;
  private keyH!: Phaser.Input.Keyboard.Key;
  private keyB!: Phaser.Input.Keyboard.Key;
  private key1!: Phaser.Input.Keyboard.Key;
  private key2!: Phaser.Input.Keyboard.Key;
  private key3!: Phaser.Input.Keyboard.Key;
  private keyEnter!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;
  private aimCursorKeys!: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: GameSceneData): void {
    this.seed  = data.seed ?? randomSeed();
    this.depth = data.depth ?? 1;
    this.progress = data.progress ?? createProgress();
    this.progress.depth = this.depth;
  }

  create(): void {
    this.enemyGOs = new Map();
    this.itemGOs  = new Map();
    this.log = new MessageLog(50);
    this.inputAdapter = new PhaserInputAdapter(this);
    const audioCtx = (this.sound as Phaser.Sound.WebAudioSoundManager).context;
    this.sounds = new SoundSystem(audioCtx);
    this.sounds.setVolume(loadVolume());
    this.sounds.startAmbient();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.sounds.stopAmbient());

    this.keyQ     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.keyE     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyR     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.keyI     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.keyM     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.keyN     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.N);
    this.keyF     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.F);
    this.keyEnter = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.keyEsc   = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.key1     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
    this.key2     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
    this.key3     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.THREE);
    this.keyH     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.H);
    this.keyB     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.aimCursorKeys = this.input.keyboard!.createCursorKeys();
    this.aimOverlay = this.add.graphics().setDepth(15);
    this.aimMode = false;

    this.buildFloor();
    this.hud = new GameHUD(this);
    this.hud.build();

    if (this.depth % 10 === 0) {
      this.log.push(`Andar ${this.depth}. O DRAGÃO aguarda...`, "death");
    } else if (this.depth % 5 === 0) {
      this.log.push(`Andar ${this.depth}. O LICH aguarda...`, "death");
    } else {
      this.log.push(`Andar ${this.depth}. Cuidado com os goblins.`, "info");
    }
    this.cameras.main.startFollow(this.playerGO, true, 0.1, 0.1);
    if (this.depth % 5 === 0) {
      this.cameras.main.setZoom(BOSS_ZOOM_IN);
      this.cameras.main.zoomTo(1.0, ZOOM_TRANS_MS, "Sine.easeOut");
    } else {
      this.cameras.main.setZoom(1);
    }
    this.cameras.main.fadeIn(300, 0, 0, 0);
  }

  private buildFloor(): void {
    this.pendingAttacks     = [];
    this.projectiles        = [];
    this.gameOverScheduled  = false;
    this.descending         = false;
    this.lastPlayerDir      = null;
    this.playerBuffTurns    = 0;
    this.playerDefBuffTurns = 0;
    this.inventoryMode      = false;
    this.arenaCleared       = false;
    this.fountainMode       = false;
    this.pendingFountain    = null;
    this.shopMode           = false;
    this.shopItems          = [];

    const rng = mulberry32(this.seed ^ (this.depth * 0x9e3779b9));
    this.lootRng = mulberry32(this.seed ^ (this.depth * 0x1337beef));

    this.floor  = generateDungeon({ width: WORLD_W, height: WORLD_H }, rng);
    this.player = new Player(this.floor.entrance.x, this.floor.entrance.y, this.inputAdapter, {
      hp:      this.progress.hp,
      maxHp:   this.progress.maxHp,
      attack:  this.progress.attack,
      defense: this.progress.defense,
    });

    const isBossFloor = this.depth % 5 === 0;
    this.bossRoomIdx = bossRoomIndex(this.floor);
    const bossIdx = this.bossRoomIdx;

    const exitRoomIdx = this.floor.rooms.findIndex(r =>
      roomContains(r, this.floor.exit.x, this.floor.exit.y),
    );

    const usedRooms = new Set<number>([0]);
    if (isBossFloor && bossIdx >= 0) usedRooms.add(bossIdx);
    if (exitRoomIdx >= 0) usedRooms.add(exitRoomIdx);

    const specialCandidates = this.floor.rooms
      .map((_, i) => i)
      .filter(i => !usedRooms.has(i));

    const pickSpecialRoom = (): number => {
      if (specialCandidates.length === 0) return -1;
      const idx = rng.int(0, specialCandidates.length);
      return specialCandidates.splice(idx, 1)[0]!;
    };

    let treasureRoomIdx = -1;
    if (this.floor.rooms.length > 3) treasureRoomIdx = pickSpecialRoom();

    const fountainRoomIdx = this.floor.rooms.length > 4 ? pickSpecialRoom() : -1;
    const merchantRoomIdx = this.floor.rooms.length > 5 ? pickSpecialRoom() : -1;
    this.arenaRoomIdx     = this.floor.rooms.length > 6 ? pickSpecialRoom() : -1;

    const skipRooms: number[] = [0];
    if (isBossFloor && bossIdx >= 0) skipRooms.push(bossIdx);
    if (exitRoomIdx >= 0 && !skipRooms.includes(exitRoomIdx)) skipRooms.push(exitRoomIdx);
    if (treasureRoomIdx >= 0) skipRooms.push(treasureRoomIdx);

    this.enemies = spawnEnemies(this.floor, rng, {
      minPerRoom: 0,
      maxPerRoom: 1 + Math.floor(this.depth * 0.7),
      depth: this.depth,
      skipRoomIndices: skipRooms,
    });
    const boss = spawnBoss(this.floor, this.depth, rng);
    if (boss) this.enemies.push(boss);
    this.items = spawnItems(this.floor, rng);

    if (treasureRoomIdx >= 0) {
      this.spawnTreasureItems(this.floor.rooms[treasureRoomIdx]!, rng);
    }

    if (this.arenaRoomIdx >= 0) {
      const arenaRoom = this.floor.rooms[this.arenaRoomIdx]!;
      const arenaTaken = new Set(this.enemies.map(e => `${e.gridPos.x},${e.gridPos.y}`));
      arenaTaken.add(`${this.floor.entrance.x},${this.floor.entrance.y}`);
      arenaTaken.add(`${this.floor.exit.x},${this.floor.exit.y}`);
      const arenaPool = [SKELETON_CONFIG, ORC_CONFIG, TROLL_CONFIG] as const;
      for (let k = 0; k < 3; k++) {
        for (let a = 0; a < 20; a++) {
          const ex = arenaRoom.x + rng.int(0, arenaRoom.w);
          const ey = arenaRoom.y + rng.int(0, arenaRoom.h);
          const key = `${ex},${ey}`;
          if (arenaTaken.has(key) || !this.floor.isWalkable(ex, ey)) continue;
          arenaTaken.add(key);
          this.enemies.push(new Enemy(ex, ey, rng.pick(arenaPool)));
          break;
        }
      }
    }

    const propsSkip = [0, ...(isBossFloor && bossIdx >= 0 ? [bossIdx] : [])];
    this.props = spawnProps(this.floor, rng, { skipRoomIndices: propsSkip });
    this.propGOs = new Map();

    if (fountainRoomIdx >= 0) {
      const fr = this.floor.rooms[fountainRoomIdx]!;
      const fc = roomCenter(fr);
      if (this.floor.isWalkable(fc.x, fc.y)) {
        this.props.push(makeProp(fc.x, fc.y, "fountain"));
      }
    }

    if (merchantRoomIdx >= 0) {
      this.shopItems = generateShopItems(this.lootRng);
      const mr = this.floor.rooms[merchantRoomIdx]!;
      const mc = roomCenter(mr);
      if (this.floor.isWalkable(mc.x, mc.y)) {
        this.props.push(makeProp(mc.x, mc.y, "merchant"));
      }
    }

    for (const enemy of this.enemies) {
      enemy.cooldown = this.lootRng.next() * ENEMY_COOLDOWN_S[enemy.kind];
    }

    // ── tile layer ──────────────────────────────────────────────
    if (this.tileLayer) this.tileLayer.destroy();
    this.tileLayer = this.add.layer();
    for (let y = 0; y < this.floor.height; y++) {
      for (let x = 0; x < this.floor.width; x++) {
        const t = this.floor.getTile(x, y);
        const key = t === Tile.WALL ? TEX.WALL : t === Tile.EXIT ? TEX.EXIT : TEX.FLOOR;
        this.tileLayer.add(this.add.image(x * TILE_SIZE, y * TILE_SIZE, key).setOrigin(0));
      }
    }

    // ── entity layer ────────────────────────────────────────────
    if (this.entityLayer) this.entityLayer.destroy();
    this.entityLayer = this.add.layer();

    for (const prop of this.props) {
      const go = this.add.image(prop.pos.x * TILE_SIZE, prop.pos.y * TILE_SIZE, PROP_TEX_MAP[prop.kind]).setOrigin(0);
      this.propGOs.set(prop, go);
      this.entityLayer.add(go);
    }
    for (const item of this.items) {
      const go = this.add.image(item.pos.x * TILE_SIZE, item.pos.y * TILE_SIZE, ITEM_TEX_MAP[item.kind]).setOrigin(0);
      this.itemGOs.set(item, go);
      this.entityLayer.add(go);
    }
    for (const e of this.enemies) {
      const go = this.add.image(e.gridPos.x * TILE_SIZE, e.gridPos.y * TILE_SIZE, ENEMY_TEX_MAP[e.kind])
        .setOrigin(0)
        .setScale(ENEMY_SCALE_MAP[e.kind]);
      this.enemyGOs.set(e, go);
      this.entityLayer.add(go);
    }
    this.playerGO = this.add.image(
      this.player.gridPos.x * TILE_SIZE, this.player.gridPos.y * TILE_SIZE, TEX.PLAYER,
    ).setOrigin(0);
    this.entityLayer.add(this.playerGO);

    this.cameras.main.setBounds(0, 0, WORLD_W * TILE_SIZE, WORLD_H * TILE_SIZE);

    // ── telegraph layer ─────────────────────────────────────────
    if (this.telegraphGfx) this.telegraphGfx.destroy();
    this.telegraphGfx = this.add.graphics().setDepth(11);

    // ── map overlay ──────────────────────────────────────────────
    if (this.mapGfx) this.mapGfx.destroy();
    this.mapGfx = this.add.graphics().setDepth(200).setScrollFactor(0);
    this.mapMode = false;

    // ── overlays ─────────────────────────────────────────────────
    this.overlay = new OverlayManager(this);
    this.overlay.build();

    // ── fog layer ───────────────────────────────────────────────
    this.visibility = new VisibilityMap(WORLD_W, WORLD_H);
    this.fogGOs = [];
    const fogLayer = this.add.layer().setDepth(10);
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        const r = this.add.rectangle(
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          TILE_SIZE, TILE_SIZE,
          0x000000, 1,
        );
        fogLayer.add(r);
        this.fogGOs.push(r);
      }
    }
    this.recomputeFov();
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;

    if (Phaser.Input.Keyboard.JustDown(this.keyM)) {
      this.mapMode = !this.mapMode;
      if (!this.mapMode) this.mapGfx.clear();
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyN)) {
      const muted = this.sounds.toggleMute();
      this.log.push(muted ? "Som desligado. [N] para religar." : "Som ligado.", "info");
    }

    if (this.mapMode) {
      if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
        this.mapMode = false;
        this.mapGfx.clear();
      }
      this.drawMapOverlay();
    } else if (this.inventoryMode) {
      this.overlay.drawInventory();
      if (Phaser.Input.Keyboard.JustDown(this.keyEsc) || Phaser.Input.Keyboard.JustDown(this.keyI)) {
        this.inventoryMode = false;
        this.overlay.close();
      }
    } else if (this.fountainMode) {
      this.overlay.drawFountain();
      if (Phaser.Input.Keyboard.JustDown(this.keyH)) {
        this.useFountainHeal();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyB)) {
        this.useFountainBuff();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
        this.fountainMode = false;
        this.pendingFountain = null;
        this.overlay.close();
      }
    } else if (this.shopMode) {
      this.overlay.drawShop();
      this.handleShopInput();
    } else {
      if (Phaser.Input.Keyboard.JustDown(this.keyI)) {
        this.inventoryMode = true;
        this.overlay.showLines(this.buildInventoryLines());
        this.overlay.drawInventory();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyQ)) {
        this.tryUsePotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyE)) {
        this.tryUseFuryPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyR)) {
        this.tryUseTankPotion();
      }

      if (this.aimMode) {
        this.handleAimInput();
        this.drawAimOverlay();
      } else {
        if (Phaser.Input.Keyboard.JustDown(this.keyF) && this.progress.equipped.ranged === "bow") {
          this.enterAimMode();
        } else {
          const action = this.player.update(dt);
          if (action && !this.player.isDead) {
            const consumed = this.resolvePlayerAction(action);
            if (consumed) {
              this.player.cooldown = PLAYER_TURN_COOLDOWN;
              this.log.advanceTurn();
              this.progress.turns += 1;
              if (this.playerBuffTurns > 0) {
                this.playerBuffTurns--;
                if (this.playerBuffTurns === 0) {
                  this.player.stats.attack -= BUFF_ATK;
                  this.log.push("O buff de ATK expirou.", "info");
                }
              }
              if (this.playerDefBuffTurns > 0) {
                this.playerDefBuffTurns--;
                if (this.playerDefBuffTurns === 0) {
                  this.player.stats.defense -= TANK_DEF;
                  this.log.push("O buff de DEF expirou.", "info");
                }
              }

              const { x, y } = this.player.gridPos;
              this.recomputeFov();

              if (action.kind === "move" && this.floor.getTile(x, y) === Tile.EXIT) {
                const bossAlive = this.enemies.some(
                  e => (e.kind === "lich" || e.kind === "dragon") && !e.isDead,
                );
                if (bossAlive) {
                  this.log.push("Derrote o boss para sair!", "bad");
                } else {
                  this.descending = true;
                  this.pendingAttacks = [];
                  for (const p of this.projectiles) p.go.destroy();
                  this.projectiles = [];
                  this.cameras.main.fade(400, 0, 0, 0, false, (_cam: unknown, t: number) => {
                    if (t === 1) this.descend();
                  });
                  return;
                }
              }

              this.checkItemPickup();
              this.checkSpecialProps();
              this.checkArena();
            }
          }
        }
      }
    }

    for (let i = 0; i < this.enemies.length; i++) this.enemies[i]!.update(dt);

    this.tickEnemies(dt);
    this.tickPendingAttacks(dt);
    this.tickProjectiles(dt);

    this.playerGO.x = this.player.renderPos.x * TILE_SIZE;
    this.playerGO.y = this.player.renderPos.y * TILE_SIZE;
    for (const [enemy, go] of this.enemyGOs) {
      go.x = enemy.renderPos.x * TILE_SIZE;
      go.y = enemy.renderPos.y * TILE_SIZE;
      const vis = this.visibility.get(enemy.gridPos.x, enemy.gridPos.y);
      go.setVisible(vis === VIS.VISIBLE);
    }
    for (const [prop, go] of this.propGOs) {
      const vis = this.visibility.get(prop.pos.x, prop.pos.y);
      go.setVisible(vis !== VIS.HIDDEN && prop.alive);
    }
    for (const [item, go] of this.itemGOs) {
      const vis = this.visibility.get(item.pos.x, item.pos.y);
      go.setVisible(vis !== VIS.HIDDEN);
    }

    this.hud.update({
      depth: this.depth,
      player: this.player,
      progress: this.progress,
      enemies: this.enemies,
      sounds: this.sounds,
      aimMode: this.aimMode,
      playerBuffTurns: this.playerBuffTurns,
      buffAtk: BUFF_ATK,
      playerDefBuffTurns: this.playerDefBuffTurns,
      buffDef: TANK_DEF,
      log: this.log,
    });
  }

  private tryUsePotion(): void {
    if (this.progress.potions <= 0) {
      this.log.push("Sem poções.", "bad");
      return;
    }
    if (this.player.stats.hp >= this.player.stats.maxHp) {
      this.log.push("HP já está cheio.", "info");
      return;
    }
    this.progress.potions -= 1;
    const healed = healStats(this.player.stats, ITEM_HEAL_AMOUNT.potion_hp);
    this.log.push(`Você bebe uma poção. +${healed} HP.`, "good");
  }

  private checkItemPickup(): void {
    const { x, y } = this.player.gridPos;
    for (const item of this.items) {
      if (item.collected) continue;
      if (item.pos.x !== x || item.pos.y !== y) continue;
      item.collected = true;
      this.sounds.playPickup();
      this.spawnParticles(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 0xe06cf0, 10, 350);
      if (item.kind === "potion_hp") {
        this.progress.potions += 1;
        this.log.push("Você pega uma poção de cura.", "good");
      } else if (item.kind === "potion_fury") {
        this.progress.potionsFury += 1;
        this.log.push("Você pega uma poção de fúria.", "good");
      } else if (item.kind === "potion_tank") {
        this.progress.potionsTank += 1;
        this.log.push("Você pega uma poção de escudo.", "good");
      } else if (item.kind === "leather_armor" || item.kind === "chain_mail") {
        this.equipArmor(item.kind);
      } else if (item.kind === "bow") {
        this.equipRanged("bow");
      } else {
        this.equipMelee(item.kind as MeleeKind);
      }
      const go = this.itemGOs.get(item);
      if (go) {
        this.tweens.add({ targets: go, alpha: 0, y: go.y - 8, duration: 300, onComplete: () => go.destroy() });
        this.itemGOs.delete(item);
      }
    }
    this.items = this.items.filter((it) => !it.collected);
  }

  private resolvePlayerAction(action: Action): boolean {
    if (action.kind === "wait") return true;
    if (action.kind === "move") {
      const tx = this.player.gridPos.x + action.dx;
      const ty = this.player.gridPos.y + action.dy;
      const target = this.actorAt(tx, ty);
      if (target && target !== this.player) { this.performAttack(this.player, target); return true; }
      const box = this.propAt(tx, ty, "box");
      if (box) { this.destroyBox(box); return true; }
      if (this.floor.isWalkable(tx, ty)) {
        this.lastPlayerDir = { x: action.dx, y: action.dy };
        this.player.commitMove(action.dx, action.dy);
        this.sounds.playStep();
        this.checkTrapTrigger();
        return true;
      }
      return false;
    }
    if (action.kind === "attack") {
      const target = this.actorAt(action.target.x, action.target.y);
      if (target && target !== this.player) { this.performAttack(this.player, target); return true; }
      return false;
    }
    return false;
  }

  private tickEnemies(dt: number): void {
    if (this.gameOverScheduled || this.descending || this.mapMode) return;

    for (const enemy of this.enemies) {
      if (enemy.isDead) continue;

      enemy.cooldown -= dt;
      if (enemy.cooldown > 0) continue;

      enemy.cooldown = ENEMY_COOLDOWN_S[enemy.kind];

      if (enemy.regenPerTurn > 0 && enemy.stats.hp < enemy.stats.maxHp) {
        enemy.stats.hp = Math.min(enemy.stats.maxHp, enemy.stats.hp + enemy.regenPerTurn);
      }

      if (enemy.kind === "lich") {
        if (enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp / 2) {
          enemy.phase = 2;
          this.log.push("O Lich entra em fúria!", "death");
        }
      }
      if ((enemy.kind === "lich" || enemy.kind === "dragon") && enemy.specialCooldown > 0) {
        enemy.specialCooldown--;
      }

      const baseCtx = {
        self: enemy.gridPos,
        player: this.player.gridPos,
        sightRange: enemy.sightRange,
        isWalkable: (x: number, y: number) => this.floor.isWalkable(x, y),
        isBlockedByActor: (x: number, y: number) => this.actorAt(x, y) !== null || this.propBlocksAt(x, y),
        rangedRange: enemy.rangedRange,
      };
      const action =
        enemy.kind === "lich"
          ? decideLich({
              ...baseCtx,
              hp: enemy.stats.hp,
              maxHp: enemy.stats.maxHp,
              phase: enemy.phase,
              specialCooldown: enemy.specialCooldown,
              nearbyFree: (x, y) => this.nearbyFreeForSummon(x, y),
              teleportTarget: () => this.lichTeleportTarget(),
            })
          : enemy.kind === "dragon"
            ? decideDragon({ ...baseCtx, specialCooldown: enemy.specialCooldown })
            : decideGoblin(baseCtx);

      if (action.kind === "move") {
        let mdx = action.dx;
        let mdy = action.dy;
        if (manhattan(enemy.gridPos, this.player.gridPos) > AI_NOISE_DIST && Math.random() < AI_NOISE_CHANCE) {
          const DIRS4 = [[1,0],[-1,0],[0,1],[0,-1]] as const;
          const r = DIRS4[Math.floor(Math.random() * 4)]!;
          mdx = r[0]; mdy = r[1];
        }
        const tx = enemy.gridPos.x + mdx;
        const ty = enemy.gridPos.y + mdy;
        if (this.floor.isWalkable(tx, ty) && !this.actorAt(tx, ty)) {
          enemy.commitMove(mdx, mdy);
        }
      } else if (action.kind === "attack") {
        const isRanged = (enemy.rangedRange ?? 0) > 0
          && manhattan(enemy.gridPos, action.target) > 1;
        if (isRanged) {
          this.launchProjectile(enemy, action.target.x, action.target.y);
        } else if (this.actorAt(action.target.x, action.target.y) !== null || enemy.kind === "troll") {
          this.pendingAttacks.push({
            attacker: enemy,
            targetTiles: buildAttackTiles(enemy.kind, enemy.gridPos, action.target, this.lastPlayerDir),
            elapsed: 0,
            duration: ATTACK_TELEGRAPH_S,
            isRanged: false,
          });
        }
      } else if (action.kind === "summon") {
        this.resolveSummon(enemy, action.pos.x, action.pos.y);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(this.depth / 10));
      } else if (action.kind === "aoe") {
        this.resolveAoe(enemy, action.radius);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(this.depth / 10));
        if (this.player.isDead) { this.scheduleGameOver(); return; }
      } else if (action.kind === "breath") {
        const pts = bresenhamLine(enemy.gridPos.x, enemy.gridPos.y, action.target.x, action.target.y);
        this.pendingAttacks.push({
          attacker: enemy,
          targetTiles: pts,
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 1.5,
          isRanged: false,
          kind: "breath",
        });
        enemy.specialCooldown = Math.max(2, DRAGON_SPECIAL_COOLDOWN - Math.floor(this.depth / 10));
      } else if (action.kind === "teleport") {
        const pos = action.pos;
        if (this.floor.isWalkable(pos.x, pos.y) && !this.actorAt(pos.x, pos.y)) {
          enemy.gridPos.x = pos.x;
          enemy.gridPos.y = pos.y;
          enemy.renderPos.x = pos.x;
          enemy.renderPos.y = pos.y;
          enemy.specialCooldown = LICH_SPECIAL_COOLDOWN;
          this.log.push("O Lich se teleporta!", "death");
          this.spawnParticles(
            pos.x * TILE_SIZE + TILE_SIZE / 2, pos.y * TILE_SIZE + TILE_SIZE / 2,
            0x9c64f0, 12, 400,
          );
        }
      }
    }

    this.pruneDead();
  }

  private tickPendingAttacks(dt: number): void {
    if (this.gameOverScheduled || this.descending || this.mapMode) {
      this.telegraphGfx?.clear();
      return;
    }

    let i = 0;
    while (i < this.pendingAttacks.length) {
      const pa = this.pendingAttacks[i]!;
      pa.elapsed += dt;

      if (pa.elapsed >= pa.duration) {
        if (!pa.attacker.isDead) {
          if (pa.kind === "breath") {
            this.log.push("O Dragão solta fogo!", "death");
            this.sounds.playBreath();
            const g = this.add.graphics().setDepth(20);
            g.fillStyle(COLOR.DRAGON_BREATH, 0.55);
            for (const tile of pa.targetTiles) {
              g.fillRect(tile.x * TILE_SIZE, tile.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            }
            this.tweens.add({ targets: g, alpha: 0, duration: 600, onComplete: () => g.destroy() });
          }
          for (const tile of pa.targetTiles) {
            const target = this.actorAt(tile.x, tile.y);
            if (target && target !== pa.attacker) {
              if (pa.isRanged) {
                this.spawnProjectile(pa.attacker.gridPos.x, pa.attacker.gridPos.y, tile.x, tile.y);
              }
              this.performAttack(pa.attacker, target);
              if (this.player.isDead) { this.scheduleGameOver(); }
            }
          }
        }
        this.pendingAttacks.splice(i, 1);
      } else {
        i++;
      }
    }

    this.drawTelegraphs();
    this.pruneDead();
  }

  private drawTelegraphs(): void {
    this.telegraphGfx.clear();
    for (const pa of this.pendingAttacks) {
      const progress = pa.elapsed / pa.duration;
      for (const tile of pa.targetTiles) {
        if (this.visibility.get(tile.x, tile.y) !== VIS.VISIBLE) continue;
        const alpha = 0.15 + progress * 0.55;
        this.telegraphGfx.fillStyle(0xff2200, alpha);
        this.telegraphGfx.fillRect(tile.x * TILE_SIZE, tile.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        const barW = Math.floor(TILE_SIZE * progress);
        this.telegraphGfx.fillStyle(0xff6600, 0.9);
        this.telegraphGfx.fillRect(tile.x * TILE_SIZE, (tile.y + 1) * TILE_SIZE - 4, barW, 4);
      }
    }
  }

  private propAt(x: number, y: number, kind?: PropKind): Prop | null {
    for (const prop of this.props) {
      if (!prop.alive || prop.pos.x !== x || prop.pos.y !== y) continue;
      if (kind !== undefined && prop.kind !== kind) continue;
      return prop;
    }
    return null;
  }

  private propBlocksAt(x: number, y: number): boolean {
    return this.props.some(p => p.alive && p.kind === "box" && p.pos.x === x && p.pos.y === y);
  }

  private destroyBox(box: Prop): void {
    box.alive = false;
    this.log.push("Você destrói uma caixa.", "info");
    this.sounds.playHit();
    const go = this.propGOs.get(box);
    if (go) {
      this.tweens.add({ targets: go, alpha: 0, scaleX: 1.4, scaleY: 1.4, duration: 180, onComplete: () => go.destroy() });
      this.propGOs.delete(box);
    }
    if (this.lootRng.next() < 0.4) {
      const kinds: ReadonlyArray<ItemKind> = ["potion_hp", "dagger", "bow", "leather_armor"];
      this.spawnLootDrop(box.pos.x, box.pos.y, this.lootRng.pick(kinds));
    }
  }

  private checkTrapTrigger(): void {
    const { x, y } = this.player.gridPos;
    const trap = this.propAt(x, y, "trap");
    if (!trap) return;
    trap.alive = false;
    this.player.stats.hp -= TRAP_DAMAGE;
    this.log.push(`Armadilha! ${TRAP_DAMAGE} de dano.`, "death");
    this.sounds.playHit();
    this.cameras.main.shake(140, 0.004);
    this.spawnParticles(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, COLOR.TRAP_BORDER, 8, 300);
    const go = this.propGOs.get(trap);
    if (go) {
      this.tweens.add({ targets: go, alpha: 0, duration: 250, onComplete: () => go.destroy() });
      this.propGOs.delete(trap);
    }
    if (this.player.isDead) this.scheduleGameOver();
  }

  private spawnTreasureItems(room: { x: number; y: number; w: number; h: number }, rng: Rng): void {
    const taken = new Set(this.items.map(i => `${i.pos.x},${i.pos.y}`));
    taken.add(`${this.floor.entrance.x},${this.floor.entrance.y}`);
    taken.add(`${this.floor.exit.x},${this.floor.exit.y}`);
    const allKinds: ReadonlyArray<ItemKind> = ["potion_hp", "bow", "dagger", "sword", "leather_armor", "chain_mail"];
    let spawned = 0;
    for (let attempt = 0; attempt < 40 && spawned < 3; attempt++) {
      const x = room.x + rng.int(0, room.w);
      const y = room.y + rng.int(0, room.h);
      if (taken.has(`${x},${y}`) || !this.floor.isWalkable(x, y)) continue;
      taken.add(`${x},${y}`);
      this.items.push(makeItem(x, y, rng.pick(allKinds)));
      spawned++;
    }
  }

  private drawMapOverlay(): void {
    const TILE_PX = 8;
    const mapW = this.floor.width * TILE_PX;
    const mapH = this.floor.height * TILE_PX;
    const offX = Math.floor((GAME_WIDTH  - mapW) / 2);
    const offY = Math.floor((GAME_HEIGHT - mapH) / 2);

    this.mapGfx.clear();
    this.mapGfx.fillStyle(0x000000, 0.88);
    this.mapGfx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.mapGfx.lineStyle(1, 0x555555, 1);
    this.mapGfx.strokeRect(offX - 1, offY - 1, mapW + 2, mapH + 2);

    for (let ty = 0; ty < this.floor.height; ty++) {
      for (let tx = 0; tx < this.floor.width; tx++) {
        const tile = this.floor.getTile(tx, ty);
        if (tile === Tile.WALL) {
          this.mapGfx.fillStyle(0x2a2a2a, 1);
        } else if (tile === Tile.EXIT) {
          this.mapGfx.fillStyle(0xf0c864, 1);
        } else {
          this.mapGfx.fillStyle(0x666666, 1);
        }
        this.mapGfx.fillRect(offX + tx * TILE_PX, offY + ty * TILE_PX, TILE_PX, TILE_PX);
      }
    }

    for (const enemy of this.enemies) {
      if (enemy.isDead) continue;
      this.mapGfx.fillStyle(0xe03c3c, 1);
      this.mapGfx.fillRect(offX + enemy.gridPos.x * TILE_PX + 2, offY + enemy.gridPos.y * TILE_PX + 2, 4, 4);
    }
    this.mapGfx.fillStyle(0x4ea1ff, 1);
    this.mapGfx.fillRect(offX + this.player.gridPos.x * TILE_PX + 1, offY + this.player.gridPos.y * TILE_PX + 1, 6, 6);
  }

  private scheduleGameOver(): void {
    if (this.gameOverScheduled) return;
    this.gameOverScheduled = true;
    this.time.delayedCall(GAME_OVER_DELAY, () => this.endGame());
  }

  private lichTeleportTarget(): { x: number; y: number } | null {
    if (this.bossRoomIdx < 0) return null;
    const room = this.floor.rooms[this.bossRoomIdx]!;
    for (let a = 0; a < 20; a++) {
      const x = room.x + this.lootRng.int(0, room.w);
      const y = room.y + this.lootRng.int(0, room.h);
      if (this.floor.isWalkable(x, y) && !this.actorAt(x, y)) return { x, y };
    }
    return null;
  }

  private checkArena(): void {
    if (this.arenaRoomIdx < 0 || this.arenaCleared) return;
    const room = this.floor.rooms[this.arenaRoomIdx]!;
    if (!roomContains(room, this.player.gridPos.x, this.player.gridPos.y)) return;
    const arenaEnemies = this.enemies.filter(e =>
      !e.isDead && roomContains(room, e.gridPos.x, e.gridPos.y),
    );
    if (arenaEnemies.length > 0) return;
    this.arenaCleared = true;
    const center = roomCenter(room);
    this.log.push("Arena limpa! Recompensa aparece no centro.", "good");
    const rewards: ItemKind[] = ["sword", "chain_mail", "potion_hp"];
    for (let k = 0; k < rewards.length; k++) {
      const ix = center.x + k - 1;
      if (this.floor.isWalkable(ix, center.y)) {
        this.spawnLootDrop(ix, center.y, rewards[k]!);
      }
    }
    this.sounds.playLevelUp();
  }

  private checkSpecialProps(): void {
    const { x, y } = this.player.gridPos;
    const prop = this.propAt(x, y);
    if (!prop || !prop.alive) return;
    if (prop.kind === "fountain") {
      this.fountainMode = true;
      this.pendingFountain = prop;
      this.overlay.showLines([
        { text: "** FONTE MAGICA **",                                      dy: -52, color: "#44aaff" },
        { text: "[H] Curar HP total",                                      dy: -18, color: "#88ffcc" },
        { text: `[B] Buff ATK +${BUFF_ATK} (${BUFF_TURNS} turnos)`,       dy:  16, color: "#88ffcc" },
        { text: "[Esc] Fechar",                                            dy:  52, color: "#555555" },
      ]);
    } else if (prop.kind === "merchant" && this.shopItems.length > 0) {
      this.shopMode = true;
      this.overlay.showLines(this.buildShopLines());
    }
  }

  private buildInventoryLines(): Array<{ text: string; color: string; dy: number }> {
    const { equipped, potions, potionsFury, potionsTank } = this.progress;
    const MELEE_NAMES: Record<string, string> = { dagger: "Adaga (+1 ATK)", sword: "Espada (+2 ATK)" };
    const ARMOR_NAMES: Record<string, string> = {
      leather_armor: "Armadura de couro (+1 DEF)",
      chain_mail:    "Cota de malha (+2 DEF)",
    };
    return [
      { text: "** INVENTÁRIO **",                                                       dy: -108, color: "#4ea1ff" },
      { text: `Melee:  ${equipped.melee  ? MELEE_NAMES[equipped.melee]  : "(vazio)"}`, dy:  -72, color: equipped.melee  ? "#e0e0e0" : "#555555" },
      { text: `Ranged: ${equipped.ranged ? "Arco [F] para mirar"        : "(vazio)"}`, dy:  -44, color: equipped.ranged ? "#c8a035" : "#555555" },
      { text: `Armadura: ${equipped.armor ? ARMOR_NAMES[equipped.armor] : "(vazio)"}`, dy:  -16, color: equipped.armor  ? "#8888cc" : "#555555" },
      { text: `! Poções HP: ${potions} [Q]`,                                            dy:   18, color: potions     > 0 ? "#e06cf0" : "#555555" },
      { text: `! Poções Fúria: ${potionsFury} [E]`,                                    dy:   46, color: potionsFury  > 0 ? "#ff4400" : "#555555" },
      { text: `! Poções Escudo: ${potionsTank} [R]`,                                   dy:   74, color: potionsTank  > 0 ? "#4466ff" : "#555555" },
      { text: "[I / Esc] Fechar",                                                       dy:  108, color: "#555555" },
    ];
  }

  private buildShopLines(): Array<{ text: string; color: string; dy: number }> {
    const lines: Array<{ text: string; color: string; dy: number }> = [
      { text: "** MERCADOR **",                 dy: -72, color: "#f0c040" },
      { text: `Ouro: ${this.progress.gold}`,   dy: -48, color: "#f0c040" },
    ];
    this.shopItems.forEach((item, idx) => {
      lines.push({
        text:  `[${idx + 1}] ${itemDisplayName(item.kind)}  — ${item.price} ouro`,
        dy:    -16 + idx * 28,
        color: this.progress.gold >= item.price ? "#cccccc" : "#555555",
      });
    });
    lines.push({ text: "[Esc] Fechar", dy: 72, color: "#555555" });
    return lines;
  }

  private useFountainHeal(): void {
    const healed = this.player.stats.maxHp - this.player.stats.hp;
    this.player.stats.hp = this.player.stats.maxHp;
    this.log.push(`Fonte restaura todo o HP! +${healed} HP.`, "good");
    this.sounds.playPickup();
    this.closeFountain();
  }

  private useFountainBuff(): void {
    if (this.playerBuffTurns > 0) this.player.stats.attack -= BUFF_ATK;
    this.player.stats.attack += BUFF_ATK;
    this.playerBuffTurns = BUFF_TURNS;
    this.log.push(`Fonte concede +${BUFF_ATK} ATK por ${BUFF_TURNS} turnos!`, "good");
    this.sounds.playPickup();
    this.closeFountain();
  }

  private closeFountain(): void {
    if (this.pendingFountain) {
      this.pendingFountain.alive = false;
      const go = this.propGOs.get(this.pendingFountain);
      if (go) this.tweens.add({ targets: go, alpha: 0.3, duration: 400 });
    }
    this.fountainMode = false;
    this.pendingFountain = null;
    this.overlay.close();
  }

  private handleShopInput(): void {
    const buy = (idx: number): void => {
      const item = this.shopItems[idx];
      if (!item) return;
      if (this.progress.gold < item.price) {
        this.log.push(`Sem ouro suficiente! (precisa ${item.price})`, "bad");
        this.overlay.clearLines();
        this.overlay.showLines(this.buildShopLines());
        return;
      }
      this.progress.gold -= item.price;
      this.shopItems.splice(idx, 1);
      const { x, y } = this.player.gridPos;
      this.spawnLootDrop(x, y, item.kind);
      this.log.push(`Comprou ${itemDisplayName(item.kind)} por ${item.price} ouro.`, "good");
      if (this.shopItems.length === 0) {
        this.shopMode = false;
        this.overlay.close();
      } else {
        this.overlay.clearLines();
        this.overlay.showLines(this.buildShopLines());
      }
    };
    if (Phaser.Input.Keyboard.JustDown(this.key1)) buy(0);
    if (Phaser.Input.Keyboard.JustDown(this.key2)) buy(1);
    if (Phaser.Input.Keyboard.JustDown(this.key3)) buy(2);
    if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
      this.shopMode = false;
      this.overlay.close();
    }
  }

  private spawnProjectile(fx: number, fy: number, tx: number, ty: number): void {
    const sx = fx * TILE_SIZE + TILE_SIZE / 2;
    const sy = fy * TILE_SIZE + TILE_SIZE / 2;
    const ex = tx * TILE_SIZE + TILE_SIZE / 2;
    const ey = ty * TILE_SIZE + TILE_SIZE / 2;
    const dot = this.add.rectangle(sx, sy, 5, 5, 0xd0d0d0).setDepth(20);
    this.tweens.add({
      targets: dot, x: ex, y: ey, duration: 150, ease: "Linear",
      onComplete: () => dot.destroy(),
    });
  }

  private launchProjectile(attacker: Enemy, tx: number, ty: number): void {
    const sx = attacker.gridPos.x * TILE_SIZE + TILE_SIZE / 2;
    const sy = attacker.gridPos.y * TILE_SIZE + TILE_SIZE / 2;
    const ex = tx * TILE_SIZE + TILE_SIZE / 2;
    const ey = ty * TILE_SIZE + TILE_SIZE / 2;
    const distTiles = Math.hypot(ex - sx, ey - sy) / TILE_SIZE;
    const duration = Math.max(PROJ_MIN_S, distTiles / PROJ_SPEED_TILES);
    const color = attacker.kind === "lich" ? 0xcc44ff : 0xffdd44;
    const go = this.add.rectangle(sx, sy, PROJ_SIZE_PX, PROJ_SIZE_PX, color).setDepth(20);
    this.projectiles.push({
      attacker, targetTile: { x: tx, y: ty },
      startX: sx, startY: sy, endX: ex, endY: ey,
      elapsed: 0, duration, go,
    });
  }

  private tickProjectiles(dt: number): void {
    if (this.gameOverScheduled || this.descending) return;

    let i = 0;
    while (i < this.projectiles.length) {
      const proj = this.projectiles[i]!;
      proj.elapsed += dt;
      const t = Math.min(1, proj.elapsed / proj.duration);
      proj.go.x = proj.startX + (proj.endX - proj.startX) * t;
      proj.go.y = proj.startY + (proj.endY - proj.startY) * t;

      if (proj.elapsed >= proj.duration) {
        proj.go.destroy();
        if (!proj.attacker.isDead) {
          const target = this.actorAt(proj.targetTile.x, proj.targetTile.y);
          if (target && target !== proj.attacker) {
            this.performAttack(proj.attacker, target);
            if (this.player.isDead) this.scheduleGameOver();
          }
        }
        this.projectiles.splice(i, 1);
      } else {
        i++;
      }
    }
  }

  private performAttack(attacker: Actor, defender: Actor): void {
    if (attacker === this.player) this.sounds.playSwing();
    const result = resolveAttack(attacker, defender);
    this.logAttack(result);

    if (result.dealt > 0) {
      this.sounds.playHit();
      if (defender === this.player) {
        const isBoss = (attacker as Enemy).kind === "lich" || (attacker as Enemy).kind === "dragon";
        this.cameras.main.shake(isBoss ? SHAKE_BOSS_MS : SHAKE_MS, isBoss ? SHAKE_BOSS_INT : SHAKE_INT);
        this.spawnParticles(
          this.player.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
          this.player.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
          COLOR.PARTICLE_PLAYER_HIT, 8, 350,
        );
      }
    }

    if (result.killed && defender !== this.player) {
      const enemy = defender as Enemy;
      if (this.enemies.includes(enemy)) {
        this.progress.kills += 1;
        this.progress.gold += Math.ceil(enemy.xpValue / 2);
        const lvResult = addXp(this.progress, enemy.xpValue);
        if (lvResult.leveled) {
          this.player.stats.maxHp  += lvResult.hpGain;
          this.player.stats.hp      = Math.min(this.player.stats.hp + lvResult.hpGain, this.player.stats.maxHp);
          this.player.stats.attack += lvResult.atkGain;
          this.progress.maxHp   = this.player.stats.maxHp;
          this.progress.attack  = this.player.stats.attack;
          this.log.push(`Nível ${this.progress.level}! +${lvResult.hpGain} HP, +${lvResult.atkGain} ATK`, "good");
          this.sounds.playLevelUp();
          this.spawnParticles(
            this.player.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
            this.player.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
            COLOR.PARTICLE_LEVEL_UP, 22, 600,
          );
        }
        const drop = rollLoot(enemy.kind, this.lootRng);
        if (drop) this.spawnLootDrop(enemy.gridPos.x, enemy.gridPos.y, drop);
      }
      this.spawnParticles(
        enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
        enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
        ENEMY_PARTICLE_COLOR[enemy.kind], 14, 400,
      );
      const go = this.enemyGOs.get(enemy);
      if (go) {
        this.tweens.add({ targets: go, alpha: 0, duration: 200, onComplete: () => go.destroy() });
        this.enemyGOs.delete(enemy);
      }
    }

    if (result.killed) {
      if (defender === this.player) this.sounds.playPlayerDeath();
      else this.sounds.playDeath();
    }

    const defGO = defender === this.player ? this.playerGO : this.enemyGOs.get(defender as Enemy);
    if (defGO) this.tweens.add({ targets: defGO, alpha: 0.2, duration: 60, yoyo: true, repeat: 1 });
  }

  private spawnLootDrop(x: number, y: number, kind: ItemKind): void {
    const item = makeItem(x, y, kind);
    this.items.push(item);
    const go = this.add.image(x * TILE_SIZE, y * TILE_SIZE, ITEM_TEX_MAP[kind]).setOrigin(0).setAlpha(0);
    this.entityLayer.add(go);
    this.itemGOs.set(item, go);
    this.tweens.add({ targets: go, alpha: 1, duration: 300 });
    this.log.push(`${itemDisplayName(kind)} caiu no chão.`, "info");
  }

  private equipMelee(kind: MeleeKind): void {
    const old = this.progress.equipped.melee;
    const oldBonus = weaponAtkBonus(old);
    const newBonus = weaponAtkBonus(kind);
    this.player.stats.attack = Math.max(1, this.player.stats.attack - oldBonus + newBonus);
    this.progress.equipped.melee = kind;
    const NAMES: Record<MeleeKind, string> = { dagger: "adaga", sword: "espada" };
    const base = old ? `Você troca ${NAMES[old]} por ${NAMES[kind]}.` : `Você equipa ${NAMES[kind]}.`;
    this.log.push(`${base} ATK +${newBonus}.`, "good");
  }

  private equipRanged(kind: "bow"): void {
    this.progress.equipped.ranged = kind;
    this.log.push("Você equipa o arco. [F] para mirar.", "good");
  }

  private tryUseFuryPotion(): void {
    if (this.progress.potionsFury <= 0) {
      this.log.push("Sem poções de fúria.", "bad");
      return;
    }
    this.progress.potionsFury -= 1;
    if (this.playerBuffTurns > 0) this.player.stats.attack -= BUFF_ATK;
    this.player.stats.attack += BUFF_ATK;
    this.playerBuffTurns = FURY_TURNS;
    this.log.push(`Poção de fúria! +${BUFF_ATK} ATK por ${FURY_TURNS} turnos.`, "good");
  }

  private tryUseTankPotion(): void {
    if (this.progress.potionsTank <= 0) {
      this.log.push("Sem poções de escudo.", "bad");
      return;
    }
    this.progress.potionsTank -= 1;
    if (this.playerDefBuffTurns > 0) this.player.stats.defense -= TANK_DEF;
    this.player.stats.defense += TANK_DEF;
    this.playerDefBuffTurns = TANK_TURNS;
    this.log.push(`Poção de escudo! +${TANK_DEF} DEF por ${TANK_TURNS} turnos.`, "good");
  }

  private equipArmor(kind: ArmorKind): void {
    const old = this.progress.equipped.armor;
    const oldBonus = armorDefBonus(old);
    const newBonus = armorDefBonus(kind);
    this.player.stats.defense = Math.max(0, this.player.stats.defense - oldBonus + newBonus);
    this.progress.equipped.armor = kind;
    const NAMES: Record<ArmorKind, string> = { leather_armor: "armadura de couro", chain_mail: "cota de malha" };
    const base = old ? `Você troca ${NAMES[old]} por ${NAMES[kind]}.` : `Você equipa ${NAMES[kind]}.`;
    this.log.push(`${base} DEF +${newBonus}.`, "good");
  }

  private enterAimMode(): void {
    this.aimMode = true;
    this.aimCursor = { x: this.player.gridPos.x, y: this.player.gridPos.y };
    this.inputAdapter.clear();
  }

  private exitAimMode(): void {
    this.aimMode = false;
    this.aimOverlay.clear();
    this.inputAdapter.clear();
  }

  private handleAimInput(): void {
    if (Phaser.Input.Keyboard.JustDown(this.keyEsc) || Phaser.Input.Keyboard.JustDown(this.keyF)) {
      this.exitAimMode();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.aimCursorKeys.left!))  this.aimCursor.x--;
    if (Phaser.Input.Keyboard.JustDown(this.aimCursorKeys.right!)) this.aimCursor.x++;
    if (Phaser.Input.Keyboard.JustDown(this.aimCursorKeys.up!))    this.aimCursor.y--;
    if (Phaser.Input.Keyboard.JustDown(this.aimCursorKeys.down!))  this.aimCursor.y++;
    if (Phaser.Input.Keyboard.JustDown(this.keyEnter)) {
      this.tryFireBow();
    }
  }

  private drawAimOverlay(): void {
    this.aimOverlay.clear();
    const px = this.player.gridPos.x;
    const py = this.player.gridPos.y;
    const cx = this.aimCursor.x;
    const cy = this.aimCursor.y;
    const dist = manhattan({ x: px, y: py }, { x: cx, y: cy });
    const inRange = dist > 0 && dist <= this.bowRange;
    const hasLos = inRange && hasLineOfSight(px, py, cx, cy, (x, y) => this.floor.isWalkable(x, y));

    if (inRange) {
      this.aimOverlay.fillStyle(COLOR.AIM_PATH, 0.25);
      const pts = bresenhamLine(px, py, cx, cy);
      for (const pt of pts) {
        if (pt.x === cx && pt.y === cy) continue;
        this.aimOverlay.fillRect(pt.x * TILE_SIZE, pt.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }

    const cursorColor = hasLos ? COLOR.AIM_VALID : COLOR.AIM_INVALID;
    this.aimOverlay.fillStyle(cursorColor, 0.45);
    this.aimOverlay.fillRect(cx * TILE_SIZE, cy * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    this.aimOverlay.lineStyle(2, cursorColor, 0.9);
    this.aimOverlay.strokeRect(cx * TILE_SIZE + 1, cy * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  }

  private tryFireBow(): void {
    const px = this.player.gridPos.x;
    const py = this.player.gridPos.y;
    const cx = this.aimCursor.x;
    const cy = this.aimCursor.y;
    const dist = manhattan({ x: px, y: py }, { x: cx, y: cy });

    if (dist === 0) return;
    if (dist > this.bowRange) { this.log.push("Fora de alcance.", "bad"); return; }
    if (!hasLineOfSight(px, py, cx, cy, (x, y) => this.floor.isWalkable(x, y))) {
      this.log.push("Sem linha de visão.", "bad");
      return;
    }

    const target = this.actorAt(cx, cy);
    this.spawnProjectile(px, py, cx, cy);
    this.sounds.playBowShot();
    if (target && target !== this.player) {
      this.performAttack(this.player, target);
    } else {
      this.log.push("A flecha passa no vazio.", "info");
    }

    this.exitAimMode();
    this.player.cooldown = PLAYER_TURN_COOLDOWN;
    this.log.advanceTurn();
    this.progress.turns += 1;
    this.recomputeFov();
    this.checkItemPickup();
  }

  private spawnParticles(wx: number, wy: number, color: number, count = 12, lifespan = 400): void {
    const em = this.add.particles(wx, wy, TEX.PARTICLE, {
      speed: { min: 40, max: 130 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.9, end: 0 },
      tint: color,
      lifespan,
      frequency: -1,
      depth: 25,
    });
    em.explode(count);
    this.time.delayedCall(lifespan + 100, () => em.destroy());
  }

  private nearbyFreeForSummon(x: number, y: number): { x: number; y: number } | null {
    const DIRS8: Array<[number, number]> = [
      [1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],
    ];
    for (const [dx, dy] of DIRS8) {
      const nx = x + dx, ny = y + dy;
      if (this.floor.isWalkable(nx, ny) && !this.actorAt(nx, ny)) return { x: nx, y: ny };
    }
    return null;
  }

  private resolveSummon(summoner: Enemy, px: number, py: number): void {
    const skeleton = new Enemy(px, py, SKELETON_CONFIG);
    skeleton.cooldown = ENEMY_COOLDOWN_S[skeleton.kind];
    this.enemies.push(skeleton);
    const go = this.add.image(px * TILE_SIZE, py * TILE_SIZE, TEX.SKELETON).setOrigin(0).setAlpha(0);
    this.entityLayer.add(go);
    this.enemyGOs.set(skeleton, go);
    this.tweens.add({ targets: go, alpha: 1, duration: 300 });
    this.log.push("O Lich invoca um esqueleto!", "death");
    this.sounds.playSummon();
    void summoner;
  }

  private resolveAoe(caster: Enemy, radius: number): void {
    this.log.push("O Lich lança um pulso de gelo!", "death");
    this.sounds.playIcePulse();
    const cx = caster.gridPos.x;
    const cy = caster.gridPos.y;
    const g = this.add.graphics().setDepth(20);
    g.fillStyle(COLOR.LICH_PULSE, 0.35);
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (Math.abs(dx) + Math.abs(dy) <= radius) {
          g.fillRect((cx + dx) * TILE_SIZE, (cy + dy) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
    }
    this.tweens.add({ targets: g, alpha: 0, duration: 500, onComplete: () => g.destroy() });
    if (manhattan(this.player.gridPos, { x: cx, y: cy }) <= radius) {
      this.performAttack(caster, this.player);
    }
  }

  private logAttack(r: AttackResult): void {
    const a = r.attacker === this.player ? "Você" : (ENEMY_LABEL[(r.attacker as Enemy).kind] ?? "inimigo");
    const d = r.defender === this.player ? "você" : (ENEMY_LABEL[(r.defender as Enemy).kind] ?? "inimigo");
    this.log.push(`${a} atinge ${d} (${r.dealt}).`, "combat");
    if (r.killed) {
      this.log.push(
        r.defender === this.player ? "Você foi derrotado..." : `${d} morreu.`,
        r.defender === this.player ? "death" : "good",
      );
    }
  }

  private actorAt(x: number, y: number): Actor | null {
    if (this.player.gridPos.x === x && this.player.gridPos.y === y) return this.player;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i]!;
      if (!e.isDead && e.gridPos.x === x && e.gridPos.y === y) return e;
    }
    return null;
  }

  private pruneDead(): void {
    let w = 0;
    for (let r = 0; r < this.enemies.length; r++) {
      if (!this.enemies[r]!.isDead) this.enemies[w++] = this.enemies[r]!;
    }
    this.enemies.length = w;
  }

  private recomputeFov(): void {
    const { x: px, y: py } = this.player.gridPos;
    this.visibility.computeFov(px, py, SIGHT_RADIUS, (cx, cy) => !this.floor.isWalkable(cx, cy));

    for (const prop of this.props) {
      if (!prop.alive || prop.kind !== "torch") continue;
      if (this.visibility.get(prop.pos.x, prop.pos.y) !== VIS.VISIBLE) continue;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          this.visibility.forceVisible(prop.pos.x + dx, prop.pos.y + dy);
        }
      }
    }

    for (let ty = 0; ty < WORLD_H; ty++) {
      for (let tx = 0; tx < WORLD_W; tx++) {
        const vis = this.visibility.get(tx, ty);
        const fog = this.fogGOs[ty * WORLD_W + tx]!;
        if (vis === VIS.VISIBLE) {
          const dist = Math.abs(tx - px) + Math.abs(ty - py);
          if (dist <= 3) {
            fog.setFillStyle(COLOR.FOG_HIDDEN, 0);
          } else {
            const t = (dist - 3) / (SIGHT_RADIUS - 3);
            fog.setFillStyle(COLOR.FOG_TORCH, Math.min(t * FOG_MAX_ALPHA, FOG_MAX_ALPHA));
          }
        } else if (vis === VIS.EXPLORED) {
          fog.setFillStyle(COLOR.FOG_HIDDEN, FOG_EXPLORED_ALPHA);
        } else {
          fog.setFillStyle(COLOR.FOG_HIDDEN, 1);
        }
      }
    }
  }

  private descend(): void {
    this.pendingAttacks = [];
    this.progress.hp      = this.player.stats.hp;
    this.progress.maxHp   = this.player.stats.maxHp;
    this.progress.attack  = this.player.stats.attack;
    this.progress.defense = this.player.stats.defense;
    this.scene.restart({ seed: this.seed, depth: this.depth + 1, progress: this.progress } as GameSceneData);
  }

  private endGame(): void {
    this.scene.start("GameOverScene", { progress: this.progress, seed: this.seed } as GameOverData);
  }
}
