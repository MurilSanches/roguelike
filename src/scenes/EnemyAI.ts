import * as Phaser from "phaser";
import { TILE_SIZE } from "../config/phaserConfig";
import {
  AI_NOISE_CHANCE, AI_NOISE_DIST, ATTACK_TELEGRAPH_S,
  DRAGON_AGGRO_COOLDOWN_S, DRAGON_CHARGE_TELEGRAPH_S, DRAGON_PHASE2_INVULN_S, DRAGON_TAIL_TELEGRAPH_S,
  ELITE_REGEN_INTERVAL_S,
  GHOST_KING_PHASE2_COOLDOWN_S, GHOST_KING_PHASE3_COOLDOWN_S,
  GOBLIN_KING_PHASE2_COOLDOWN_S, GOBLIN_KING_PHASE3_COOLDOWN_S,
  JIANGSHI_PHASE2_COOLDOWN_S, JIANGSHI_PHASE3_COOLDOWN_S,
  KUN_PHASE2_COOLDOWN_S, KUN_PHASE3_COOLDOWN_S,
  LICH_HEX_TURNS, LICH_PHASE2_COOLDOWN_S, LICH_PHASE3_COOLDOWN_S,
  ORC_KING_PHASE2_COOLDOWN_S, ORC_KING_PHASE3_COOLDOWN_S,
  DRAGON_PHASE3_COOLDOWN_S,
  SUN_WUKONG_PHASE2_COOLDOWN_S, SUN_WUKONG_PHASE3_COOLDOWN_S,
  TROLL_KING_PHASE2_COOLDOWN_S, TROLL_KING_PHASE3_COOLDOWN_S,
  BOSS_PHASE2_HP, BOSS_PHASE3_HP, DRAGON_PHASE2_HP, DRAGON_PHASE3_HP,
  MIDGARD_SERPENTE_PHASE2_COOLDOWN_S, MIDGARD_SERPENTE_PHASE3_COOLDOWN_S,
  THOR_PHASE2_COOLDOWN_S, THOR_PHASE3_COOLDOWN_S,
  LOKI_PHASE2_COOLDOWN_S, LOKI_PHASE3_COOLDOWN_S,
  JI_SUMMON_CD, JI_CURSE_DEF_CD,
  GK_FRENZY_CD,
  SW_CLOUD_STEP_CD,
  OK_BATTLE_CRY_CD, OK_SUMMON_ORCS_CD, OK_RAMPAGE_CD,
} from "../config/gameConstants";
import type { Actor } from "../entities/Actor";
import { Enemy, type EnemyKind } from "../entities/Enemy";
import type { Player } from "../entities/Player";
import type { Floor } from "../world/Floor";
import { roomContains } from "../world/Room";
import {
  decideGoblin, decideLich, decideDragon, decideReaper, decideNecromancer,
  decideGoblinKing, decideOrcKing, decideTrollKing, decideGhostKing,
  decideLong, decideFenghuang, decideQilin, decidePixiu, decideNineTailFox, decideNian,
  decideNineHeadBird, decideJiangshi, decideKun, decideSunWukong,
  decideGoblinBehavior, decideOrc, decideTroll, decideSkeleton, decideArcher, decideGhostBehavior,
  decideViking, decideValkyrie, decideIceJotun, decideFenrirWolf,
  decideMidgardSerpente, decideThor, decideLoki,
  hasLineOfSight,
  LICH_SPECIAL_COOLDOWN, DRAGON_SPECIAL_COOLDOWN, NECROMANCER_SPECIAL_COOLDOWN,
  GOBLIN_KING_SPECIAL_COOLDOWN, ORC_KING_SPECIAL_COOLDOWN,
  TROLL_KING_SPECIAL_COOLDOWN, GHOST_KING_SPECIAL_COOLDOWN,
  NIAN_SPECIAL_COOLDOWN, NINE_TAIL_FOX_SPECIAL_COOLDOWN,
  JIANGSHI_SPECIAL_COOLDOWN, KUN_SPECIAL_COOLDOWN, SUN_WUKONG_SPECIAL_COOLDOWN,
  GOBLIN_DASH_COOLDOWN, ORC_SLAM_COOLDOWN, TROLL_STOMP_COOLDOWN,
  SKELETON_SPEAR_COOLDOWN, ARCHER_SUPPRESSION_COOLDOWN, GHOST_WAIL_COOLDOWN,
} from "../systems/AISystem";
import {
  buildAttackTiles, buildBreathConeTiles, buildDragonChargeTiles, buildTailSweepTiles,
  buildScytheTiles, buildRushTiles, buildRadialTiles, buildHauntTiles,
  buildNianChargeTiles, buildJiangshiJumpTiles, buildWaveTiles,
  buildDashAttackTiles, buildKnockbackSlamTiles, buildGroundStompTiles,
  buildBoneSpearTiles, buildWailTiles, buildSuppressionTiles,
} from "../systems/AttackPatterns";
import {
  lichTeleportTarget, nearbyFreeForSummon, nearbyCorpse,
  teleportLich, resolveBoneBarrier, resolveSpread, resolveCurse,
  resolveAoe, resolveSummon, repositionDragonAway,
  resolveDragonArenaWaves, resolveRevive, resolveSpawnClones,
  // fase 2B
  resolveRockThrow, resolveWarCry, resolveDoubleStrike, resolveMineField, resolveSacrifice,
  resolveSoulDrain, resolveWailAoe, resolveBansheeScream, resolveWraithform,
  resolveStaffSpin, resolveStaffExtend, resolveClone72, resolveHavoc, resolveGoldenStaffSlam,
  resolveHurlBoulder, resolveBattleCry, resolveSummonOrcs, resolveCleaveArc,
  resolveGroundShatter, resolveRampage, resolveCallToArms,
  resolveFrostNova, resolveSoulRip, resolveNecroSurge, resolveDeathCoil,
  resolveTripleCast, resolveBonePrison, resolvePhylacterySpawn,
  resolveQiDrain, resolveHopCombo, resolveBloodMissile, resolveBloodNova,
  resolveTreeSmash, resolveEarthquake, resolveBoulderRoll, resolveTrollWarCry,
  resolveEarthSpikeFloor, resolveGiantStomp,
  resolveWingGust, resolveClawRake, resolveInferno, resolveDragonRoar,
  resolveMultiBreath, resolveMeteorRain,
  resolveTidalPressure, resolveDeepCurrent, resolveSeaSurge, resolveTsunami,
  resolveVoidWave, resolveAbyssalPull, resolveTidalApocalypse,
  // nordic
  resolveShieldBash, resolveFrenzyStrike, resolveSpearThrow, resolveIceSlam, resolvePackHowl,
  resolveSerpentWave, resolvePoisonBorder, resolveSerpentTail, resolveSerpentCoil, resolveVenomStorm,
  resolveHammerThrow, resolveLightningStrike, resolveChainLightning,
  resolveSummonValkyries, resolveStormForm, resolveMjolnirSpin,
  resolveSpawnLokiClones, resolveLokiSwap, resolveControlHex, resolveIllusionAttack,
  resolveChaosField, resolveTrueForm,
} from "./BossActions";
import { manhattan } from "../utils/math";
import type { Rng } from "../utils/rng";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { PendingAttack } from "./GameTypes";
import { BOSS_CYCLE_KINDS } from "../entities/spawnBoss";

export interface EnemyAIContext {
  floor: Floor;
  player: Player;
  enemies: Enemy[];
  log: MessageLog;
  sounds: SoundSystem;
  lootRng: Rng;
  depth: number;
  pendingAttacks: PendingAttack[];
  entityLayer: Phaser.GameObjects.Layer;
  enemyGOs: Map<Enemy, Phaser.GameObjects.Image>;
  actorAt: (x: number, y: number) => Actor | null;
  propBlocksAt: (x: number, y: number) => boolean;
  launchProjectile: (e: Enemy, tx: number, ty: number) => void;
  spawnParticles: (wx: number, wy: number, color: number, count?: number, lifespan?: number) => void;
  scheduleGameOver: () => void;
  killEnemy: (e: Enemy) => void;
  performAttack: (attacker: Actor, defender: Actor) => void;
  pruneDead: () => void;
  isOverlayOpen: () => boolean;
  isGameOverScheduled: () => boolean;
  isDescending: () => boolean;
  bossRoomIdx: () => number;
  lastPlayerDir: () => { x: number; y: number } | null;
  spawnBoneWall: (x: number, y: number) => void;
  applyHex: (turns: number) => void;
  tickBoneWalls: (dt: number) => void;
  corpses: Array<{ x: number; y: number; kind: EnemyKind }>;
  isTileLit: (x: number, y: number) => boolean;
  stealPlayerConsumable: () => void;
  applyPlayerTransform: (turns: number) => void;
  playerHasArtifact: () => boolean;
  isSmokyTile?: (x: number, y: number) => boolean;
  // fase 2B
  applyPlayerKnockback: (dx: number, dy: number) => void;
  applyPlayerStun: (turns: number) => void;
  applyPlayerCurseDefense: (amount: number, turns: number) => void;
  applyPlayerStiffness: (turns: number) => void;
  recentDeaths: Array<{ x: number; y: number; kind: EnemyKind }>;
  igniteTile?: (x: number, y: number) => void;
  spawnPhylactery?: (x: number, y: number) => void;
  playerShadowActive?: () => boolean;
}

export class EnemyAI {
  constructor(private scene: Phaser.Scene, private ctx: EnemyAIContext) {}

  tick(dt: number): void {
    const ctx = this.ctx;
    if (ctx.isGameOverScheduled() || ctx.isDescending() || ctx.isOverlayOpen()) return;

    for (const enemy of ctx.enemies) {
      if (enemy.isDead) continue;

      // Passive time-based status updates (every frame)
      if (enemy.tauntedTimer > 0) enemy.tauntedTimer = Math.max(0, enemy.tauntedTimer - dt);
      if (enemy.staggerFor > 0) enemy.staggerFor = Math.max(0, enemy.staggerFor - dt);
      if (enemy.invulnerableFor > 0) enemy.invulnerableFor = Math.max(0, enemy.invulnerableFor - dt);
      if (enemy.recoveryCooldown > 0) {
        enemy.recoveryCooldown = Math.max(0, enemy.recoveryCooldown - dt);
        const go = ctx.enemyGOs.get(enemy);
        if (go) {
          if (enemy.recoveryCooldown > 0) go.setTint(0x888888);
          else go.clearTint();
        }
      }

      if (enemy.eliteModifier === "regenerador" && enemy.stats.hp < enemy.stats.maxHp) {
        enemy.eliteRegenTimer -= dt;
        if (enemy.eliteRegenTimer <= 0) {
          enemy.stats.hp = Math.min(enemy.stats.maxHp, enemy.stats.hp + 1);
          enemy.eliteRegenTimer = ELITE_REGEN_INTERVAL_S;
        }
      }

      enemy.cooldown -= dt;
      if (enemy.cooldown > 0) continue;

      enemy.cooldown = this.enemyCooldown(enemy);

      // Recovery: skip action while still recovering from last attack
      if (enemy.recoveryCooldown > 0) continue;

      // Stun: skip this turn
      if (enemy.stunTurns > 0) { enemy.stunTurns--; continue; }
      if (enemy.staggerFor > 0) continue;

      if (enemy.regenPerTurn > 0 && enemy.stats.hp < enemy.stats.maxHp) {
        enemy.stats.hp = Math.min(enemy.stats.maxHp, enemy.stats.hp + enemy.regenPerTurn);
      }

      if (enemy.poisonTurns > 0) {
        enemy.stats.hp -= enemy.poisonDmg;
        enemy.poisonTurns--;
        ctx.log.push(`Veneno causa ${enemy.poisonDmg} dano a ${enemy.label}.`, "combat");
        if (enemy.isDead) {
          ctx.log.push(`${enemy.label} morreu pelo veneno.`, "good");
          ctx.killEnemy(enemy);
          continue;
        }
      }

      if (enemy.kind === "lich") {
        if (enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          teleportLich(enemy, ctx);
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x9c64f0, 20, 600);
          ctx.log.push("O Lich entra em fúria!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp < enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          teleportLich(enemy, ctx);
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x9c64f0, 30, 800);
          ctx.log.push("O Lich invoca poder supremo!", "death");
        }
      }
      if (enemy.kind === "dragon") {
        if (enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * DRAGON_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = DRAGON_PHASE2_INVULN_S;
          enemy.specialCooldown = 0;
          repositionDragonAway(enemy, ctx);
          resolveDragonArenaWaves(enemy, ctx);
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xff6600, 25, 700);
          ctx.log.push("O Dragão alça voo e incendeia a arena!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * DRAGON_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xff2200, 35, 900);
          ctx.log.push("O Dragão entra em modo de destruição total!", "death");
        }
      }
      if (enemy.kind === "goblin_king") {
        if (enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x88ff44, 18, 500);
          ctx.log.push("O Rei Goblin fica furioso!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp < enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x44ff00, 25, 700);
          ctx.log.push("O Rei Goblin entra em frenesi total!", "death");
        }
      }
      if (enemy.kind === "orc_king") {
        if (enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xff8800, 20, 600);
          ctx.log.push("O Rei Orc entra em frenesi!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp < enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xff4400, 30, 800);
          ctx.log.push("O Rei Orc chama seu exército!", "death");
        }
      }
      if (enemy.kind === "troll_king") {
        if (enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x44aa44, 18, 500);
          ctx.log.push("O Rei Troll uiva de raiva!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp < enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x226622, 25, 700);
          ctx.log.push("O Rei Troll regenera em velocidade dobrada!", "death");
        }
      }
      if (enemy.kind === "ghost_king") {
        if (enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0;
          enemy.specialCooldown = 0;
          teleportLich(enemy, ctx);
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xaaccff, 20, 600);
          ctx.log.push("O Rei Fantasma materializa e ataca!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x8899ff, 28, 800);
          ctx.log.push("O Rei Fantasma assume forma de banshee!", "death");
        }
      }
      if (enemy.kind === "sun_wukong") {
        if (enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * 0.66) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xffdd00, 22, 600);
          ctx.log.push("Sun Wukong monta em sua nuvem!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * 0.33) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xffaa00, 30, 800);
          ctx.log.push("Sun Wukong usa suas 72 transformações!", "death");
        }
      }
      if (enemy.kind === "jiangshi") {
        if (enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xcc2244, 20, 600);
          ctx.log.push("O Jiangshi salta mais agressivamente!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x880022, 30, 800);
          ctx.log.push("O Jiangshi libera poder sombrio!", "death");
        }
      }
      if (enemy.kind === "kun") {
        if (enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x2299ff, 22, 600);
          ctx.log.push("O Kun enche a arena de ondas!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x0044cc, 32, 900);
          ctx.log.push("O Kun desencadeia o poder abissal!", "death");
        }
      }
      if (enemy.kind === "midgard_serpente") {
        if (enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          enemy.serpentPoisonActive = false;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x44cc44, 20, 600);
          ctx.log.push("A Serpente de Midgard libera veneno pela arena!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x228822, 30, 800);
          ctx.log.push("A Serpente de Midgard desencadeia tempestade de veneno!", "death");
        }
      }
      if (enemy.kind === "thor") {
        if (enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xffee00, 22, 600);
          ctx.log.push("Thor invoca raios encadeados!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          enemy.thorStormActive = false;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xffaa00, 32, 900);
          ctx.log.push("Thor entra na Forma Tempestade!", "death");
        }
      }
      if (enemy.kind === "loki") {
        if (enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE2_HP) {
          enemy.phase = 2;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x9944cc, 20, 600);
          ctx.log.push("Loki controla sua mente!", "death");
        } else if (enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * BOSS_PHASE3_HP) {
          enemy.phase = 3;
          enemy.invulnerableFor = 0.8;
          enemy.specialCooldown = 0;
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0x6600aa, 30, 800);
          ctx.log.push("Loki revela sua verdadeira forma!", "death");
        }
      }
      // Ghost King phase 1: override each tick — ethereal unless actively haunting
      if (enemy.kind === "ghost_king" && enemy.phase === 1) {
        enemy.invulnerableFor = enemy.specialCooldown === 0 ? 1.0 : 0;
      }
      const BOSS_KINDS_COOLDOWN = new Set([
        "lich", "dragon", "necromancer", "goblin_king", "orc_king", "troll_king", "ghost_king",
        "nian", "nine_tail_fox", "jiangshi", "kun", "sun_wukong",
        "goblin", "orc", "troll", "skeleton", "archer", "ghost",
        "viking", "valkyrie", "ice_jotun", "fenrir_wolf",
        "midgard_serpente", "thor", "loki",
      ]);
      if (BOSS_KINDS_COOLDOWN.has(enemy.kind) && enemy.specialCooldown > 0) {
        enemy.specialCooldown--;
      }

      // Bandoleiro shadow mode: enemies can't sense the player
      if (ctx.playerShadowActive?.()) continue;

      const baseCtx = {
        self: enemy.gridPos,
        player: ctx.player.gridPos,
        playerPrev: ctx.player.prevGridPos,
        sightRange: enemy.sightRange,
        isWalkable: (x: number, y: number) => ctx.floor.isWalkable(x, y),
        isBlockedByActor: (x: number, y: number) => ctx.actorAt(x, y) !== null || ctx.propBlocksAt(x, y),
        rangedRange: enemy.rangedRange,
        allyPositions: ctx.enemies.filter(e => !e.isDead && e !== enemy).map(e => e.gridPos),
      };
      const bossCtx = { ...baseCtx, phase: enemy.phase, specialCooldown: enemy.specialCooldown };
      const playerInLight = ctx.isTileLit(ctx.player.gridPos.x, ctx.player.gridPos.y);
      const selfInLight   = ctx.isTileLit(enemy.gridPos.x, enemy.gridPos.y);
      let action = this.decideAction(enemy, baseCtx, bossCtx, playerInLight, selfInLight);

      // Taunt: prevent special abilities, force move/attack toward player
      if (enemy.tauntedTimer > 0 && action.kind !== "move" && action.kind !== "attack" && action.kind !== "wait") {
        const tdx = Math.sign(ctx.player.gridPos.x - enemy.gridPos.x);
        const tdy = Math.sign(ctx.player.gridPos.y - enemy.gridPos.y);
        action = (tdx !== 0 || tdy !== 0) ? { kind: "move", dx: tdx, dy: tdy } : { kind: "wait" };
      }

      if (action.kind === "move") {
        let mdx = action.dx;
        let mdy = action.dy;
        if (
          enemy.kind !== "ghost" &&
          manhattan(enemy.gridPos, ctx.player.gridPos) > AI_NOISE_DIST &&
          Math.random() < AI_NOISE_CHANCE
        ) {
          const DIRS4 = [[1,0],[-1,0],[0,1],[0,-1]] as const;
          const r = DIRS4[Math.floor(Math.random() * 4)]!;
          mdx = r[0]; mdy = r[1];
        }
        const tx = enemy.gridPos.x + mdx;
        const ty = enemy.gridPos.y + mdy;
        const passable = enemy.ignoresWalls
          ? ctx.floor.inBounds(tx, ty)
          : ctx.floor.isWalkable(tx, ty);
        if (passable && !ctx.actorAt(tx, ty)) {
          const prevX = enemy.gridPos.x;
          const prevY = enemy.gridPos.y;
          enemy.commitMove(mdx, mdy);
          if (enemy.kind === "dragon" && enemy.phase >= 2) {
            ctx.igniteTile?.(prevX, prevY);
          }
        }
      } else if (action.kind === "attack") {
        // Smoke: enemies in smoke cloud cannot initiate attacks
        if (ctx.isSmokyTile?.(enemy.gridPos.x, enemy.gridPos.y)) {
          const sdx = Math.sign(ctx.player.gridPos.x - enemy.gridPos.x);
          const sdy = Math.sign(ctx.player.gridPos.y - enemy.gridPos.y);
          const stx = enemy.gridPos.x + sdx;
          const sty = enemy.gridPos.y + sdy;
          const spassable = enemy.ignoresWalls ? ctx.floor.inBounds(stx, sty) : ctx.floor.isWalkable(stx, sty);
          if (spassable && !ctx.actorAt(stx, sty)) enemy.commitMove(sdx, sdy);
        } else {
        const isRanged = (enemy.rangedRange ?? 0) > 0
          && manhattan(enemy.gridPos, action.target) > 1;
        if (isRanged) {
          ctx.launchProjectile(enemy, action.target.x, action.target.y);
          if (enemy.kind === "skeleton_triple") {
            // Fire 2 extra projectiles fanned perpendicularly
            const ddx = action.target.x - enemy.gridPos.x;
            const ddy = action.target.y - enemy.gridPos.y;
            // Perpendicular unit vector: (-sign(ddy), sign(ddx))
            const perpX = -Math.sign(ddy);
            const perpY = Math.sign(ddx);
            ctx.launchProjectile(enemy, action.target.x + perpX, action.target.y + perpY);
            ctx.launchProjectile(enemy, action.target.x - perpX, action.target.y - perpY);
          }
        } else if (ctx.actorAt(action.target.x, action.target.y) !== null || enemy.kind === "troll") {
          ctx.pendingAttacks.push({
            attacker: enemy,
            targetTiles: buildAttackTiles(enemy.kind, enemy.gridPos, action.target, ctx.lastPlayerDir()),
            elapsed: 0,
            duration: ATTACK_TELEGRAPH_S,
            isRanged: false,
          });
        }
        } // end smoke else
      } else if (action.kind === "wait") {
        if (!this.enemyCanSeePlayer(enemy)) this.patrolEnemy(enemy);
      } else if (action.kind === "summon") {
        const summonKind = action.enemyKind;
        resolveSummon(enemy, action.pos.x, action.pos.y, ctx, this.scene, summonKind);
        const second = nearbyFreeForSummon(enemy.gridPos.x, enemy.gridPos.y, ctx);
        if (second) resolveSummon(enemy, second.x, second.y, ctx, this.scene, summonKind);
        if (enemy.kind === "goblin_king") {
          enemy.specialCooldown = Math.max(1, GOBLIN_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
        } else {
          enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
        }
      } else if (action.kind === "aoe") {
        resolveAoe(enemy, action.radius, ctx, this.scene);
        if (enemy.kind === "orc_king") {
          enemy.specialCooldown = Math.max(1, ORC_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
        } else {
          enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
        }
        if (ctx.player.isDead) { ctx.scheduleGameOver(); return; }
      } else if (action.kind === "spread") {
        resolveSpread(enemy, ctx);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "curse") {
        resolveCurse(enemy, action.radius, ctx);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "breath") {
        const pts = buildBreathConeTiles(enemy.gridPos, action.target);
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: pts,
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 1.5,
          isRanged: false,
          kind: "breath",
        });
        enemy.specialCooldown = Math.max(2, DRAGON_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "charge") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildDragonChargeTiles(enemy.gridPos, action.target, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: DRAGON_CHARGE_TELEGRAPH_S,
          isRanged: false,
          kind: "charge",
        });
        if (enemy.kind === "orc_king") {
          enemy.specialCooldown = Math.max(1, ORC_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
        } else {
          enemy.specialCooldown = Math.max(2, DRAGON_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
        }
      } else if (action.kind === "tail_sweep") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildTailSweepTiles(enemy.gridPos, action.target, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: DRAGON_TAIL_TELEGRAPH_S,
          isRanged: false,
          kind: "tail_sweep",
        });
        enemy.specialCooldown = Math.max(2, DRAGON_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "bone_barrier") {
        resolveBoneBarrier(enemy, ctx);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "hex") {
        ctx.applyHex(LICH_HEX_TURNS);
        ctx.log.push("O Lich inverte seus controles!", "death");
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "scythe") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildScytheTiles(enemy.gridPos, action.target, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.9,
          isRanged: false,
          kind: "scythe",
        });
      } else if (action.kind === "rush") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildRushTiles(enemy.gridPos, action.target, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.8,
          isRanged: false,
          kind: "rush",
        });
        enemy.specialCooldown = Math.max(1, GOBLIN_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
      } else if (action.kind === "radial") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildRadialTiles(enemy.gridPos, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "radial",
        });
        enemy.specialCooldown = Math.max(1, TROLL_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
      } else if (action.kind === "haunt") {
        ctx.log.push("O Rei Fantasma se materializa!", "death");
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildHauntTiles(ctx.player.gridPos, action.radius, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "haunt",
        });
        enemy.specialCooldown = Math.max(1, GHOST_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
      } else if (action.kind === "revive") {
        resolveRevive(enemy, action.pos, action.enemyKind, ctx, this.scene);
        enemy.specialCooldown = NECROMANCER_SPECIAL_COOLDOWN;
      } else if (action.kind === "teleport") {
        const pos = action.pos;
        if (ctx.floor.isWalkable(pos.x, pos.y) && !ctx.actorAt(pos.x, pos.y)) {
          enemy.gridPos.x = pos.x;
          enemy.gridPos.y = pos.y;
          enemy.renderPos.x = pos.x;
          enemy.renderPos.y = pos.y;
          enemy.specialCooldown = enemy.kind === "sun_wukong" ? SUN_WUKONG_SPECIAL_COOLDOWN : LICH_SPECIAL_COOLDOWN;
          const label = enemy.label;
          ctx.log.push(`${label} se teleporta!`, "death");
          ctx.spawnParticles(
            pos.x * TILE_SIZE + TILE_SIZE / 2, pos.y * TILE_SIZE + TILE_SIZE / 2,
            0x9c64f0, 12, 400,
          );
        }
      } else if (action.kind === "shadow_teleport") {
        // Lich Shadow: instant blink adjacent to player, no telegraph
        teleportLich(enemy, ctx);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
        ctx.log.push("A Sombra pisca instantaneamente!", "death");
        ctx.spawnParticles(
          enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
          0x6600cc, 16, 350,
        );
      } else if (action.kind === "double_breath") {
        // Dragon Shadow: two breath attacks in sequence (second fires 0.35s after first)
        const pts = buildBreathConeTiles(enemy.gridPos, action.target);
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: pts,
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "breath",
        });
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: pts,
          elapsed: -0.35,
          startDelay: 0.35,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "breath",
        });
        enemy.specialCooldown = Math.max(2, DRAGON_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
        ctx.log.push("A Sombra do Dragão solta dois jatos de fogo!", "death");
      } else if (action.kind === "eight_dir") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildRadialTiles(enemy.gridPos, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "eight_dir",
        });
      } else if (action.kind === "spawn_clones") {
        resolveSpawnClones(enemy, ctx, this.scene);
        enemy.cloneSpawned = true;
        enemy.specialCooldown = NINE_TAIL_FOX_SPECIAL_COOLDOWN;
      } else if (action.kind === "charge_dark") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildNianChargeTiles(enemy.gridPos, action.target, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.7,
          isRanged: false,
          kind: "charge",
        });
        enemy.specialCooldown = NIAN_SPECIAL_COOLDOWN;
      } else if (action.kind === "jump_attack") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildJiangshiJumpTiles(enemy.gridPos, action.target, (x, y) => ctx.floor.inBounds(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.8,
          isRanged: false,
          kind: "rush",
        });
        enemy.specialCooldown = JIANGSHI_SPECIAL_COOLDOWN;
      } else if (action.kind === "wave") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildWaveTiles(enemy.gridPos, action.dir, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 1.2,
          isRanged: false,
          kind: "wave",
        });
        enemy.specialCooldown = enemy.phase >= 2
          ? Math.max(1, KUN_SPECIAL_COOLDOWN - 2)
          : KUN_SPECIAL_COOLDOWN;
      } else if (action.kind === "transform") {
        ctx.applyPlayerTransform(3);
        ctx.log.push("Sun Wukong copia seus atributos!", "death");
        enemy.specialCooldown = SUN_WUKONG_SPECIAL_COOLDOWN;
      } else if (action.kind === "dash_attack") {
        const dx = Math.sign(action.target.x - enemy.gridPos.x);
        const dy = Math.sign(action.target.y - enemy.gridPos.y);
        for (let step = 0; step < 2; step++) {
          const nx = enemy.gridPos.x + dx;
          const ny = enemy.gridPos.y + dy;
          if (!ctx.floor.isWalkable(nx, ny) || ctx.actorAt(nx, ny)) break;
          enemy.gridPos.x = nx;
          enemy.gridPos.y = ny;
        }
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildDashAttackTiles(enemy.gridPos, action.target, 2, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.7,
          isRanged: false,
          kind: "dash_attack",
        });
        enemy.specialCooldown = GOBLIN_DASH_COOLDOWN;
      } else if (action.kind === "knockback_slam") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildKnockbackSlamTiles(action.target),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "knockback_slam",
        });
        enemy.specialCooldown = ORC_SLAM_COOLDOWN;
      } else if (action.kind === "ground_stomp") {
        ctx.log.push("O Troll esmaga o chao!", "death");
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildGroundStompTiles(enemy.gridPos, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 1.2,
          isRanged: false,
          kind: "ground_stomp",
        });
        enemy.specialCooldown = TROLL_STOMP_COOLDOWN;
      } else if (action.kind === "bone_spear") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildBoneSpearTiles(enemy.gridPos, action.dir, 3, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.8,
          isRanged: false,
          kind: "bone_spear",
        });
        enemy.specialCooldown = SKELETON_SPEAR_COOLDOWN;
      } else if (action.kind === "wail") {
        ctx.log.push("O Fantasma uiva horrivelmente!", "death");
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildWailTiles(enemy.gridPos, action.radius, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "wail",
        });
        enemy.specialCooldown = GHOST_WAIL_COOLDOWN;
      } else if (action.kind === "suppression") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: buildSuppressionTiles(enemy.gridPos, action.target, (x, y) => ctx.floor.isWalkable(x, y)),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.9,
          isRanged: false,
          kind: "suppression",
        });
        enemy.specialCooldown = ARCHER_SUPPRESSION_COOLDOWN;
      } else if (action.kind === "curse_hex") {
        ctx.applyHex(3);
        ctx.log.push("O Necromante inverte seus controles!", "death");
        enemy.specialCooldown = 7;
      }
      // ── fase 2B: new action resolvers ─────────────────────────────────────
      else if (action.kind === "rock_throw") {
        resolveRockThrow(enemy, action.target, ctx);
      } else if (action.kind === "war_cry") {
        resolveWarCry(enemy, ctx);
      } else if (action.kind === "double_strike") {
        resolveDoubleStrike(enemy, action.target, ctx);
      } else if (action.kind === "mine_field") {
        resolveMineField(enemy, ctx);
      } else if (action.kind === "frenzy") {
        enemy.frenzyTurns = 4;
        enemy.specialCooldown = GK_FRENZY_CD;
        ctx.log.push("O Rei Goblin entra em frenesi! Velocidade máxima!", "death");
      } else if (action.kind === "sacrifice") {
        resolveSacrifice(enemy, ctx);
      } else if (action.kind === "soul_drain") {
        resolveSoulDrain(enemy, action.target, ctx);
      } else if (action.kind === "wail_aoe") {
        resolveWailAoe(enemy, action.radius, ctx);
      } else if (action.kind === "banshee_shriek") {
        resolveBansheeScream(enemy, action.radius, ctx);
      } else if (action.kind === "spirit_split") {
        resolveSpawnClones(enemy, ctx, this.scene);
        enemy.specialCooldown = 5;
      } else if (action.kind === "possession") {
        const corpse = nearbyCorpse(enemy.gridPos.x, enemy.gridPos.y, 8, ctx);
        if (corpse) { resolveRevive(enemy, corpse, corpse.kind, ctx, this.scene); }
        enemy.specialCooldown = 5;
      } else if (action.kind === "wraithform") {
        resolveWraithform(enemy, ctx);
      } else if (action.kind === "staff_spin") {
        resolveStaffSpin(enemy, ctx);
      } else if (action.kind === "cloud_step") {
        const pos = lichTeleportTarget(ctx);
        if (pos) {
          ctx.spawnParticles(enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2, enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2, 0xffcc00, 10, 400);
          enemy.gridPos.x = pos.x; enemy.gridPos.y = pos.y;
          enemy.renderPos.x = pos.x; enemy.renderPos.y = pos.y;
        }
        enemy.specialCooldown = SW_CLOUD_STEP_CD;
      } else if (action.kind === "staff_extend") {
        resolveStaffExtend(enemy, action.dir, ctx);
      } else if (action.kind === "clone_72") {
        resolveClone72(enemy, ctx, this.scene);
      } else if (action.kind === "havoc") {
        resolveHavoc(enemy, ctx);
      } else if (action.kind === "golden_staff_slam") {
        resolveGoldenStaffSlam(enemy, action.radius, ctx);
      } else if (action.kind === "hurl_boulder") {
        resolveHurlBoulder(enemy, action.target, ctx);
      } else if (action.kind === "battle_cry") {
        resolveBattleCry(enemy, ctx);
        enemy.specialCooldown = OK_BATTLE_CRY_CD;
      } else if (action.kind === "summon_orcs") {
        resolveSummonOrcs(enemy, ctx, this.scene);
        enemy.specialCooldown = OK_SUMMON_ORCS_CD;
      } else if (action.kind === "cleave_arc") {
        resolveCleaveArc(enemy, action.dir, ctx);
      } else if (action.kind === "ground_shatter") {
        resolveGroundShatter(enemy, ctx);
      } else if (action.kind === "adrenaline_rush") {
        enemy.stats.hp = Math.min(enemy.stats.maxHp, enemy.stats.hp + 25);
        enemy.adrenRushUsed = true;
        enemy.specialCooldown = 1;
        ctx.log.push("Adrenalina! O Rei Orc cura 25 HP!", "death");
      } else if (action.kind === "rampage") {
        resolveRampage(enemy, ctx);
        if (enemy.rampageTurns > 0) {
          enemy.rampageTurns = 0;
          enemy.specialCooldown = OK_RAMPAGE_CD;
        } else {
          enemy.rampageTurns = 1;
          enemy.specialCooldown = 0;
        }
      } else if (action.kind === "call_to_arms") {
        resolveCallToArms(enemy, ctx, this.scene);
      } else if (action.kind === "frost_nova") {
        resolveFrostNova(enemy, action.radius, ctx);
      } else if (action.kind === "soul_rip") {
        resolveSoulRip(enemy, action.target, ctx);
      } else if (action.kind === "necro_surge") {
        resolveNecroSurge(enemy, ctx, this.scene, ctx.recentDeaths);
      } else if (action.kind === "death_coil") {
        resolveDeathCoil(enemy, action.t1, action.t2, ctx);
      } else if (action.kind === "triple_cast") {
        resolveTripleCast(enemy, ctx);
      } else if (action.kind === "bone_prison") {
        resolveBonePrison(enemy, ctx);
      } else if (action.kind === "phylactery_spawn") {
        resolvePhylacterySpawn(enemy, ctx);
      } else if (action.kind === "qi_drain") {
        resolveQiDrain(enemy, ctx);
      } else if (action.kind === "hop_combo") {
        resolveHopCombo(enemy, action.target, ctx);
      } else if (action.kind === "blood_missile") {
        resolveBloodMissile(enemy, action.target, ctx);
      } else if (action.kind === "summon_jiangshi_action") {
        const pos = nearbyFreeForSummon(enemy.gridPos.x, enemy.gridPos.y, ctx);
        if (pos) resolveSummon(enemy, pos.x, pos.y, ctx, this.scene, "jiangshi");
        enemy.specialCooldown = JI_SUMMON_CD;
      } else if (action.kind === "curse_defense") {
        ctx.applyPlayerCurseDefense(2, 3);
        enemy.specialCooldown = JI_CURSE_DEF_CD;
        ctx.log.push("Maldição! DEF -2 por 3 turnos!", "death");
      } else if (action.kind === "blood_nova") {
        resolveBloodNova(enemy, action.radius, ctx);
      } else if (action.kind === "stiffness_field") {
        ctx.applyPlayerStiffness(4);
        enemy.specialCooldown = 5;
      } else if (action.kind === "tree_smash") {
        resolveTreeSmash(enemy, action.dir, ctx);
      } else if (action.kind === "earthquake") {
        resolveEarthquake(enemy, ctx);
      } else if (action.kind === "boulder_roll") {
        resolveBoulderRoll(enemy, action.dir, ctx);
      } else if (action.kind === "war_cry_troll") {
        resolveTrollWarCry(enemy, ctx);
      } else if (action.kind === "earth_spike_floor") {
        resolveEarthSpikeFloor(enemy, ctx);
      } else if (action.kind === "giant_stomp") {
        resolveGiantStomp(enemy, ctx);
      } else if (action.kind === "wing_gust") {
        resolveWingGust(enemy, ctx);
      } else if (action.kind === "claw_rake") {
        resolveClawRake(enemy, action.dir, ctx);
      } else if (action.kind === "inferno") {
        resolveInferno(enemy, action.radius, ctx);
      } else if (action.kind === "dragon_roar") {
        resolveDragonRoar(enemy, ctx);
      } else if (action.kind === "multi_breath") {
        resolveMultiBreath(enemy, ctx);
      } else if (action.kind === "meteor_rain") {
        resolveMeteorRain(enemy, ctx);
      } else if (action.kind === "tidal_pressure") {
        resolveTidalPressure(enemy, action.radius, ctx);
      } else if (action.kind === "whirlpool") {
        // Simplified: 3-tile pull telegraphed as pending attacks
        const dirs4 = [[1,0],[-1,0],[0,1],[0,-1]] as const;
        for (const [dx, dy] of dirs4.slice(0, 3)) {
          const t = { x: enemy.gridPos.x + dx * 3, y: enemy.gridPos.y + dy * 3 };
          if (ctx.floor.isWalkable(t.x, t.y)) {
            ctx.pendingAttacks.push({ attacker: enemy, targetTiles: [t], elapsed: -0.5, duration: ATTACK_TELEGRAPH_S * 1.5, isRanged: false, kind: "tidal_pressure" });
          }
        }
        enemy.specialCooldown = 4;
        ctx.log.push("Redemoinho!", "death");
      } else if (action.kind === "deep_current") {
        resolveDeepCurrent(enemy, action.dir, ctx);
      } else if (action.kind === "sea_surge") {
        resolveSeaSurge(enemy, ctx);
      } else if (action.kind === "summon_sea") {
        const kinds = ["long", "fenghuang"] as const;
        for (const k of kinds) {
          const pos = nearbyFreeForSummon(enemy.gridPos.x, enemy.gridPos.y, ctx);
          if (pos) resolveSummon(enemy, pos.x, pos.y, ctx, this.scene, k);
        }
        enemy.specialCooldown = 5;
      } else if (action.kind === "crushing_depth") {
        ctx.applyPlayerCurseDefense(2, 4);
        enemy.specialCooldown = 5;
        ctx.log.push("Profundeza Esmagante! DEF -2 por 4 turnos!", "death");
      } else if (action.kind === "tsunami") {
        resolveTsunami(enemy, action.dir, ctx);
      } else if (action.kind === "void_wave") {
        resolveVoidWave(enemy, action.dir, ctx);
      } else if (action.kind === "abyssal_pull") {
        resolveAbyssalPull(enemy, ctx);
      } else if (action.kind === "tidal_apocalypse") {
        resolveTidalApocalypse(enemy, ctx);
      // ── nordic enemies ────────────────────────────────────────────
      } else if (action.kind === "shield_bash") {
        resolveShieldBash(enemy, action.target, ctx);
      } else if (action.kind === "frenzy_strike") {
        resolveFrenzyStrike(enemy, action.target, ctx);
      } else if (action.kind === "spear_throw") {
        resolveSpearThrow(enemy, action.target, ctx);
      } else if (action.kind === "ice_slam") {
        resolveIceSlam(enemy, action.radius, ctx);
      } else if (action.kind === "pack_howl") {
        resolvePackHowl(enemy, ctx);
      // ── midgard serpente ──────────────────────────────────────────
      } else if (action.kind === "serpent_wave") {
        resolveSerpentWave(enemy, action.dir, ctx);
      } else if (action.kind === "poison_border") {
        resolvePoisonBorder(enemy, ctx);
      } else if (action.kind === "serpent_tail") {
        resolveSerpentTail(enemy, action.target, ctx);
      } else if (action.kind === "serpent_coil") {
        resolveSerpentCoil(enemy, ctx);
      } else if (action.kind === "venom_storm") {
        resolveVenomStorm(enemy, action.radius, ctx);
      // ── thor ──────────────────────────────────────────────────────
      } else if (action.kind === "hammer_throw") {
        resolveHammerThrow(enemy, action.target, ctx);
      } else if (action.kind === "lightning_strike") {
        resolveLightningStrike(enemy, action.target, ctx);
      } else if (action.kind === "chain_lightning") {
        resolveChainLightning(enemy, action.target, ctx);
      } else if (action.kind === "summon_valkyries") {
        resolveSummonValkyries(enemy, ctx, this.scene);
      } else if (action.kind === "storm_form") {
        resolveStormForm(enemy, ctx);
      } else if (action.kind === "mjolnir_spin") {
        resolveMjolnirSpin(enemy, action.radius, ctx);
      // ── loki ──────────────────────────────────────────────────────
      } else if (action.kind === "spawn_loki_clones") {
        resolveSpawnLokiClones(enemy, ctx, this.scene);
      } else if (action.kind === "loki_swap") {
        resolveLokiSwap(enemy, ctx);
      } else if (action.kind === "control_hex") {
        resolveControlHex(enemy, ctx);
      } else if (action.kind === "illusion_attack") {
        resolveIllusionAttack(enemy, action.target, ctx);
      } else if (action.kind === "chaos_field") {
        resolveChaosField(enemy, action.radius, ctx, this.scene);
      } else if (action.kind === "true_form") {
        resolveTrueForm(enemy, ctx);
      }
    }

    ctx.pruneDead();
    ctx.tickBoneWalls(dt);
  }

  private decideAction(
    enemy: Enemy,
    baseCtx: Parameters<typeof decideGoblin>[0],
    bossCtx: Parameters<typeof decideGoblin>[0] & { phase: number; specialCooldown: number },
    playerInLight: boolean,
    selfInLight: boolean,
  ): ReturnType<typeof decideGoblin> {
    switch (enemy.kind) {
      case "lich":
        return decideLich({
          ...baseCtx,
          hp: enemy.stats.hp,
          maxHp: enemy.stats.maxHp,
          phase: enemy.phase,
          specialCooldown: enemy.specialCooldown,
          phylacterySpawned: enemy.phylacterySpawned,
          nearbyFree: (x, y) => nearbyFreeForSummon(x, y, this.ctx),
          teleportTarget: () => lichTeleportTarget(this.ctx),
          isShadow: enemy.isShadow,
        });
      case "goblin":
        return decideGoblinBehavior({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "orc":
        return decideOrc({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "troll":
        return decideTroll({ ...baseCtx, specialCooldown: enemy.specialCooldown, hp: enemy.stats.hp, maxHp: enemy.stats.maxHp });
      case "skeleton":
        return decideSkeleton({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "archer":
        return decideArcher({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "dragon":        return decideDragon({ ...bossCtx, isShadow: enemy.isShadow });
      case "ghost_king":
        return decideGhostKing({
          ...bossCtx,
          wraithCharged: enemy.wraithCharged,
        });
      case "ghost":
        return decideGhostBehavior({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "skeleton_reaper": return decideReaper(baseCtx);
      case "necromancer":
        return decideNecromancer({
          ...baseCtx,
          specialCooldown: enemy.specialCooldown,
          nearbyCorpse: (x, y, range) => nearbyCorpse(x, y, range, this.ctx),
        });
      case "goblin_king":
        return decideGoblinKing({
          ...baseCtx,
          phase: enemy.phase,
          specialCooldown: enemy.specialCooldown,
          frenzyTurns: enemy.frenzyTurns,
          nearbyFree: (x, y) => nearbyFreeForSummon(x, y, this.ctx),
        });
      case "orc_king":
        return decideOrcKing({
          ...bossCtx,
          hp: enemy.stats.hp,
          maxHp: enemy.stats.maxHp,
          adrenRushUsed: enemy.adrenRushUsed,
          callToArmsUsed: enemy.callToArmsUsed,
        });
      case "troll_king": return decideTrollKing(bossCtx);
      // China enemies
      case "long":          return decideLong(baseCtx);
      case "fenghuang":     return decideFenghuang(baseCtx);
      case "qilin":
        return decideQilin({
          ...baseCtx,
          playerHasArtifact: this.ctx.playerHasArtifact(),
        });
      case "pixiu":
        return decidePixiu({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "nine_tail_fox":
        return decideNineTailFox({
          ...baseCtx,
          specialCooldown: enemy.specialCooldown,
          cloneSpawned: enemy.cloneSpawned,
          nearbyFree: (x, y) => nearbyFreeForSummon(x, y, this.ctx),
        });
      case "nian":
        return decideNian({
          ...baseCtx,
          specialCooldown: enemy.specialCooldown,
          playerInLight,
          selfInLight,
        });
      case "nine_head_bird": return decideNineHeadBird(baseCtx);
      // China bosses
      case "jiangshi":
        return decideJiangshi({
          ...baseCtx,
          specialCooldown: enemy.specialCooldown,
          phase: enemy.phase,
          playerInLight,
          selfInLight,
        });
      case "kun":
        return decideKun({ ...baseCtx, specialCooldown: enemy.specialCooldown, phase: enemy.phase });
      case "sun_wukong":
        return decideSunWukong({
          ...baseCtx,
          specialCooldown: enemy.specialCooldown,
          phase: enemy.phase,
          hp: enemy.stats.hp,
          maxHp: enemy.stats.maxHp,
          nearbyFree: (x, y) => nearbyFreeForSummon(x, y, this.ctx),
          teleportTarget: () => lichTeleportTarget(this.ctx),
        });
      // nordic enemies
      case "viking":
        return decideViking({
          ...baseCtx,
          specialCooldown: enemy.specialCooldown,
          hp: enemy.stats.hp,
          maxHp: enemy.stats.maxHp,
        });
      case "valkyrie":
        return decideValkyrie({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "ice_jotun":
        return decideIceJotun({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "fenrir_wolf": {
        const nearbyWolves = this.ctx.enemies.filter(
          e => !e.isDead && e.kind === "fenrir_wolf" && e !== enemy &&
          manhattan(e.gridPos, enemy.gridPos) <= 3,
        ).length;
        return decideFenrirWolf({ ...baseCtx, specialCooldown: enemy.specialCooldown, nearbyWolves });
      }
      case "undead_berserker":
        return decideGoblin(baseCtx);
      // nordic bosses
      case "midgard_serpente":
        return decideMidgardSerpente({
          ...bossCtx,
          serpentPoisonActive: enemy.serpentPoisonActive,
        });
      case "thor":
        return decideThor({ ...bossCtx, thorStormActive: enemy.thorStormActive });
      case "loki":
        return decideLoki({
          ...bossCtx,
          lokiClonesSpawned: enemy.lokiClonesSpawned,
          lokiSwapsUsed: enemy.lokiSwapsUsed,
        });
      default: return decideGoblin(baseCtx);
    }
  }

  private enemyCooldown(enemy: Enemy): number {
    let cd: number;
    if (enemy.kind === "lich") {
      if (enemy.phase === 3) cd = LICH_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = LICH_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "dragon") {
      if (enemy.phase === 3) cd = DRAGON_PHASE3_COOLDOWN_S;
      else cd = DRAGON_AGGRO_COOLDOWN_S;
    } else if (enemy.kind === "goblin_king") {
      if (enemy.phase === 3) cd = GOBLIN_KING_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = GOBLIN_KING_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "orc_king") {
      if (enemy.phase === 3) cd = ORC_KING_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = ORC_KING_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "troll_king") {
      if (enemy.phase === 3) cd = TROLL_KING_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = TROLL_KING_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "ghost_king") {
      if (enemy.phase === 3) cd = GHOST_KING_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = GHOST_KING_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "sun_wukong") {
      if (enemy.phase === 3) cd = SUN_WUKONG_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = SUN_WUKONG_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "jiangshi") {
      if (enemy.phase === 3) cd = JIANGSHI_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = JIANGSHI_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "kun") {
      if (enemy.phase === 3) cd = KUN_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = KUN_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "midgard_serpente") {
      if (enemy.phase === 3) cd = MIDGARD_SERPENTE_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = MIDGARD_SERPENTE_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "thor") {
      if (enemy.phase === 3) cd = THOR_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = THOR_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else if (enemy.kind === "loki") {
      if (enemy.phase === 3) cd = LOKI_PHASE3_COOLDOWN_S;
      else if (enemy.phase === 2) cd = LOKI_PHASE2_COOLDOWN_S;
      else cd = enemy.cooldownSec;
    } else {
      cd = enemy.cooldownSec;
    }
    const mult = enemy.isShadow ? 0.8 : (enemy.eliteModifier === "veloz" ? 0.7 : 1.0);
    return cd * mult;
  }

  private enemyCanSeePlayer(enemy: Enemy): boolean {
    const ctx = this.ctx;
    return manhattan(enemy.gridPos, ctx.player.gridPos) <= enemy.sightRange
      && hasLineOfSight(
        enemy.gridPos.x, enemy.gridPos.y,
        ctx.player.gridPos.x, ctx.player.gridPos.y,
        (x, y) => ctx.floor.isWalkable(x, y),
      );
  }

  private patrolEnemy(enemy: Enemy): void {
    const ctx = this.ctx;
    if (BOSS_CYCLE_KINDS.has(enemy.kind) || enemy.isShadow) return;
    const room = ctx.floor.rooms.find(r => roomContains(r, enemy.gridPos.x, enemy.gridPos.y));
    if (!room) return;
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]] as const;
    const start = ctx.lootRng.int(0, dirs.length);
    for (let i = 0; i < dirs.length; i++) {
      const [dx, dy] = dirs[(start + i) % dirs.length]!;
      const tx = enemy.gridPos.x + dx;
      const ty = enemy.gridPos.y + dy;
      if (!roomContains(room, tx, ty)) continue;
      if (!ctx.floor.isWalkable(tx, ty) || ctx.actorAt(tx, ty) || ctx.propBlocksAt(tx, ty)) continue;
      enemy.commitMove(dx, dy);
      return;
    }
  }
}
