import * as Phaser from "phaser";
import { SoundSystem } from "../audio/SoundSystem";
import { getTheme } from "../config/floorTheme";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import type { Action } from "../core/Action";
import type { Actor } from "../entities/Actor";
import { Enemy, type EnemyKind } from "../entities/Enemy";
import { ARTIFACT_KINDS, BOOTS_KINDS, HELMET_KINDS, isEquipmentKind, itemDisplayName, MELEE_KINDS, ARMOR_KINDS, type ArtifactKind, type ArmorKind, type BootsKind, type HelmetKind, type Item, type ItemKind, type MeleeKind, type RangedKind } from "../entities/Item";
import type { Prop } from "../entities/Prop";
import { rollTier } from "../entities/loot";
import { Player } from "../entities/Player";
import { createProgress, type PlayerProgress } from "../entities/PlayerProgress";
import { roomCenter, roomContains } from "../world/Room";
import { getBossDisplayName } from "../entities/spawnBoss";
import { PhaserInputAdapter } from "../input/PhaserInputAdapter";
import {
  ARROW_PICKUP_COUNT,
  BONE_WALL_TTL_S, BOSS_ZOOM_IN, BUFF_ATK,
  ENEMY_COOLDOWN_S, GAME_OVER_DELAY,
  ROLL_DISTANCE,
  TANK_DEF, WORLD_H, WORLD_W, ZOOM_TRANS_MS,
} from "../config/gameConstants";
import { CombatManager } from "./CombatManager";
import { PropsSystem } from "./PropsSystem";
import { BuffSystem } from "./BuffSystem";
import { currentEquipmentScore, equipmentScore } from "../systems/EquipmentRating";
import {
  equipMelee, equipRanged, tryEquipMelee, tryEquipRanged,
  tryEquipArmor, tryEquipHelmet, tryEquipBoots,
  type EquipContext,
} from "../systems/EquipSystem";
import { buildCompareLines, buildInventoryLines } from "../ui/InventoryLines";
import { FogRenderer } from "./FogRenderer";
import { buildFloor as buildFloorImpl } from "./FloorBuilder";
import { EnemyAI } from "./EnemyAI";
import { EffectsSystem } from "./EffectsSystem";
import { BowSystem } from "./BowSystem";
import { drawMapOverlay, drawMiniMap } from "./MapRenderer";
import { computeRollDestination } from "../systems/RollSystem";
import { MessageLog } from "../ui/MessageLog";
import { randomSeed, type Rng } from "../utils/rng";
import { loadVolume } from "../scenes/OptionsScene";
import type { Floor } from "../world/Floor";
import { Tile } from "../world/Tile";
import { VIS, VisibilityMap } from "../world/Visibility";
import { TEX } from "../config/texKeys";
import { GameHUD } from "./GameHUD";
import type { OverlayManager } from "./OverlayManager";
import type { GameOverData } from "./GameOverScene";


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
  private visibility!: VisibilityMap;

  private lootRng!: Rng;
  private sounds!: SoundSystem;

  // props
  private props: Prop[] = [];
  private propGOs: Map<Prop, Phaser.GameObjects.Image> = new Map();

  // real-time combat
  private effects!: EffectsSystem;
  private gameOverScheduled = false;
  private descending = false;

  // AI
  private lastPlayerDir: { x: number; y: number } | null = null;
  private enemyAI!: EnemyAI;

  // exit reveal
  private exitGO: Phaser.GameObjects.Image | null = null;
  private exitRevealed = true;

  // special rooms
  private bossRoomIdx = -1;
  private arenaRoomIdx = -1;
  private arenaCleared = false;

  // perf: throttle minimap redraws
  private minimapFrame = 0;

  // necromancer corpse tracking
  private corpses: Array<{ x: number; y: number; kind: EnemyKind }> = [];

  // player buffs / systems
  private buff!: BuffSystem;
  private combat!: CombatManager;
  private propsSystem!: PropsSystem;

  // inventory
  private inventoryMode = false;
  private compareMode = false;
  private pendingEquipItem: Item | null = null;

  // global map
  private mapMode = false;
  private mapGfx!: Phaser.GameObjects.Graphics;
  private miniMapGfx!: Phaser.GameObjects.Graphics;

  // hud & overlays
  private hud!: GameHUD;
  private overlay!: OverlayManager;
  private fogRenderer!: FogRenderer;

  // bow / aim
  private bow!: BowSystem;

  private get equipCtx(): EquipContext {
    return { equipped: this.progress.equipped, stats: this.player.stats, log: this.log };
  }

  // input
  private keyQ!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keyR!: Phaser.Input.Keyboard.Key;
  private keyT!: Phaser.Input.Keyboard.Key;
  private keyG!: Phaser.Input.Keyboard.Key;
  private keyX!: Phaser.Input.Keyboard.Key;
  private keyV!: Phaser.Input.Keyboard.Key;
  private keyZ!: Phaser.Input.Keyboard.Key;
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

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: GameSceneData): void {
    this.seed  = data.seed ?? randomSeed();
    this.depth = data.depth ?? 1;
    this.progress = data.progress ?? createProgress();
    this.progress.depth = this.depth;
    this.progress.equipped.rangedTier ??= 0;
    this.progress.artifactArrowCharge ??= 0;
  }

  create(): void {
    this.enemyGOs = new Map();
    this.itemGOs  = new Map();
    this.log = new MessageLog(50);
    this.inputAdapter = new PhaserInputAdapter(this);
    const audioCtx = (this.sound as Phaser.Sound.WebAudioSoundManager).context;
    this.sounds = new SoundSystem(audioCtx);
    this.sounds.setVolume(loadVolume());
    this.sounds.startAmbient(getTheme(this.depth));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.sounds.stopAmbient());

    this.keyQ     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.keyE     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyR     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.keyT     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.T);
    this.keyG     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.G);
    this.keyX     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.X);
    this.keyV     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.V);
    this.keyZ     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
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
    this.buildFloor();
    this.hud = new GameHUD(this);
    this.hud.build();

    const bossName = getBossDisplayName(this.depth);
    if (bossName) {
      this.log.push(`Andar ${this.depth}. ${bossName} aguarda...`, "death");
    } else {
      this.log.push(`Andar ${this.depth}. Explore com cautela.`, "info");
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
    this.gameOverScheduled  = false;
    this.descending         = false;
    this.lastPlayerDir      = null;
    this.inventoryMode      = false;
    this.compareMode        = false;
    this.pendingEquipItem   = null;
    this.arenaCleared       = false;
    this.mapMode            = false;

    if (this.tileLayer)    this.tileLayer.destroy();
    if (this.entityLayer)  this.entityLayer.destroy();
    if (this.mapGfx)       this.mapGfx.destroy();
    if (this.miniMapGfx)   this.miniMapGfx.destroy();

    const result = buildFloorImpl(this, {
      seed:         this.seed,
      depth:        this.depth,
      progress:     this.progress,
      inputAdapter: this.inputAdapter,
    });

    this.lootRng      = result.lootRng;
    this.floor        = result.floor;
    this.player       = result.player;
    this.enemies      = result.enemies;
    this.items        = result.items;
    this.props        = result.props;
    this.propGOs      = result.propGOs;
    this.itemGOs      = result.itemGOs;
    this.enemyGOs     = result.enemyGOs;
    this.playerGO     = result.playerGO;
    this.bossRoomIdx  = result.bossRoomIdx;
    this.arenaRoomIdx = result.arenaRoomIdx;
    this.exitRevealed = result.exitRevealed;
    this.exitGO       = result.exitGO;
    this.tileLayer    = result.tileLayer;
    this.entityLayer  = result.entityLayer;
    this.fogRenderer  = result.fogRenderer;
    this.visibility   = result.visibility;
    this.mapGfx       = result.mapGfx;
    this.miniMapGfx   = result.miniMapGfx;
    this.overlay      = result.overlay;

    this.buff = new BuffSystem({ player: this.player, progress: this.progress, log: this.log });

    this.combat = new CombatManager(this, {
      player:         this.player,
      progress:       this.progress,
      enemies:        this.enemies,
      log:            this.log,
      sounds:         this.sounds,
      lootRng:        this.lootRng,
      depth:          this.depth,
      entityLayer:    this.entityLayer,
      enemyGOs:       this.enemyGOs,
      itemGOs:        this.itemGOs,
      playerGO:       this.playerGO,
      buff:           this.buff,
      addItem:        (item) => this.items.push(item),
      spawnParticles: (wx, wy, c, n, l) => this.effects.spawnParticles(wx, wy, c, n, l),
      revealExit:     () => this.revealExit(),
      addCorpse:      (x, y, kind) => this.corpses.push({ x, y, kind }),
    });

    this.propsSystem = new PropsSystem(this, {
      player:           this.player,
      progress:         this.progress,
      log:              this.log,
      sounds:           this.sounds,
      props:            this.props,
      propGOs:          this.propGOs,
      shopItems:        result.shopItems,
      lootRng:          this.lootRng,
      overlay:          this.overlay,
      buff:             this.buff,
      spawnParticles:   (wx, wy, c, n, l) => this.effects.spawnParticles(wx, wy, c, n, l),
      shakeCamera:      (ms, intensity) => this.cameras.main.shake(ms, intensity),
      scheduleGameOver: () => this.scheduleGameOver(),
      spawnLootDrop:    (x, y, kind, tier) => this.combat.spawnLootDrop(x, y, kind, tier),
      keyH:             this.keyH,
      keyB:             this.keyB,
      keyEsc:           this.keyEsc,
      key1:             this.key1,
      key2:             this.key2,
      key3:             this.key3,
    });

    this.effects = new EffectsSystem(this, result.telegraphGfx, {
      floor:              this.floor,
      player:             this.player,
      visibility:         this.visibility,
      log:                this.log,
      sounds:             this.sounds,
      actorAt:            (x, y) => this.actorAt(x, y),
      performAttack:      (a, d) => this.combat.performAttack(a, d),
      scheduleGameOver:   () => this.scheduleGameOver(),
      killEnemy:          (e) => this.combat.killEnemy(e),
      pruneDead:          () => this.pruneDead(),
      absorbPlayerTempHp: (dmg) => this.buff.absorbTempHp(dmg),
      applyPlayerCurse:   (turns) => this.buff.applyCurse(turns),
      isGameOverScheduled:() => this.gameOverScheduled,
      isDescending:       () => this.descending,
      isOverlayOpen:      () => this.anyOverlayOpen,
    });

    this.enemyAI = new EnemyAI(this, {
      floor:           this.floor,
      player:          this.player,
      enemies:         this.enemies,
      log:             this.log,
      sounds:          this.sounds,
      lootRng:         this.lootRng,
      depth:           this.depth,
      pendingAttacks:  this.effects.pendingAttacks,
      entityLayer:     this.entityLayer,
      enemyGOs:        this.enemyGOs,
      actorAt:         (x, y) => this.actorAt(x, y),
      propBlocksAt:    (x, y) => this.propsSystem.propBlocksAt(x, y),
      launchProjectile:(e, tx, ty) => this.effects.launchProjectile(e, tx, ty),
      spawnParticles:  (wx, wy, c, n, l) => this.effects.spawnParticles(wx, wy, c, n, l),
      scheduleGameOver:() => this.scheduleGameOver(),
      killEnemy:       (e) => this.combat.killEnemy(e),
      performAttack:   (a, d) => this.combat.performAttack(a, d),
      pruneDead:       () => this.pruneDead(),
      isOverlayOpen:   () => this.anyOverlayOpen,
      isGameOverScheduled: () => this.gameOverScheduled,
      isDescending:    () => this.descending,
      bossRoomIdx:     () => this.bossRoomIdx,
      lastPlayerDir:   () => this.lastPlayerDir,
      spawnBoneWall:   (x, y) => this.propsSystem.spawnBoneWall(x, y, BONE_WALL_TTL_S),
      applyHex:        (turns) => this.buff.applyHex(turns),
      tickBoneWalls:   (dt) => this.propsSystem.tickBoneWalls(dt),
      corpses:         this.corpses,
    });

    this.bow = new BowSystem(this, {
      player:          this.player,
      floor:           this.floor,
      visibility:      this.visibility,
      log:             this.log,
      sounds:          this.sounds,
      progress:        this.progress,
      lootRng:         this.lootRng,
      spawnProjectile: (fx, fy, tx, ty) => this.effects.spawnProjectile(fx, fy, tx, ty),
      actorAt:         (x, y) => this.actorAt(x, y),
      performAttack:   (a, d) => this.combat.performAttack(a, d),
      killEnemy:       (e) => this.combat.killEnemy(e),
      finishPlayerTurn:(check) => this.finishPlayerTurn(check),
      clearInput:      () => this.inputAdapter.clear(),
      keyEsc:          this.keyEsc,
      keyF:            this.keyF,
      keyEnter:        this.keyEnter,
    });
    this.bow.reset();

    this.cameras.main.setBounds(0, 0, WORLD_W * TILE_SIZE, WORLD_H * TILE_SIZE);
    this.recomputeFov();
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.buff.tick(dt);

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
    } else if (this.compareMode) {
      this.overlay.drawInventory();
      if (Phaser.Input.Keyboard.JustDown(this.keyEnter)) {
        this.confirmEquipmentSwap();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
        this.cancelEquipmentSwap();
      }
    } else if (this.propsSystem.fountainMode) {
      this.overlay.drawFountain();
      this.propsSystem.handleFountain();
    } else if (this.propsSystem.shopMode) {
      this.overlay.drawShop();
      this.propsSystem.handleShop();
    } else {
      if (Phaser.Input.Keyboard.JustDown(this.keyI)) {
        this.inventoryMode = true;
        this.overlay.showLines(buildInventoryLines(this.progress, this.buff.rollCooldownBase, this.bow.weaponMode));
        this.overlay.drawInventory();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyQ)) {
        this.buff.tryUsePotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyE)) {
        this.buff.tryUseFuryPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyR)) {
        this.buff.tryUseTankPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyT)) {
        this.buff.tryUseShieldPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyG)) {
        this.buff.tryUseAgilityPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyX) && this.progress.equipped.ranged === "bow") {
        this.bow.cycleArrow();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyV) && this.progress.equipped.ranged === "bow") {
        this.bow.cycleWeaponMode();
      }

      if (this.bow.aimMode) {
        this.bow.handleAimInput();
        this.bow.drawAimOverlay();
      } else {
        if (Phaser.Input.Keyboard.JustDown(this.keyZ)) {
          if (this.tryRoll()) this.finishPlayerTurn(true);
        } else if (Phaser.Input.Keyboard.JustDown(this.keyF) && this.progress.equipped.ranged === "bow") {
          this.bow.enterAimMode();
        } else {
          const action = this.player.update(dt);
          if (action && !this.player.isDead) {
            const consumed = this.resolvePlayerAction(action);
            if (consumed) {
              if (this.finishPlayerTurn(action.kind === "move")) return;
            }
          }
        }
      }
    }

    for (let i = 0; i < this.enemies.length; i++) this.enemies[i]!.update(dt);

    this.enemyAI.tick(dt);
    this.effects.tick(dt);

    this.playerGO.x = this.player.renderPos.x * TILE_SIZE;
    this.playerGO.y = this.player.renderPos.y * TILE_SIZE;
    for (const [enemy, go] of this.enemyGOs) {
      go.x = enemy.renderPos.x * TILE_SIZE + TILE_SIZE / 2;
      go.y = enemy.renderPos.y * TILE_SIZE + TILE_SIZE / 2;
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
    if (++this.minimapFrame % 4 === 0) this.drawMiniMap();

    this.hud.update({
      depth: this.depth,
      themeName: getTheme(this.depth).name,
      player: this.player,
      progress: this.progress,
      enemies: this.enemies,
      sounds: this.sounds,
      aimMode: this.bow.aimMode,
      playerBuffTurns: this.buff.buffTurns,
      buffAtk: BUFF_ATK,
      playerDefBuffTurns: this.buff.defBuffTurns,
      buffDef: TANK_DEF,
      playerSlowTurns: this.buff.slowTurns,
      playerAgilityTurns: this.buff.agilityTurns,
      playerHexTurns: this.buff.hexTurns,
      playerTempHp: this.buff.tempHp,
      rollCooldownTurns: this.buff.rollCooldownTurns,
      selectedArrow: this.bow.selectedArrow,
      weaponMode: this.bow.weaponMode,
      log: this.log,
    });
  }

  private finishPlayerTurn(checkExit: boolean): boolean {
    this.player.cooldown = this.buff.actionCooldown;
    this.log.advanceTurn();
    this.progress.turns += 1;
    this.bow.tickArtifactQuiver();
    this.buff.advanceSlowTurn();
    this.buff.advanceAgilityTurn();
    this.buff.advanceHexTurn();

    if (this.buff.rollCooldownTurns > 0) this.buff.rollCooldownTurns--;

    const { x, y } = this.player.gridPos;
    this.recomputeFov();

    if (checkExit && this.floor.getTile(x, y) === Tile.EXIT) {
      if (!this.exitRevealed) {
        this.log.push("Derrote o boss para sair!", "bad");
      } else {
        this.descending = true;
        this.effects.reset();
        this.cameras.main.fade(400, 0, 0, 0, false, (_cam: unknown, t: number) => {
          if (t === 1) this.descend();
        });
        return true;
      }
    }

    this.checkItemPickup();
    this.propsSystem.checkSpecialProps();
    this.checkArena();
    return false;
  }

  private tryRoll(): boolean {
    if (this.buff.rollCooldownTurns > 0) {
      this.log.push(`Rolamento recarregando (${this.buff.rollCooldownTurns}).`, "bad");
      return false;
    }

    const dir = this.inputAdapter.peekDirection() ?? this.lastPlayerDir;
    if (!dir) {
      this.log.push("Escolha uma direcao para rolar.", "bad");
      return false;
    }

    const dest = computeRollDestination({
      origin: this.player.gridPos,
      dir,
      distance: ROLL_DISTANCE,
      isWalkable: (x, y) => this.floor.isWalkable(x, y),
      blocksLanding: (x, y) => this.actorAt(x, y) !== null,
      blocksPath: (x, y) => this.propsSystem.propAt(x, y, "box") !== null,
    });

    if (!dest) {
      this.log.push("Rolamento bloqueado.", "bad");
      return false;
    }

    this.lastPlayerDir = { x: dir.x, y: dir.y };
    this.player.commitMove(dir.x * ROLL_DISTANCE, dir.y * ROLL_DISTANCE);
    this.buff.rollCooldownTurns = this.buff.rollCooldownBase + 1;
    this.sounds.playStep();
    this.propsSystem.checkTrapTrigger();
    this.log.push("Voce rola para longe.", "info");
    return true;
  }

  private checkItemPickup(): void {
    const { x, y } = this.player.gridPos;
    for (const item of this.items) {
      if (item.collected) continue;
      if (item.pos.x !== x || item.pos.y !== y) continue;
      if (this.shouldPromptEquipmentSwap(item)) {
        this.openEquipmentCompare(item);
        return;
      }
      this.collectItem(item);
    }
    this.items = this.items.filter((it) => !it.collected);
  }

  private collectItem(item: Item): void {
      const { x, y } = item.pos;
      item.collected = true;
      this.sounds.playPickup();
      this.effects.spawnParticles(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 0xe06cf0, 10, 350);
      if (item.kind === "potion_hp") {
        this.progress.potions += item.quantity;
        this.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
      } else if (item.kind === "potion_fury") {
        this.progress.potionsFury += item.quantity;
        this.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
      } else if (item.kind === "potion_tank") {
        this.progress.potionsTank += item.quantity;
        this.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
      } else if (item.kind === "potion_shield") {
        this.progress.potionsShield += item.quantity;
        this.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
      } else if (item.kind === "potion_agility") {
        this.progress.potionsAgility += item.quantity;
        this.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
      } else if (item.kind === "arrow_fire") {
        this.progress.arrowsFire += ARROW_PICKUP_COUNT * item.quantity;
        this.log.push(`+${ARROW_PICKUP_COUNT * item.quantity} flechas de fogo.`, "good");
      } else if (item.kind === "arrow_poison") {
        this.progress.arrowsPoison += ARROW_PICKUP_COUNT * item.quantity;
        this.log.push(`+${ARROW_PICKUP_COUNT * item.quantity} flechas venenosas.`, "good");
      } else if ((ARTIFACT_KINDS as readonly string[]).includes(item.kind)) {
        this.collectArtifact(item.kind as ArtifactKind);
      } else if ((HELMET_KINDS as readonly string[]).includes(item.kind)) {
        this.tryEquipHelmet(item.kind as HelmetKind, item.tier);
      } else if ((BOOTS_KINDS as readonly string[]).includes(item.kind)) {
        this.tryEquipBoots(item.kind as BootsKind, item.tier);
      } else if (item.kind === "leather_armor" || item.kind === "chain_mail") {
        this.tryEquipArmor(item.kind, item.tier);
      } else if (item.kind === "bow") {
        this.tryEquipRanged("bow", item.tier);
      } else {
        this.tryEquipMelee(item.kind as MeleeKind, item.tier);
      }
      const go = this.itemGOs.get(item);
      if (go) {
        this.tweens.add({ targets: go, alpha: 0, y: go.y - 8, duration: 300, onComplete: () => go.destroy() });
        this.itemGOs.delete(item);
      }
      this.items = this.items.filter((it) => !it.collected);
  }

  private shouldPromptEquipmentSwap(item: Item): boolean {
    if (!isEquipmentKind(item.kind)) return false;
    const current = currentEquipmentScore(item.kind, this.progress.equipped);
    return current > 0 && equipmentScore(item.kind, item.tier) > current;
  }

  private openEquipmentCompare(item: Item): void {
    this.compareMode = true;
    this.pendingEquipItem = item;
    this.overlay.showLines(buildCompareLines(item, this.progress.equipped));
    this.overlay.drawInventory();
    this.inputAdapter.clear();
  }

  private confirmEquipmentSwap(): void {
    const item = this.pendingEquipItem;
    if (item) this.collectItem(item);
    this.compareMode = false;
    this.pendingEquipItem = null;
    this.overlay.close();
  }

  private cancelEquipmentSwap(): void {
    this.compareMode = false;
    this.pendingEquipItem = null;
    this.overlay.close();
    this.inputAdapter.clear();
    this.log.push("Item mantido no chao.", "info");
  }

  private resolvePlayerAction(action: Action): boolean {
    if (action.kind === "wait") return true;
    if (action.kind === "move") {
      const mdx = this.buff.hexTurns > 0 ? -action.dx : action.dx;
      const mdy = this.buff.hexTurns > 0 ? -action.dy : action.dy;
      const tx = this.player.gridPos.x + mdx;
      const ty = this.player.gridPos.y + mdy;
      const target = this.actorAt(tx, ty);
      if (target && target !== this.player) {
        this.performPlayerMeleeAttack(target);
        (target as Enemy).cooldown = ENEMY_COOLDOWN_S[(target as Enemy).kind];
        return true;
      }
      const box = this.propsSystem.propAt(tx, ty, "box");
      if (box) { this.propsSystem.destroyBox(box); return true; }
      const rangedTarget = this.bow.findRangedTargetInDirection(mdx, mdy);
      if (rangedTarget && this.bow.fireBowAt(rangedTarget.gridPos.x, rangedTarget.gridPos.y, false)) {
        return true;
      }
      if (this.floor.isWalkable(tx, ty)) {
        this.lastPlayerDir = { x: mdx, y: mdy };
        this.player.commitMove(mdx, mdy);
        this.sounds.playStep();
        this.propsSystem.checkTrapTrigger();
        return true;
      }
      return false;
    }
    if (action.kind === "attack") {
      const target = this.actorAt(action.target.x, action.target.y);
      if (target && target !== this.player) { this.performPlayerMeleeAttack(target); return true; }
      return false;
    }
    return false;
  }

  private get anyOverlayOpen(): boolean {
    return this.mapMode || this.inventoryMode || this.compareMode || this.propsSystem.fountainMode || this.propsSystem.shopMode;
  }


  private drawMapOverlay(): void {
    drawMapOverlay(this.mapGfx, this.floor, this.enemies, this.player, getTheme(this.depth));
  }

  private drawMiniMap(): void {
    drawMiniMap(this.miniMapGfx, this.floor, this.enemies, this.player, this.visibility, this.exitRevealed);
  }

  private scheduleGameOver(): void {
    if (this.gameOverScheduled) return;
    this.gameOverScheduled = true;
    this.time.delayedCall(GAME_OVER_DELAY, () => this.endGame());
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
        const rk = rewards[k]!;
        const isEquip = (MELEE_KINDS as readonly string[]).includes(rk)
          || (ARMOR_KINDS as readonly string[]).includes(rk)
          || (HELMET_KINDS as readonly string[]).includes(rk)
          || (BOOTS_KINDS as readonly string[]).includes(rk);
        this.combat.spawnLootDrop(ix, center.y, rk, isEquip ? rollTier(this.depth, this.lootRng) : 0);
      }
    }
    this.sounds.playLevelUp();
  }


  private performPlayerMeleeAttack(target: Actor): void {
    this.effects.spawnMeleeSlash(target.gridPos.x, target.gridPos.y);
    this.combat.performAttack(this.player, target);
  }

  private revealExit(): void {
    if (this.exitRevealed) return;
    this.exitRevealed = true;
    this.floor.setTile(this.floor.exit.x, this.floor.exit.y, Tile.EXIT);
    if (this.exitGO) {
      this.exitGO.setTexture(TEX.EXIT);
      const ex = this.floor.exit.x * TILE_SIZE + TILE_SIZE / 2;
      const ey = this.floor.exit.y * TILE_SIZE + TILE_SIZE / 2;
      this.effects.spawnParticles(ex, ey, COLOR.TILE_EXIT_FILL, 24, 900);
    }
    this.log.push("A saída se revelou!", "good");
  }

  private tryEquipMelee(kind: MeleeKind, tier = 0): void { tryEquipMelee(this.equipCtx, kind, tier); }
  private equipMelee(kind: MeleeKind, tier = 0): void    { equipMelee(this.equipCtx, kind, tier); }
  private tryEquipRanged(kind: RangedKind, tier = 0): void { tryEquipRanged(this.equipCtx, kind, tier); }
  private equipRanged(kind: RangedKind, tier = 0): void    { equipRanged(this.equipCtx, kind, tier); }

  private tryEquipArmor(kind: ArmorKind, tier = 0): void   { tryEquipArmor(this.equipCtx, kind, tier); }
  private tryEquipHelmet(kind: HelmetKind, tier = 0): void  { tryEquipHelmet(this.equipCtx, kind, tier); }
  private tryEquipBoots(kind: BootsKind, tier = 0): void    { tryEquipBoots(this.equipCtx, kind, tier); }

  private collectArtifact(kind: ArtifactKind): void {
    if (this.progress.artifacts.length >= 2) {
      this.log.push("Já tens 2 artefatos ativos — não podes carregar mais.", "bad");
      return;
    }
    this.progress.artifacts.push(kind);
    if (kind === "artifact_atk") {
      const gain = Math.max(1, Math.ceil(this.player.stats.attack * 0.20));
      this.player.stats.attack += gain;
      this.progress.attack = this.player.stats.attack;
      this.log.push(`Artefato da Forca! +${gain} ATK permanente.`, "good");
    } else if (kind === "artifact_def") {
      this.upgradeEquippedWeapon();
    } else {
      this.progress.artifactArrowCharge = 0;
      this.log.push("Artefato da Aljava! Gera flecha especial a cada 5 turnos.", "good");
    }
    this.sounds.playLevelUp();
  }

  private upgradeEquippedWeapon(): void {
    const e = this.progress.equipped;
    if (e.melee != null && e.meleeTier < 4) {
      this.equipMelee(e.melee, e.meleeTier + 1);
      this.log.push("Artefato aprimora sua arma corpo a corpo.", "good");
      return;
    }
    if (e.ranged != null && e.rangedTier < 4) {
      this.equipRanged(e.ranged, e.rangedTier + 1);
      this.log.push("Artefato aprimora seu arco.", "good");
      return;
    }
    this.player.stats.attack += 1;
    this.progress.attack = this.player.stats.attack;
    this.log.push("Artefato sem arma para aprimorar: +1 ATK permanente.", "good");
  }

  private actorAt(x: number, y: number): Actor | null {
    if (this.player.gridPos.x === x && this.player.gridPos.y === y) return this.player;
    if (this.player.inTransit && this.player.prevGridPos.x === x && this.player.prevGridPos.y === y) return this.player;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i]!;
      if (!e.isDead && e.gridPos.x === x && e.gridPos.y === y) return e;
      if (!e.isDead && e.inTransit && e.prevGridPos.x === x && e.prevGridPos.y === y) return e;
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
    this.fogRenderer.render(px, py, this.visibility, this.floor, this.props);
  }

  private descend(): void {
    this.effects.pendingAttacks.length = 0;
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
