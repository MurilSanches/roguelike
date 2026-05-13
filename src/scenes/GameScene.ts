import * as Phaser from "phaser";
import { SoundSystem } from "../audio/SoundSystem";
import { getTheme } from "../config/floorTheme";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import type { Actor } from "../entities/Actor";
import { Enemy, type EnemyKind } from "../entities/Enemy";
import { BOOTS_KINDS, HELMET_KINDS, MELEE_KINDS, ARMOR_KINDS, type Item, type ItemKind } from "../entities/Item";
import type { Prop } from "../entities/Prop";
import { rollTier } from "../entities/loot";
import { Player } from "../entities/Player";
import { createProgress, type PlayerProgress } from "../entities/PlayerProgress";
import { roomCenter, roomContains } from "../world/Room";
import {
  advanceFloorPlan,
  createFloorPlan,
  currentRoomHasDoors,
  DOOR_DIRS,
  getCurrentRoom,
  roomKindLabel,
  type DoorDir,
  type FloorPlan,
} from "../world/FloorPlan";
import { doorPositions } from "../world/RoomFloorGenerator";
import { getBossDisplayName } from "../entities/spawnBoss";
import { PhaserInputAdapter } from "../input/PhaserInputAdapter";
import {
  BLESSING_SPEED_MULT,
  BONE_WALL_TTL_S, BOSS_ZOOM_IN, BUFF_ATK,
  CURSE_BLOOD_BONUS, CURSE_CONFUSION_CHANCE,
  ELITE_MODIFIER_LABEL,
  GAME_OVER_DELAY,
  SHADOW_STAND_TURNS,
  TANK_DEF, WORLD_H, WORLD_W, ZOOM_TRANS_MS,
} from "../config/gameConstants";
import { ENEMY_TEX_MAP } from "./texMaps";
import { spawnBloodPortalBoss } from "../entities/spawnBoss";
import { BLESSING_LABELS, CURSE_LABELS } from "../systems/FloorEvents";
import { CombatManager } from "./CombatManager";
import { enemyCooldownBonus as getEnemyCooldownBonus, hasUnlock, loadMeta, type MetaData } from "../systems/MetaProgress";
import { deleteSave, saveRun } from "../systems/SaveSystem";
import { PropsSystem } from "./PropsSystem";
import { BuffSystem } from "./BuffSystem";
import { FogRenderer } from "./FogRenderer";
import { InventorySystem } from "./InventorySystem";
import { PlayerActionSystem } from "./PlayerActionSystem";
import { AbilitySystem } from "./AbilitySystem";
import { buildFloor as buildFloorImpl } from "./FloorBuilder";
import { NPCSystem } from "./NPCSystem";
import type { NPC } from "../entities/NPC";
import { CharacterAnimator } from "./CharacterAnimator";
import { EnemyAI } from "./EnemyAI";
import { EffectsSystem } from "./EffectsSystem";
import { BowSystem } from "./BowSystem";
import { drawFloorPlanOverlay, drawMapOverlay, drawMiniMap, type RoomMarker } from "./MapRenderer";
import { MessageLog } from "../ui/MessageLog";
import { mulberry32, randomSeed, type Rng } from "../utils/rng";
import { loadVolume } from "../scenes/OptionsScene";
import type { Floor } from "../world/Floor";
import { Tile } from "../world/Tile";
import { SIGHT_RADIUS, VIS, VisibilityMap } from "../world/Visibility";
import { TEX } from "../config/texKeys";
import { GameHUD } from "./GameHUD";
import type { OverlayManager } from "./OverlayManager";
import type { GameOverData } from "./GameOverScene";
import type { VictoryData } from "./VictoryScene";
import { applyEndlessScaling, ENDLESS_START_DEPTH } from "../systems/EndlessScaling";
import { loadAchievements, type AchievementData } from "../systems/AchievementSystem";
import { AchievementTracker } from "./AchievementTracker";
import { EndlessManager } from "./EndlessManager";
import { CompanionSystem } from "./CompanionSystem";


export interface GameSceneData {
  seed?: number;
  depth?: number;
  progress?: PlayerProgress;
  floorPlan?: FloorPlan;
  runEliteKills?: number;
  runShadowKills?: number;
  runForgeUses?: number;
  runPotionsUsed?: number;
  runCompanionRescued?: boolean;
}

export class GameScene extends Phaser.Scene {
  // ── game state ──────────────────────────────────────────────
  private seed!: number;
  private depth!: number;
  private progress!: PlayerProgress;
  private floorPlan!: FloorPlan;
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
  private eventRng!: Rng;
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

  // floor events (fase 26)
  private bloodPortalRoomIdx = -1;
  private floorEventsApplied = false;

  // special rooms
  private bossRoomIdx = -1;
  private arenaRoomIdx = -1;
  private arenaCleared = false;
  private eliteRoomIdx = -1;
  private densityRoomIdx = -1;
  // fase 2B
  private recentDeaths: Array<{ x: number; y: number; kind: import("../entities/Enemy").EnemyKind }> = [];
  private phylacteryTile: { x: number; y: number } | null = null;
  private phylacteryDestroyed = false;
  private phylacteryGO: Phaser.GameObjects.Graphics | null = null;

  // relic state
  private mantoFirstAttack = true;
  private mantoLastRoomIdx = -1;
  // fase 3 — class identity
  private iaidoReady         = false;
  private lastIaidoRoomIdx   = -1;
  private playerStandingTurns = 0;
  // elite warning
  private eliteWarnedRoomIdx = -1;
  // quest room tracking (pacifist_room + room clear detection)
  private questLastRoomIdx = -1;
  private questRoomHadEnemies = false;

  // perf: cache theme name, avoid getTheme() every frame
  private cachedThemeName = "";

  // necromancer corpse tracking
  private corpses: Array<{ x: number; y: number; kind: EnemyKind }> = [];

  // input jitter (#33)
  private inputJitterTimer = 0;
  private inputJitterActive = false;

  // player buffs / systems
  private buff!: BuffSystem;
  private ability!: AbilitySystem;
  private combat!: CombatManager;
  private propsSystem!: PropsSystem;

  // inventory
  private inventory!: InventorySystem;
  private playerAction!: PlayerActionSystem;

  // global map
  private mapMode = false;
  private mapGfx!: Phaser.GameObjects.Graphics;
  private miniMapGfx!: Phaser.GameObjects.Graphics;

  // hud & overlays
  private hud!: GameHUD;
  private overlay!: OverlayManager;
  private fogRenderer!: FogRenderer;
  private fogGOs: Phaser.GameObjects.Rectangle[] = [];
  private telegraphGfx: Phaser.GameObjects.Graphics | null = null;

  // NPCs
  private npcs: NPC[] = [];
  private npcGOs: Map<NPC, Phaser.GameObjects.Image> = new Map();
  private npcSystem!: NPCSystem;

  // composed systems (fase 29-30)
  private companionSys!: CompanionSystem;
  private achievementTracker!: AchievementTracker;
  private endless!: EndlessManager;

  // meta-progression
  private meta!: MetaData;

  // achievement run counters
  private achievementData!: AchievementData;
  private runEliteKills = 0;
  private runShadowKills = 0;
  private runForgeUses = 0;
  private runPotionsUsed = 0;
  private runCompanionRescued = false;

  // bow / aim
  private bow!: BowSystem;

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
  private key4!: Phaser.Input.Keyboard.Key;
  private keyEnter!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: GameSceneData): void {
    this.seed  = data.seed ?? randomSeed();
    this.depth = data.depth ?? 1;
    this.meta  = loadMeta();
    this.progress = data.progress ?? createProgress();
    this.floorPlan = data.floorPlan && data.floorPlan.depth === this.depth
      ? data.floorPlan
      : createFloorPlan({ seed: this.seed, depth: this.depth });
    this.progress.depth = this.depth;
    this.floorEventsApplied = this.progress.floorBlessing !== null || this.progress.floorCurse !== null;
    this.progress.equipped.rangedTier ??= 0;
    this.progress.artifactArrowCharge ??= 0;
    this.progress.quests ??= [];
    this.progress.minstrelBoostKills ??= 0;
    this.progress.fairyUsed ??= false;
    this.progress.endless ??= false;
    this.eventRng            = mulberry32(this.seed ^ (this.depth * 0xC0FFEE37));
    this.achievementData     = loadAchievements();
    this.runEliteKills       = data.runEliteKills       ?? 0;
    this.runShadowKills      = data.runShadowKills      ?? 0;
    this.runForgeUses        = data.runForgeUses        ?? 0;
    this.runPotionsUsed      = data.runPotionsUsed      ?? 0;
    this.runCompanionRescued = data.runCompanionRescued ?? false;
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
    this.key4     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR);
    this.keyH     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.H);
    this.keyB     = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.buildFloor();
    this.hud = new GameHUD(this);
    this.hud.build();
    this.achievementTracker = new AchievementTracker(this.achievementData, this.hud);
    this.endless = new EndlessManager(this.progress.endless ?? false);

    this.logRoomArrival();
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
    this.phylacteryTile      = null;
    this.phylacteryDestroyed = false;
    if (this.phylacteryGO) { this.phylacteryGO.destroy(); this.phylacteryGO = null; }
    this.lastPlayerDir      = null;
    this.arenaCleared       = false;
    this.mapMode            = false;
    this.mantoFirstAttack   = true;
    this.mantoLastRoomIdx   = -1;
    this.eliteWarnedRoomIdx = -1;
    this.questLastRoomIdx   = -1;
    this.questRoomHadEnemies = false;
    this.cachedThemeName    = getTheme(this.depth).name;

    if (this.tileLayer)    this.tileLayer.destroy();
    if (this.entityLayer)  this.entityLayer.destroy();
    if (this.mapGfx)       this.mapGfx.destroy();
    if (this.miniMapGfx)   this.miniMapGfx.destroy();
    if (this.telegraphGfx) { this.telegraphGfx.destroy(); this.telegraphGfx = null; }
    for (const fog of this.fogGOs) fog.destroy();
    this.fogGOs = [];
    this.overlay?.destroy();

    const result = buildFloorImpl(this, {
      seed:                this.seed,
      depth:               this.depth,
      progress:            this.progress,
      inputAdapter:        this.inputAdapter,
      enemyCooldownBonus:  getEnemyCooldownBonus(this.meta),
      portalEarly:         hasUnlock(this.meta, "unlock_portal_early"),
      relicShop:           hasUnlock(this.meta, "unlock_relic_shop"),
      floorPlan:           this.floorPlan,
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
    this.bossRoomIdx      = result.bossRoomIdx;
    this.arenaRoomIdx     = result.arenaRoomIdx;
    this.eliteRoomIdx     = result.eliteRoomIdx;
    this.densityRoomIdx   = result.densityRoomIdx;
    this.bloodPortalRoomIdx = result.bloodPortalRoomIdx;

    // Apply endless mode scaling to spawned enemies
    if (this.progress.endless) applyEndlessScaling(this.enemies, this.depth);

    // Apply floor blessing/curse once per depth; rooms rebuild several times now.
    if (!this.floorEventsApplied) {
      this.progress.floorBlessing = result.floorEvents.blessing;
      this.progress.floorCurse    = result.floorEvents.curse;
      if (result.floorEvents.blessing === "shield") {
        this.player.stats.defense += 1;
        this.progress.defense = this.player.stats.defense;
      }
      this.floorEventsApplied = true;
    }
    this.exitRevealed = result.exitRevealed;
    this.exitGO       = result.exitGO;
    this.tileLayer    = result.tileLayer;
    this.entityLayer  = result.entityLayer;
    this.fogRenderer  = result.fogRenderer;
    this.fogGOs       = result.fogGOs;
    this.visibility   = result.visibility;
    this.mapGfx       = result.mapGfx;
    this.miniMapGfx   = result.miniMapGfx;
    this.overlay      = result.overlay;
    this.telegraphGfx = result.telegraphGfx;
    this.npcs         = result.npcs;
    this.npcGOs       = result.npcGOs;

    // ── companion (fase 30) ──────────────────────────────────────────────────
    this.companionSys?.destroy();
    this.companionSys = new CompanionSystem(this, {
      floor:            this.floor,
      entityLayer:      this.entityLayer,
      effects:          this.effects,
      visibility:       this.visibility,
      props:            this.props,
      propGOs:          this.propGOs,
      sounds:           this.sounds,
      log:              this.log,
      progress:         this.progress,
      combat:           this.combat,
      eventRng:         this.eventRng,
      actorAt:          (x, y) => this.actorAt(x, y) !== null,
      anyOverlayOpen:   () => this.anyOverlayOpen,
      gameOverScheduled:() => this.gameOverScheduled,
      descending:       () => this.descending,
      onRescued:        () => {
        this.runCompanionRescued = true;
        this.triggerAchievementCheck();
      },
    });
    this.companionSys.buildFloor(this.progress.companion, this.floor.entrance);

    const animator = new CharacterAnimator(this);
    animator.startIdle(this.playerGO);
    let idlePhase = 0;
    for (const [, go] of this.enemyGOs) {
      animator.startIdle(go, idlePhase);
      idlePhase = (idlePhase + 200) % 1400;
    }

    this.buff = new BuffSystem({
      player: this.player, progress: this.progress, log: this.log,
      onPotionConsumed: () => { this.runPotionsUsed++; },
    });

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
      meta:           this.meta,
      addItem:        (item) => this.items.push(item),
      spawnParticles: (wx, wy, c, n, l) => this.effects.spawnParticles(wx, wy, c, n, l),
      spawnDamageNumber: (wx, wy, dmg, isCrit) => this.effects.spawnDamageNumber(wx, wy, dmg, isCrit),
      revealExit:     () => this.revealExit(),
      addCorpse:      (x, y, kind) => {
        this.corpses.push({ x, y, kind });
        this.recentDeaths.push({ x, y, kind });
        if (this.recentDeaths.length > 10) this.recentDeaths.shift();
      },
      animator,
      getMantoFirstAttack: () => this.mantoFirstAttack,
      consumeMantoFirstAttack: () => { this.mantoFirstAttack = false; },
      getIaidoReady:  () => this.iaidoReady,
      consumeIaido:   () => { this.iaidoReady = false; },
      getComboMultiplier: () => this.ability?.consumeComboMultiplier() ?? 1,
      getConcentrationCrit: () => this.ability?.consumeConcentrationCrit() ?? false,
      getBackstabTarget: (target) => {
        const attackers = new Set(this.effects?.pendingAttacks.map(pa => pa.attacker) ?? []);
        return this.ability?.consumeBackstab(target, attackers) ?? false;
      },
      isWall: (x, y) => !this.floor.isWalkable(x, y),
      scheduleGameOver: () => this.scheduleGameOver(),
      onKill: ({ isElite, isRanged, isShadow }) => {
        this.npcSystem?.notifyKill();
        this.npcSystem?.notifyWeaponKill(isRanged ? "ranged" : "melee");
        if (isElite) { this.npcSystem?.notifyEliteKill(); this.runEliteKills++; }
        if (isShadow) this.runShadowKills++;
        this.checkQuestRoomClear();
        this.triggerAchievementCheck();
      },
      onPlayerDamaged: () => this.npcSystem?.notifyDamageTaken(),
      onLichDeath: () => {
        if (!this.phylacteryTile || this.phylacteryDestroyed) return false;
        this.phylacteryTile = null;
        this.phylacteryGO?.destroy();
        this.phylacteryGO = null;
        this.log.push("A Filactéria ressuscita o Lich! Destrua-a primeiro!", "death");
        return true;
      },
    });

    this.ability = new AbilitySystem(this, {
      player:           this.player,
      progress:         this.progress,
      floor:            this.floor,
      log:              this.log,
      sounds:           this.sounds,
      buff:             this.buff,
      combat:           this.combat,
      enemies:          this.enemies,
      getLastPlayerDir: () => this.lastPlayerDir,
      actorAt:          (x, y) => this.actorAt(x, y),
      spawnParticles:   (wx, wy, c, n, l) => this.effects?.spawnParticles(wx, wy, c, n, l),
    });

    this.propsSystem = new PropsSystem(this, {
      player:           this.player,
      progress:         this.progress,
      stats:            this.player.stats,
      log:              this.log,
      sounds:           this.sounds,
      props:            this.props,
      propGOs:          this.propGOs,
      shopItems:        result.shopItems,
      fleetingMerchantItems: result.fleetingMerchantItems,
      extraTrapDamage:  () => this.progress.floorCurse === "blood" ? CURSE_BLOOD_BONUS : 0,
      onBloodPortal:    (px, py) => this.spawnBloodPortalEnemy(px, py),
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
      key4:             this.key4,
      onForgeUsed:      () => { this.runForgeUses++; this.triggerAchievementCheck(); },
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
      applyPlayerCurse:     (turns) => this.buff.applyCurse(turns),
      applyPlayerKnockback: (dx, dy) => {
        const tx = this.player.gridPos.x + dx;
        const ty = this.player.gridPos.y + dy;
        if (this.floor.isWalkable(tx, ty) && !this.actorAt(tx, ty)) {
          this.player.commitMove(dx, dy);
        }
      },
      isGameOverScheduled:() => this.gameOverScheduled,
      isDescending:       () => this.descending,
      isOverlayOpen:      () => this.anyOverlayOpen,
      onPlayerDamaged:    () => this.npcSystem?.notifyDamageTaken(),
      extraFireDamage:    () => this.progress.floorCurse === "blood" ? CURSE_BLOOD_BONUS : 0,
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
      isTileLit:       (x, y) => this.visibility.get(x, y) === VIS.VISIBLE,
      stealPlayerConsumable: () => this.combat.resolvePixiuSteal(),
      playerHasArtifact: () => this.progress.artifacts.length > 0,
      isSmokyTile:       (x, y) => this.ability?.isSmokyTile(x, y) ?? false,
      applyPlayerTransform: (_turns) => {
        const wukong = this.enemies.find(e => e.kind === "sun_wukong");
        if (!wukong) return;
        wukong.stats.attack = Math.max(wukong.stats.attack, this.player.stats.attack);
      },
      // fase 2B
      applyPlayerKnockback: (dx, dy) => {
        const tx = this.player.gridPos.x + dx;
        const ty = this.player.gridPos.y + dy;
        if (this.floor.isWalkable(tx, ty) && !this.actorAt(tx, ty)) {
          this.player.commitMove(dx, dy);
        }
      },
      applyPlayerStun:         (turns) => this.buff.applyStun(turns),
      applyPlayerCurseDefense: (amount, turns) => this.buff.applyDefDebuff(amount, turns),
      applyPlayerStiffness:    (turns) => this.buff.applyStiffness(turns),
      recentDeaths:            this.recentDeaths,
      igniteTile:              (x, y) => this.effects.igniteTile(x, y),
      playerShadowActive:      () =>
        this.progress.classId === "bandoleiro" && this.playerStandingTurns >= SHADOW_STAND_TURNS,
      spawnPhylactery:         (x, y) => {
        if (this.phylacteryGO) this.phylacteryGO.destroy();
        this.phylacteryTile = { x, y };
        this.phylacteryDestroyed = false;
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const g = this.add.graphics().setDepth(11);
        g.lineStyle(2, 0x9c64f0, 1);
        g.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        g.fillStyle(0x9c64f0, 0.5);
        g.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        this.phylacteryGO = g;
        this.tweens.add({ targets: g, alpha: 0.25, duration: 600, yoyo: true, repeat: -1 });
      },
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
      performAttack:   (a, d, opts) => this.combat.performAttack(a, d, opts),
      killEnemy:       (e) => this.combat.killEnemy(e),
      finishPlayerTurn:(check) => this.finishPlayerTurn(check),
      clearInput:      () => this.inputAdapter.clear(),
    });
    this.bow.reset();

    this.inventory = new InventorySystem({
      scene:          this,
      player:         this.player,
      progress:       this.progress,
      log:            this.log,
      sounds:         this.sounds,
      items:          this.items,
      itemGOs:        this.itemGOs,
      overlay:        this.overlay,
      inputAdapter:   this.inputAdapter,
      buff:           this.buff,
      bow:            this.bow,
      spawnParticles: (wx, wy, c, n, l) => this.effects.spawnParticles(wx, wy, c, n, l),
      keyI:           this.keyI,
      keyEsc:         this.keyEsc,
      keyEnter:       this.keyEnter,
      getCompanion:   () => this.companionSys.state,
    });

    this.playerAction = new PlayerActionSystem({
      player:           this.player,
      progress:         this.progress,
      floor:            this.floor,
      log:              this.log,
      sounds:           this.sounds,
      buff:             this.buff,
      bow:              this.bow,
      propsSystem:      this.propsSystem,
      combat:           this.combat,
      effects:          this.effects,
      inputAdapter:     this.inputAdapter,
      actorAt:          (x, y) => this.actorAt(x, y),
      getLastPlayerDir: () => this.lastPlayerDir,
      setLastPlayerDir: (dir) => { this.lastPlayerDir = dir; },
      relics:           this.progress.relics,
      getNearestEnemy:  () => {
        let best: { x: number; y: number } | null = null;
        let bestDist = Infinity;
        for (const e of this.enemies) {
          if (e.isDead) continue;
          const d = Math.abs(e.gridPos.x - this.player.gridPos.x) + Math.abs(e.gridPos.y - this.player.gridPos.y);
          if (d < bestDist) { bestDist = d; best = e.gridPos; }
        }
        return best;
      },
      getClassId:       () => this.progress.classId ?? null,
      pendingAttacks:   this.effects.pendingAttacks,
      scheduleGameOver: () => this.scheduleGameOver(),
      onPlayerAttacked: () => this.npcSystem?.notifyPlayerAttacked(),
      onPlayerDamaged:  () => this.npcSystem?.notifyDamageTaken(),
    });

    this.npcSystem = new NPCSystem({
      progress:     this.progress,
      log:          this.log,
      overlay:      this.overlay,
      npcs:         this.npcs,
      npcGOs:       this.npcGOs,
      lootRng:      this.lootRng,
      depth:        this.depth,
      addItem:      (kind, tier = 0) => this.combat.spawnLootDrop(this.player.gridPos.x, this.player.gridPos.y, kind, tier),
      playerGridX:  () => this.player.gridPos.x,
      playerGridY:  () => this.player.gridPos.y,
      keyE:         this.keyE,
      keyEsc:       this.keyEsc,
      keyEnter:     this.keyEnter,
      descend:      (skip) => this.descendPortal(skip),
    });

    this.cameras.main.setBounds(0, 0, WORLD_W * TILE_SIZE, WORLD_H * TILE_SIZE);
    this.cameras.main.startFollow(this.playerGO, true, 0.1, 0.1);
    this.recomputeFov();
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.buff.tick(dt);
    this.ability.tick(dt);
    this.playerAction.tick(dt);

    if (Phaser.Input.Keyboard.JustDown(this.keyM)) {
      this.mapMode = !this.mapMode;
      if (this.mapMode) this.drawMapOverlay();
      else this.mapGfx.clear();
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
    } else if (this.inventory.isOpen) {
      this.inventory.handleInput();
      this.inventory.updateTooltip(dt, this.input.activePointer);
    } else if (this.npcSystem.npcMode) {
      this.npcSystem.handleDialog();
    } else if (this.propsSystem.altarMode) {
      this.propsSystem.handleAltar();
    } else if (this.propsSystem.fountainMode) {
      this.overlay.drawFountain();
      this.propsSystem.handleFountain();
    } else if (this.propsSystem.shopMode) {
      this.overlay.drawShop();
      this.propsSystem.handleShop();
    } else if (this.propsSystem.forgeMode) {
      this.overlay.drawForge();
      this.propsSystem.handleForge();
    } else {
      if (this.inventory.tryOpen()) {
        // inventory opened
      } else if (Phaser.Input.Keyboard.JustDown(this.keyQ) && this.progress.classId) {
        if (this.ability.trySkill1()) this.finishPlayerTurn(false);
      } else if (Phaser.Input.Keyboard.JustDown(this.keyH) || Phaser.Input.Keyboard.JustDown(this.key1)) {
        this.buff.tryUsePotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyE) || Phaser.Input.Keyboard.JustDown(this.key2)) {
        if (!this.companionSys.checkRescue(this.player.gridPos) && !this.npcSystem.checkProximity()) this.buff.tryUseFuryPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyR) || Phaser.Input.Keyboard.JustDown(this.key3)) {
        this.buff.tryUseTankPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyT) || Phaser.Input.Keyboard.JustDown(this.key4)) {
        this.buff.tryUseShieldPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyG)) {
        this.buff.tryUseAgilityPotion();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyX) && this.progress.equipped.ranged === "bow") {
        this.bow.cycleArrow();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyV) && this.progress.equipped.ranged === "bow") {
        this.bow.cycleWeaponMode();
      }

      const ptr = this.input.mousePointer;
      const bowReady = this.progress.equipped.ranged === "bow" && this.bow.weaponMode !== "melee";
      if (bowReady && ptr.rightButtonDown()) {
        if (!this.bow.aimMode) this.bow.enterAimMode();
      } else if (this.bow.aimMode && !ptr.rightButtonDown()) {
        this.bow.exitAimMode();
      }
      if (this.bow.aimMode && Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
        this.bow.exitAimMode();
      }

      if (this.bow.aimMode) {
        this.bow.handleMouseAim();
        this.bow.drawAimOverlay();
      }

      if (Phaser.Input.Keyboard.JustDown(this.keyZ)) {
        if (this.playerAction.tryRoll()) {
          const exited = this.finishPlayerTurn(true);
          if (!exited) this.player.cooldown = 0;
        }
      } else if (Phaser.Input.Keyboard.JustDown(this.keyF) && this.progress.classId) {
        if (this.ability.trySkill2()) this.finishPlayerTurn(false);
      } else {
        const action = this.player.update(dt);
        if (action && !this.player.isDead) {
          if (this.progress.floorCurse === "confusion" && this.eventRng.next() < CURSE_CONFUSION_CHANCE) {
            this.player.cooldown = this.buff.actionCooldown;
            this.log.push("Confusão! Ação desperdiçada.", "bad");
          } else {
            const consumed = this.playerAction.resolve(action);
            if (consumed) {
              if (this.finishPlayerTurn(action.kind === "move")) return;
            }
          }
        } else if (!action && this.player.cooldown > 0 && !this.player.isDead) {
          // #33: jitter when input blocked by cooldown
          this.inputJitterTimer -= dt;
          const dir = this.inputAdapter.peekDirection();
          if (dir && this.inputJitterTimer <= 0 && !this.inputJitterActive) {
            this.inputJitterTimer = 0.15;
            this.inputJitterActive = true;
            const ox = this.playerGO.x;
            const oy = this.playerGO.y;
            this.tweens.add({
              targets: this.playerGO,
              x: ox + dir.x * 2, y: oy + dir.y * 2,
              duration: 40, yoyo: true,
              onComplete: () => { this.inputJitterActive = false; },
            });
          }
        } else {
          this.inputJitterActive = false;
        }
      }
    }

    for (let i = 0; i < this.enemies.length; i++) this.enemies[i]!.update(dt);

    this.enemyAI.tick(dt);
    this.effects.tick(dt);
    this.companionSys.tick(dt, this.player, this.enemies);

    this.playerGO.x = this.player.renderPos.x * TILE_SIZE + TILE_SIZE / 2;
    this.playerGO.y = this.player.renderPos.y * TILE_SIZE + TILE_SIZE / 2;
    // #20: i-frame white flash during roll invulnerability
    if (this.player.rollInvulnerableFor > 0) {
      this.playerGO.setTint(Math.round(Date.now() / 80) % 2 === 0 ? 0xffffff : 0xaaddff);
    } else {
      this.playerGO.clearTint();
    }
    for (const [enemy, go] of this.enemyGOs) {
      go.x = enemy.renderPos.x * TILE_SIZE + TILE_SIZE / 2;
      go.y = enemy.renderPos.y * TILE_SIZE + TILE_SIZE / 2;
      const vis = this.visibility.get(enemy.gridPos.x, enemy.gridPos.y);
      const ev = vis === VIS.VISIBLE;
      if (go.visible !== ev) go.setVisible(ev);
    }
    for (const [prop, go] of this.propGOs) {
      const vis = this.visibility.get(prop.pos.x, prop.pos.y);
      const pv = vis !== VIS.HIDDEN && prop.alive;
      if (go.visible !== pv) go.setVisible(pv);
    }
    for (const [item, go] of this.itemGOs) {
      const vis = this.visibility.get(item.pos.x, item.pos.y);
      const iv = vis !== VIS.HIDDEN;
      if (go.visible !== iv) go.setVisible(iv);
    }
    for (const [npc, go] of this.npcGOs) {
      const vis = this.visibility.get(npc.gridPos.x, npc.gridPos.y);
      const nv = vis !== VIS.HIDDEN && !npc.interacted;
      if (go.visible !== nv) go.setVisible(nv);
    }
    this.companionSys.updateRender(dt);

    this.hud.update({
      depth: this.depth,
      themeName: this.cachedThemeName,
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
      skill1Cd: this.ability.skill1Cd,
      skill2Cd: this.ability.skill2Cd,
      concentrationReady: this.ability.concentrationReady,
      backstabReady: this.ability.backstabReady,
      log: this.log,
      floorBlessingLabel: this.progress.floorBlessing ? BLESSING_LABELS[this.progress.floorBlessing] : null,
      floorCurseLabel:    this.progress.floorCurse    ? CURSE_LABELS[this.progress.floorCurse]       : null,
      activeStatusEffects: this.buff.getActiveEffects(),
    });
  }

  private finishPlayerTurn(checkExit: boolean): boolean {
    const leadSole = this.progress.relics.includes("relic_lead_sole");
    let cooldown = leadSole ? 0 : this.buff.actionCooldown;
    if (!leadSole && this.progress.floorBlessing === "speed") cooldown *= BLESSING_SPEED_MULT;
    this.player.cooldown = cooldown;
    this.updateMantoRoomTracking();
    this.updateIaidoTracking();
    this.updateEliteRoomWarning();
    this.updateQuestRoomTracking();
    // Shadow: track standing turns (checkExit=true means player physically moved)
    if (checkExit) {
      if (this.playerStandingTurns >= SHADOW_STAND_TURNS && this.progress.classId === "bandoleiro") {
        this.playerStandingTurns = 0;
        this.log.push("Sombra dissipada — você se moveu.", "info");
      } else {
        this.playerStandingTurns = 0;
      }
    } else {
      this.playerStandingTurns++;
      if (this.playerStandingTurns === SHADOW_STAND_TURNS && this.progress.classId === "bandoleiro") {
        this.log.push("Sombra! Inimigos perderam o rastro.", "good");
      }
    }
    this.log.advanceTurn();
    this.progress.turns += 1;
    for (const p of this.props) {
      if (p.kind === "fleeing_merchant" && p.alive && p.actionsLeft !== undefined) {
        p.actionsLeft--;
        if (p.actionsLeft <= 0) {
          p.alive = false;
          const go = this.propGOs.get(p);
          if (go) { this.tweens.add({ targets: go, alpha: 0, duration: 300, onComplete: () => go.destroy() }); this.propGOs.delete(p); }
          if (!this.propsSystem.shopMode || !this.propsSystem.fleetingMode) {
            this.log.push("O comerciante fugitivo foi embora!", "bad");
          }
          this.propsSystem.shopMode    = false;
          this.propsSystem.fleetingMode = false;
        }
      }
    }
    this.bow.tickArtifactQuiver();
    this.buff.advanceSlowTurn();
    this.buff.advanceAgilityTurn();
    this.buff.advanceHexTurn();
    this.buff.advanceStunnedTurn();
    this.buff.advanceFearedTurn();
    this.buff.advanceRigidityTurn();
    this.buff.advanceStiffnessTurn();

    if (this.buff.rollCooldownTurns > 0) this.buff.rollCooldownTurns--;

    // Phylactery destruction: player steps on the tile
    if (this.phylacteryTile && !this.phylacteryDestroyed) {
      const { x, y } = this.player.gridPos;
      if (x === this.phylacteryTile.x && y === this.phylacteryTile.y) {
        this.phylacteryDestroyed = true;
        this.phylacteryGO?.destroy();
        this.phylacteryGO = null;
        this.log.push("Você destruiu a Filactéria! O Lich não pode renascer.", "good");
      }
    }

    const { x, y } = this.player.gridPos;
    this.recomputeFov();

    if (checkExit && this.floor.getTile(x, y) === Tile.DOOR) {
      if (this.tryEnterDoor()) return true;
    }

    if (checkExit && this.floor.getTile(x, y) === Tile.EXIT) {
      if (!this.exitRevealed) {
        this.log.push("Derrote o boss para sair!", "bad");
      } else {
        const exitRoom = this.floor.rooms.find(r => roomContains(r, x, y));
        const aliveInRoom = exitRoom
          ? this.enemies.filter(e => !e.isDead && roomContains(exitRoom, e.gridPos.x, e.gridPos.y))
          : [];
        if (aliveInRoom.length > 0) {
          this.log.push("Derrote os inimigos para sair!", "bad");
          this.updateExitTint();
          return false;
        }
        this.descending = true;
        this.effects.reset();
        this.cameras.main.fade(400, 0, 0, 0, false, (_cam: unknown, t: number) => {
          if (t === 1) this.descend();
        });
        return true;
      }
    }
    this.updateExitTint();

    this.inventory.checkItemPickup();
    this.propsSystem.checkSpecialProps();
    this.checkArena();
    this.checkPortal();
    this.npcSystem?.notifyGold(this.progress.gold);
    this.npcSystem?.tryClaimPendingRewards();
    return false;
  }

  private get anyOverlayOpen(): boolean {
    return this.mapMode || this.inventory.isOpen || this.propsSystem.altarMode || this.propsSystem.fountainMode || this.propsSystem.shopMode || this.propsSystem.forgeMode || this.npcSystem?.npcMode;
  }

  private tryEnterDoor(): boolean {
    if (!currentRoomHasDoors(this.floorPlan)) return false;
    const dir = this.doorDirAt(this.player.gridPos);
    if (!dir) return false;

    if (!this.currentRoomObjectiveComplete()) {
      const room = getCurrentRoom(this.floorPlan);
      this.log.push(
        room.objective === "defeat_boss"
          ? "Derrote o boss antes de atravessar a porta!"
          : "Limpe a sala antes de atravessar a porta!",
        "bad",
      );
      return false;
    }

    this.persistProgressForRoomTransition();
    advanceFloorPlan(this.floorPlan, dir);
    saveRun(this.seed, this.depth, this.progress, this.floorPlan);
    this.effects.reset();
    this.buildFloor();
    this.logRoomArrival();
    this.cameras.main.flash(180, 0, 0, 0);
    return true;
  }

  private doorDirAt(pos: { x: number; y: number }): DoorDir | null {
    const room = this.floor.rooms[0];
    if (!room) return null;
    const positions = doorPositions(room);
    for (const dir of DOOR_DIRS) {
      const p = positions[dir];
      if (p.x === pos.x && p.y === pos.y) return dir;
    }
    return null;
  }

  private currentRoomObjectiveComplete(): boolean {
    const room = getCurrentRoom(this.floorPlan);
    if (room.objective === "none" || room.objective === "descend") return true;
    return this.enemies.every(e => e.isDead);
  }

  private persistProgressForRoomTransition(): void {
    this.progress.hp        = this.player.stats.hp;
    this.progress.maxHp     = this.player.stats.maxHp;
    this.progress.attack    = this.player.stats.attack;
    this.progress.defense   = this.player.stats.defense;
    this.progress.companion = this.companionSys.state ? { ...this.companionSys.state } : null;
  }

  private logRoomArrival(): void {
    const room = getCurrentRoom(this.floorPlan);
    const label = roomKindLabel(room.kind);
    if (room.kind === "boss") {
      const bossName = getBossDisplayName(this.depth) ?? "Boss";
      this.log.push(`Sala ${room.ordinal}/${this.floorPlan.targetRoomCount}: ${bossName}.`, "death");
      return;
    }
    if (room.kind === "exit") {
      this.log.push(`Sala ${room.ordinal}/${this.floorPlan.targetRoomCount}: saida do andar.`, "good");
      return;
    }
    if (room.kind === "fountain") {
      this.log.push(`Sala ${room.ordinal}/${this.floorPlan.targetRoomCount}: fonte antes do perigo.`, "good");
      return;
    }
    this.log.push(`Sala ${room.ordinal}/${this.floorPlan.targetRoomCount}: ${label}.`, "info");
  }


  private drawMapOverlay(): void {
    if (this.floorPlan) {
      drawFloorPlanOverlay(this.mapGfx, this.floorPlan, getTheme(this.depth));
      return;
    }
    const markers: RoomMarker[] = [];
    const addRoomMarker = (idx: number, color: number) => {
      const r = this.floor.rooms[idx];
      if (r) markers.push({ x: Math.floor(r.x + r.w / 2), y: Math.floor(r.y + r.h / 2), color });
    };
    if (this.eliteRoomIdx >= 0)   addRoomMarker(this.eliteRoomIdx,   0xff6600);
    if (this.densityRoomIdx >= 0) addRoomMarker(this.densityRoomIdx, 0xcc44ff);
    drawMapOverlay(this.mapGfx, this.floor, this.enemies, this.player, getTheme(this.depth), markers);
  }

  private drawMiniMap(): void {
    drawMiniMap(this.miniMapGfx, this.floor, this.enemies, this.player, this.visibility, this.exitRevealed,
      this.progress.relics.includes("relic_predator_eye"));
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


  private updateQuestRoomTracking(): void {
    const { x, y } = this.player.gridPos;
    const roomIdx = this.floor.rooms.findIndex(r => roomContains(r, x, y));
    if (roomIdx === this.questLastRoomIdx) return;

    // Left previous room: if it had enemies and player didn't attack, reward pacifist quest
    if (this.questLastRoomIdx >= 0 && this.questRoomHadEnemies) {
      this.npcSystem?.notifyRoomCleared();
    }

    // Entered new room
    this.questLastRoomIdx = roomIdx;
    if (roomIdx >= 0) {
      const room = this.floor.rooms[roomIdx]!;
      this.questRoomHadEnemies = this.enemies.some(
        e => !e.isDead && roomContains(room, e.gridPos.x, e.gridPos.y),
      );
      this.npcSystem?.notifyRoomEntered();
    } else {
      this.questRoomHadEnemies = false;
    }
  }

  private checkQuestRoomClear(): void {
    const { x, y } = this.player.gridPos;
    const room = this.floor.rooms.find(r => roomContains(r, x, y));
    if (!room) return;
    const aliveInRoom = this.enemies.some(e => !e.isDead && roomContains(room, e.gridPos.x, e.gridPos.y));
    if (!aliveInRoom && this.questRoomHadEnemies) {
      this.questRoomHadEnemies = false;
    }
  }

  private updateMantoRoomTracking(): void {
    if (!this.progress.relics.includes("relic_assassin_cloak")) return;
    const { x, y } = this.player.gridPos;
    const roomIdx = this.floor.rooms.findIndex(r => roomContains(r, x, y));
    if (roomIdx !== this.mantoLastRoomIdx) {
      this.mantoLastRoomIdx = roomIdx;
      this.mantoFirstAttack = true;
    }
  }

  private updateIaidoTracking(): void {
    if (this.progress.classId !== "samurai") return;
    const { x, y } = this.player.gridPos;
    const roomIdx = this.floor.rooms.findIndex(r => roomContains(r, x, y));
    if (roomIdx >= 0 && roomIdx !== this.lastIaidoRoomIdx) {
      this.lastIaidoRoomIdx = roomIdx;
      this.iaidoReady = true;
    }
  }

  private updateEliteRoomWarning(): void {
    const { x, y } = this.player.gridPos;
    const roomIdx = this.floor.rooms.findIndex(r => roomContains(r, x, y));
    if (roomIdx === this.eliteWarnedRoomIdx || roomIdx < 0) return;
    this.eliteWarnedRoomIdx = roomIdx;
    const room = this.floor.rooms[roomIdx]!;
    for (const e of this.enemies) {
      if (e.isDead || !e.elite) continue;
      if (!roomContains(room, e.gridPos.x, e.gridPos.y)) continue;
      const modLabel = e.eliteModifier ? ` [${ELITE_MODIFIER_LABEL[e.eliteModifier]}]` : "";
      this.log.push(`Há um ${e.label} ELITE${modLabel} na sala!`, "death");
    }
  }

  private checkPortal(): void {
    const { x, y } = this.player.gridPos;
    const portal = this.props.find(p => p.kind === "portal" && p.alive && p.pos.x === x && p.pos.y === y);
    if (!portal) return;
    portal.alive = false;
    const skip = 2 + Math.floor(this.lootRng.next() * 3); // skip 2-4 floors
    this.log.push(`Portal! Saltando ${skip + 1} andares...`, "good");
    this.descendPortal(skip);
  }

  private updateExitTint(): void {
    if (!this.exitGO || !this.exitRevealed) return;
    const { x: ex, y: ey } = this.floor.exit;
    const exitRoom = this.floor.rooms.find(r => roomContains(r, ex, ey));
    const blocked = exitRoom
      ? this.enemies.some(e => !e.isDead && roomContains(exitRoom, e.gridPos.x, e.gridPos.y))
      : false;
    this.exitGO.setTint(blocked ? 0xff4444 : 0xffffff);
  }

  private revealExit(): void {
    const room = getCurrentRoom(this.floorPlan);
    if (room.kind === "boss" && currentRoomHasDoors(this.floorPlan)) {
      this.log.push("O boss caiu. As portas se abriram.", "good");
      return;
    }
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
    const sr = SIGHT_RADIUS - (this.progress.floorCurse === "darkness" ? 2 : 0);
    this.fogRenderer.render(px, py, this.visibility, this.floor, this.props, sr);
    this.drawMiniMap();
  }

  private descend(skipFloors = 0): void {
    this.effects.pendingAttacks.length = 0;
    // Restore HP penalty from cursed altars
    if (this.progress.altarHpPenalty > 0) {
      this.player.stats.maxHp += this.progress.altarHpPenalty;
      this.player.stats.hp     = Math.min(this.player.stats.hp + this.progress.altarHpPenalty, this.player.stats.maxHp);
      this.progress.altarHpPenalty = 0;
    }
    // Un-apply shield blessing
    if (this.progress.floorBlessing === "shield") {
      this.player.stats.defense = Math.max(0, this.player.stats.defense - 1);
    }
    this.progress.floorBlessing = null;
    this.progress.floorCurse    = null;
    this.progress.hp        = this.player.stats.hp;
    this.progress.maxHp     = this.player.stats.maxHp;
    this.progress.attack    = this.player.stats.attack;
    this.progress.defense   = this.player.stats.defense;
    this.progress.companion = this.companionSys.state ? { ...this.companionSys.state } : null;
    const nextDepth = this.depth + 1 + skipFloors;
    this.npcSystem?.notifyDepth(nextDepth);
    this.npcSystem?.notifyTurnCount(this.progress.turns);
    this.npcSystem?.tryClaimPendingRewards();
    this.triggerAchievementCheck();
    if (this.depth === ENDLESS_START_DEPTH && !this.progress.endless) {
      deleteSave();
      this.triggerVictoryAchievements();
      this.scene.start("VictoryScene", { progress: this.progress, seed: this.seed } as VictoryData);
      return;
    }
    saveRun(this.seed, nextDepth, this.progress);
    this.scene.restart({
      seed: this.seed, depth: nextDepth, progress: this.progress,
      runEliteKills:       this.runEliteKills,
      runShadowKills:      this.runShadowKills,
      runForgeUses:        this.runForgeUses,
      runPotionsUsed:      this.runPotionsUsed,
      runCompanionRescued: this.runCompanionRescued,
    } as GameSceneData);
  }

  private descendPortal(skip: number): void {
    this.descending = true;
    this.effects.reset();
    this.cameras.main.fade(400, 0, 0, 0, false, (_cam: unknown, t: number) => {
      if (t === 1) this.descend(skip);
    });
  }

  private spawnBloodPortalEnemy(px: number, py: number): void {
    const boss = spawnBloodPortalBoss(this.floor, this.depth, this.bloodPortalRoomIdx);
    if (!boss) return;
    this.enemies.push(boss);
    const go = this.entityLayer.scene.add.image(
      boss.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
      boss.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
      ENEMY_TEX_MAP[boss.kind],
    ).setOrigin(0.5).setScale(boss.displayScale);
    go.setTint(0xff2200);
    this.enemyGOs.set(boss, go);
    this.entityLayer.add(go);
    this.log.push(`Portal de Sangue! ${boss.kind} emerge enfraquecido!`, "death");
    void px; void py;
  }

  private endGame(): void {
    deleteSave();
    this.triggerAchievementCheck();
    if (this.endless.active) {
      this.endless.submitScore(this.progress.depth, this.progress.kills, this.progress.classId);
    }
    this.scene.start("GameOverScene", { progress: this.progress, seed: this.seed } as GameOverData);
  }

  private buildAchievementInput(isVictory: boolean): import("../systems/AchievementSystem").AchievementCheckInput {
    const eq = this.progress.equipped;
    return {
      kills:              this.progress.kills,
      depth:              this.depth,
      level:              this.progress.level,
      gold:               this.progress.gold,
      relicsCount:        this.progress.relics.length,
      defeatedBossKinds: this.progress.defeatedBossKinds,
      isVictory,
      endless:            this.progress.endless,
      companionRescued:   this.runCompanionRescued,
      equippedAllSlots:   eq.melee !== null && eq.ranged !== null && eq.armor !== null
                            && eq.helmet !== null && eq.boots !== null,
      eliteKills:         this.runEliteKills,
      shadowKills:        this.runShadowKills,
      forgeUses:          this.runForgeUses,
      potionsUsed:        this.runPotionsUsed,
      classId:            this.progress.classId,
    };
  }

  private triggerVictoryAchievements(): void {
    this.achievementTracker.checkVictory(this.buildAchievementInput(true));
  }

  private triggerAchievementCheck(): void {
    this.achievementTracker.check(this.buildAchievementInput(false));
  }
}
