import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import {
  AI_NOISE_CHANCE, AI_NOISE_DIST, ATTACK_TELEGRAPH_S,
  DRAGON_AGGRO_COOLDOWN_S, DRAGON_ARENA_WAVE_GAP_S, DRAGON_ARENA_WAVE_TELEGRAPH_S,
  DRAGON_CHARGE_TELEGRAPH_S, DRAGON_PHASE2_INVULN_S, DRAGON_TAIL_TELEGRAPH_S,
  ENEMY_COOLDOWN_S, ENEMY_LABEL,
  LICH_HEX_TURNS, LICH_SPREAD_RANGE, LICH_SPREAD_TELEGRAPH_S,
} from "../config/gameConstants";
import type { Actor } from "../entities/Actor";
import { Enemy, ENEMY_CONFIGS, type EnemyKind } from "../entities/Enemy";
import type { Player } from "../entities/Player";
import type { Floor } from "../world/Floor";
import { roomContains } from "../world/Room";
import {
  decideGoblin, decideLich, decideDragon, decideGhost, decideReaper, decideNecromancer,
  decideGoblinKing, decideOrcKing, decideTrollKing, decideGhostKing,
  decideLong, decideFenghuang, decideQilin, decidePixiu, decideNineTailFox, decideNian,
  decideNineHeadBird, decideJiangshi, decideKun, decideSunWukong,
  hasLineOfSight,
  LICH_SPECIAL_COOLDOWN, DRAGON_SPECIAL_COOLDOWN, NECROMANCER_SPECIAL_COOLDOWN,
  GOBLIN_KING_SPECIAL_COOLDOWN, ORC_KING_SPECIAL_COOLDOWN,
  TROLL_KING_SPECIAL_COOLDOWN, GHOST_KING_SPECIAL_COOLDOWN,
  NIAN_SPECIAL_COOLDOWN, NINE_TAIL_FOX_SPECIAL_COOLDOWN,
  JIANGSHI_SPECIAL_COOLDOWN, KUN_SPECIAL_COOLDOWN, SUN_WUKONG_SPECIAL_COOLDOWN,
} from "../systems/AISystem";
import { buildAttackTiles } from "../systems/AttackPatterns";
import { ENEMY_TEX_MAP } from "./texMaps";
import { manhattan } from "../utils/math";
import { bresenhamLine } from "../utils/grid";
import type { Rng } from "../utils/rng";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { PendingAttack } from "./GameTypes";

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
}

export class EnemyAI {
  constructor(private scene: Phaser.Scene, private ctx: EnemyAIContext) {}

  tick(dt: number): void {
    const ctx = this.ctx;
    if (ctx.isGameOverScheduled() || ctx.isDescending() || ctx.isOverlayOpen()) return;

    for (const enemy of ctx.enemies) {
      if (enemy.isDead) continue;

      enemy.cooldown -= dt;
      if (enemy.cooldown > 0) continue;

      enemy.cooldown = this.enemyCooldown(enemy);

      if (enemy.regenPerTurn > 0 && enemy.stats.hp < enemy.stats.maxHp) {
        enemy.stats.hp = Math.min(enemy.stats.maxHp, enemy.stats.hp + enemy.regenPerTurn);
      }

      if (enemy.poisonTurns > 0) {
        enemy.stats.hp -= enemy.poisonDmg;
        enemy.poisonTurns--;
        ctx.log.push(`Veneno causa ${enemy.poisonDmg} dano a ${ENEMY_LABEL[enemy.kind]}.`, "combat");
        if (enemy.isDead) {
          ctx.log.push(`${ENEMY_LABEL[enemy.kind]} morreu pelo veneno.`, "good");
          ctx.killEnemy(enemy);
          continue;
        }
      }

      if (enemy.kind === "lich") {
        if (enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp / 2) {
          enemy.phase = 2;
          this.teleportLich(enemy);
          ctx.log.push("O Lich entra em fúria!", "death");
        }
      }
      if (enemy.kind === "dragon" && enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * 0.66) {
        enemy.phase = 2;
        enemy.invulnerableFor = DRAGON_PHASE2_INVULN_S;
        this.repositionDragonAway(enemy);
        this.resolveDragonArenaWaves(enemy);
        enemy.specialCooldown = DRAGON_SPECIAL_COOLDOWN;
        ctx.log.push("O Dragao alca voo e incendeia a arena!", "death");
      }
      if (enemy.kind === "goblin_king" && enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp / 2) {
        enemy.phase = 2;
        ctx.log.push("O Rei Goblin fica furioso!", "death");
      }
      if (enemy.kind === "orc_king" && enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp / 2) {
        enemy.phase = 2;
        ctx.log.push("O Rei Orc entra em frenesi!", "death");
      }
      if (enemy.kind === "troll_king" && enemy.phase === 1 && enemy.stats.hp < enemy.stats.maxHp / 2) {
        enemy.phase = 2;
        ctx.log.push("O Rei Troll uiva de raiva!", "death");
      }
      if (enemy.kind === "ghost_king" && enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * 0.6) {
        enemy.phase = 2;
        enemy.invulnerableFor = 0;
        this.teleportLich(enemy);
        ctx.log.push("O Rei Fantasma materializa e ataca!", "death");
      }
      if (enemy.kind === "sun_wukong" && enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * 0.66) {
        enemy.phase = 2;
        ctx.log.push("Sun Wukong monta em sua nuvem!", "death");
      }
      if (enemy.kind === "sun_wukong" && enemy.phase === 2 && enemy.stats.hp <= enemy.stats.maxHp * 0.33) {
        enemy.phase = 3;
        ctx.log.push("Sun Wukong usa suas 72 transformações!", "death");
      }
      if (enemy.kind === "jiangshi" && enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * 0.5) {
        enemy.phase = 2;
        ctx.log.push("O Jiangshi salta mais agressivamente!", "death");
      }
      if (enemy.kind === "kun" && enemy.phase === 1 && enemy.stats.hp <= enemy.stats.maxHp * 0.5) {
        enemy.phase = 2;
        ctx.log.push("O Kun enche a arena de ondas!", "death");
      }
      // Ghost King phase 1: keep invulnerableFor alive each tick (ethereal form)
      if (enemy.kind === "ghost_king" && enemy.phase === 1) {
        enemy.invulnerableFor = 1.0;
      } else if (enemy.invulnerableFor > 0) {
        enemy.invulnerableFor = Math.max(0, enemy.invulnerableFor - dt);
      }
      const BOSS_KINDS_COOLDOWN = new Set([
        "lich", "dragon", "necromancer", "goblin_king", "orc_king", "troll_king", "ghost_king",
        "nian", "nine_tail_fox", "jiangshi", "kun", "sun_wukong",
      ]);
      if (BOSS_KINDS_COOLDOWN.has(enemy.kind) && enemy.specialCooldown > 0) {
        enemy.specialCooldown--;
      }

      const baseCtx = {
        self: enemy.gridPos,
        player: ctx.player.gridPos,
        playerPrev: ctx.player.prevGridPos,
        sightRange: enemy.sightRange,
        isWalkable: (x: number, y: number) => ctx.floor.isWalkable(x, y),
        isBlockedByActor: (x: number, y: number) => ctx.actorAt(x, y) !== null || ctx.propBlocksAt(x, y),
        rangedRange: enemy.rangedRange,
      };
      const bossCtx = { ...baseCtx, phase: enemy.phase, specialCooldown: enemy.specialCooldown };
      const playerInLight = ctx.isTileLit(ctx.player.gridPos.x, ctx.player.gridPos.y);
      const selfInLight   = ctx.isTileLit(enemy.gridPos.x, enemy.gridPos.y);
      const action = this.decideAction(enemy, baseCtx, bossCtx, playerInLight, selfInLight);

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
          enemy.commitMove(mdx, mdy);
        }
      } else if (action.kind === "attack") {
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
      } else if (action.kind === "wait") {
        if (!this.enemyCanSeePlayer(enemy)) this.patrolEnemy(enemy);
      } else if (action.kind === "summon") {
        const summonKind = action.enemyKind;
        this.resolveSummon(enemy, action.pos.x, action.pos.y, summonKind);
        const second = this.nearbyFreeForSummon(enemy.gridPos.x, enemy.gridPos.y);
        if (second) this.resolveSummon(enemy, second.x, second.y, summonKind);
        if (enemy.kind === "goblin_king") {
          enemy.specialCooldown = Math.max(1, GOBLIN_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
        } else {
          enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
        }
      } else if (action.kind === "aoe") {
        this.resolveAoe(enemy, action.radius);
        if (enemy.kind === "orc_king") {
          enemy.specialCooldown = Math.max(1, ORC_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
        } else {
          enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
        }
        if (ctx.player.isDead) { ctx.scheduleGameOver(); return; }
      } else if (action.kind === "spread") {
        this.resolveSpread(enemy);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "curse") {
        this.resolveCurse(enemy, action.radius);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "breath") {
        const pts = this.buildBreathConeTiles(enemy.gridPos, action.target);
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
          targetTiles: this.buildDragonChargeTiles(enemy, action.target),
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
          targetTiles: this.buildTailSweepTiles(enemy, action.target),
          elapsed: 0,
          duration: DRAGON_TAIL_TELEGRAPH_S,
          isRanged: false,
          kind: "tail_sweep",
        });
        enemy.specialCooldown = Math.max(2, DRAGON_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "bone_barrier") {
        this.resolveBoneBarrier(enemy);
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "hex") {
        ctx.applyHex(LICH_HEX_TURNS);
        ctx.log.push("O Lich inverte seus controles!", "death");
        enemy.specialCooldown = Math.max(1, LICH_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 10));
      } else if (action.kind === "scythe") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: this.buildScytheTiles(enemy, action.target),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.9,
          isRanged: false,
          kind: "scythe",
        });
      } else if (action.kind === "rush") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: this.buildRushTiles(enemy, action.target),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.8,
          isRanged: false,
          kind: "rush",
        });
        enemy.specialCooldown = Math.max(1, GOBLIN_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
      } else if (action.kind === "radial") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: this.buildRadialTiles(enemy),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "radial",
        });
        enemy.specialCooldown = Math.max(1, TROLL_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
      } else if (action.kind === "haunt") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: this.buildHauntTiles(action.radius),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "haunt",
        });
        enemy.specialCooldown = Math.max(1, GHOST_KING_SPECIAL_COOLDOWN - Math.floor(ctx.depth / 15));
      } else if (action.kind === "revive") {
        this.resolveRevive(enemy, action.pos, action.enemyKind);
        enemy.specialCooldown = NECROMANCER_SPECIAL_COOLDOWN;
      } else if (action.kind === "teleport") {
        const pos = action.pos;
        if (ctx.floor.isWalkable(pos.x, pos.y) && !ctx.actorAt(pos.x, pos.y)) {
          enemy.gridPos.x = pos.x;
          enemy.gridPos.y = pos.y;
          enemy.renderPos.x = pos.x;
          enemy.renderPos.y = pos.y;
          enemy.specialCooldown = enemy.kind === "sun_wukong" ? SUN_WUKONG_SPECIAL_COOLDOWN : LICH_SPECIAL_COOLDOWN;
          const label = ENEMY_LABEL[enemy.kind] ?? enemy.kind;
          ctx.log.push(`${label} se teleporta!`, "death");
          ctx.spawnParticles(
            pos.x * TILE_SIZE + TILE_SIZE / 2, pos.y * TILE_SIZE + TILE_SIZE / 2,
            0x9c64f0, 12, 400,
          );
        }
      } else if (action.kind === "eight_dir") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: this.buildRadialTiles(enemy),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S,
          isRanged: false,
          kind: "eight_dir",
        });
      } else if (action.kind === "spawn_clones") {
        this.resolveSpawnClones(enemy);
        enemy.cloneSpawned = true;
        enemy.specialCooldown = NINE_TAIL_FOX_SPECIAL_COOLDOWN;
      } else if (action.kind === "charge_dark") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: this.buildNianChargeTiles(enemy, action.target),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.7,
          isRanged: false,
          kind: "charge",
        });
        enemy.specialCooldown = NIAN_SPECIAL_COOLDOWN;
      } else if (action.kind === "jump_attack") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: this.buildJiangshiJumpTiles(enemy, action.target),
          elapsed: 0,
          duration: ATTACK_TELEGRAPH_S * 0.8,
          isRanged: false,
          kind: "rush",
        });
        enemy.specialCooldown = JIANGSHI_SPECIAL_COOLDOWN;
      } else if (action.kind === "wave") {
        ctx.pendingAttacks.push({
          attacker: enemy,
          targetTiles: this.buildWaveTiles(enemy, action.dir),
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
          nearbyFree: (x, y) => this.nearbyFreeForSummon(x, y),
          teleportTarget: () => this.lichTeleportTarget(),
        });
      case "dragon":        return decideDragon(bossCtx);
      case "ghost_king":    return decideGhostKing(bossCtx);
      case "ghost":         return decideGhost(baseCtx);
      case "skeleton_reaper": return decideReaper(baseCtx);
      case "necromancer":
        return decideNecromancer({
          ...baseCtx,
          specialCooldown: enemy.specialCooldown,
          nearbyCorpse: (x, y, range) => this.nearbyCorpse(x, y, range),
        });
      case "goblin_king":
        return decideGoblinKing({
          ...baseCtx,
          phase: enemy.phase,
          specialCooldown: enemy.specialCooldown,
          nearbyFree: (x, y) => this.nearbyFreeForSummon(x, y),
        });
      case "orc_king":   return decideOrcKing(bossCtx);
      case "troll_king": return decideTrollKing(bossCtx);
      // China enemies
      case "long":          return decideLong(baseCtx);
      case "fenghuang":     return decideFenghuang(baseCtx);
      case "qilin":
        return decideQilin({
          ...baseCtx,
          playerHasArtifact: this.ctx.player.progress.artifacts.length > 0,
        });
      case "pixiu":
        return decidePixiu({ ...baseCtx, specialCooldown: enemy.specialCooldown });
      case "nine_tail_fox":
        return decideNineTailFox({
          ...baseCtx,
          specialCooldown: enemy.specialCooldown,
          cloneSpawned: enemy.cloneSpawned,
          nearbyFree: (x, y) => this.nearbyFreeForSummon(x, y),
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
          nearbyFree: (x, y) => this.nearbyFreeForSummon(x, y),
          teleportTarget: () => this.lichTeleportTarget(),
        });
      default: return decideGoblin(baseCtx);
    }
  }

  buildNianChargeTiles(enemy: Enemy, target: { x: number; y: number }): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    const dx = Math.sign(target.x - enemy.gridPos.x);
    const dy = Math.sign(target.y - enemy.gridPos.y);
    if (dx === 0 && dy === 0) return [];
    const tiles: Array<{ x: number; y: number }> = [];
    for (let step = 1; step <= 3; step++) {
      const x = enemy.gridPos.x + dx * step;
      const y = enemy.gridPos.y + dy * step;
      if (!ctx.floor.isWalkable(x, y)) break;
      tiles.push({ x, y });
      if (x === target.x && y === target.y) break;
    }
    return tiles;
  }

  buildJiangshiJumpTiles(enemy: Enemy, target: { x: number; y: number }): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    const dx = Math.sign(target.x - enemy.gridPos.x);
    const dy = Math.sign(target.y - enemy.gridPos.y);
    if (dx === 0 && dy === 0) return [];
    const tiles: Array<{ x: number; y: number }> = [];
    // 3-tile leap
    for (let step = 1; step <= 3; step++) {
      const x = enemy.gridPos.x + dx * step;
      const y = enemy.gridPos.y + dy * step;
      tiles.push({ x, y });
      if (x === target.x && y === target.y) break;
    }
    return tiles.filter(t => ctx.floor.inBounds(t.x, t.y));
  }

  buildWaveTiles(enemy: Enemy, dir: { x: number; y: number }): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    const tiles: Array<{ x: number; y: number }> = [];
    for (let step = 1; step <= 8; step++) {
      const x = enemy.gridPos.x + dir.x * step;
      const y = enemy.gridPos.y + dir.y * step;
      if (!ctx.floor.isWalkable(x, y)) break;
      tiles.push({ x, y });
    }
    return tiles;
  }

  private resolveSpawnClones(source: Enemy): void {
    const ctx = this.ctx;
    let spawned = 0;
    const DIRS8: Array<[number, number]> = [
      [2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,2],[2,-2],[-2,-2],
    ];
    for (const [dx, dy] of DIRS8) {
      if (spawned >= 2) break;
      const x = source.gridPos.x + dx;
      const y = source.gridPos.y + dy;
      if (!ctx.floor.isWalkable(x, y) || ctx.actorAt(x, y)) continue;
      const clone = new Enemy(x, y, {
        kind: "nine_tail_fox",
        stats: { hp: 1, maxHp: 1, attack: source.stats.attack, defense: 0 },
        sightRange: 0,
        xpValue: 0,
        moveSpeed: 12,
      });
      clone.isClone = true;
      ctx.enemies.push(clone);
      const texKey = ENEMY_TEX_MAP[source.kind];
      const go = this.scene.add.image(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, texKey)
        .setOrigin(0.5).setAlpha(0.6);
      ctx.entityLayer.add(go);
      ctx.enemyGOs.set(clone, go);
      spawned++;
    }
    if (spawned > 0) ctx.log.push("A Raposa invoca clones falsos!", "death");
  }

  buildBreathConeTiles(
    from: { x: number; y: number },
    to: { x: number; y: number },
  ): Array<{ x: number; y: number }> {
    const mainLine = bresenhamLine(from.x, from.y, to.x, to.y);
    const range = Math.max(mainLine.length, 1);
    const dx = Math.sign(to.x - from.x);
    const dy = Math.sign(to.y - from.y);
    // rotate octile direction 45° CW and CCW
    const rotate45CW  = (x: number, y: number): [number, number] => [x + y, y - x] as [number, number];
    const rotate45CCW = (x: number, y: number): [number, number] => [x - y, y + x] as [number, number];
    const norm = ([rx, ry]: [number, number]): [number, number] => [Math.sign(rx), Math.sign(ry)];
    const [ldx, ldy] = norm(rotate45CCW(dx, dy));
    const [rdx, rdy] = norm(rotate45CW(dx, dy));
    const leftLine  = bresenhamLine(from.x, from.y, from.x + ldx * range, from.y + ldy * range);
    const rightLine = bresenhamLine(from.x, from.y, from.x + rdx * range, from.y + rdy * range);
    const seen = new Set(mainLine.map(p => `${p.x},${p.y}`));
    const result: Array<{ x: number; y: number }> = [...mainLine];
    for (const p of [...leftLine, ...rightLine]) {
      const k = `${p.x},${p.y}`;
      if (!seen.has(k)) { seen.add(k); result.push(p); }
    }
    return result;
  }

  buildDragonChargeTiles(enemy: Enemy, target: { x: number; y: number }): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    const dx = Math.sign(target.x - enemy.gridPos.x);
    const dy = Math.sign(target.y - enemy.gridPos.y);
    if (dx === 0 && dy === 0) return [];
    const tiles: Array<{ x: number; y: number }> = [];
    for (let step = 1; step <= 8; step++) {
      const x = enemy.gridPos.x + dx * step;
      const y = enemy.gridPos.y + dy * step;
      if (!ctx.floor.isWalkable(x, y)) break;
      tiles.push({ x, y });
      if (x === target.x && y === target.y) break;
    }
    return tiles;
  }

  buildTailSweepTiles(
    enemy: Enemy,
    playerPos: { x: number; y: number },
  ): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    // Perpendicular direction to player-dragon axis
    const pdx = Math.sign(playerPos.x - enemy.gridPos.x);
    const pdy = Math.sign(playerPos.y - enemy.gridPos.y);
    // Perp = rotate 90°: (pdx, pdy) → (-pdy, pdx)
    const tx = -pdy;
    const ty = pdx;
    const tiles: Array<{ x: number; y: number }> = [];
    for (const sign of [-1, 1]) {
      for (let step = 1; step <= 3; step++) {
        const x = enemy.gridPos.x + tx * sign * step;
        const y = enemy.gridPos.y + ty * sign * step;
        if (!ctx.floor.isWalkable(x, y)) break;
        tiles.push({ x, y });
      }
    }
    return tiles;
  }

  buildScytheTiles(
    enemy: Enemy,
    target: { x: number; y: number },
  ): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    const ex = enemy.gridPos.x;
    const ey = enemy.gridPos.y;
    const dx = Math.sign(target.x - ex);
    const dy = Math.sign(target.y - ey);
    const tiles: Array<{ x: number; y: number }> = [];
    // Diagonal sweep up to 3 tiles
    for (let step = 1; step <= 3; step++) {
      const tx = ex + dx * step;
      const ty = ey + dy * step;
      if (!ctx.floor.isWalkable(tx, ty)) break;
      tiles.push({ x: tx, y: ty });
    }
    // Hook: the two orthogonal tiles adjacent to enemy in the attack direction
    const hook1 = { x: ex + dx, y: ey };
    const hook2 = { x: ex, y: ey + dy };
    if (ctx.floor.isWalkable(hook1.x, hook1.y)) tiles.push(hook1);
    if (ctx.floor.isWalkable(hook2.x, hook2.y)) tiles.push(hook2);
    return tiles;
  }

  buildRushTiles(enemy: Enemy, target: { x: number; y: number }): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    const dx = Math.sign(target.x - enemy.gridPos.x);
    const dy = Math.sign(target.y - enemy.gridPos.y);
    if (dx === 0 && dy === 0) return [];
    const tiles: Array<{ x: number; y: number }> = [];
    for (let step = 1; step <= 4; step++) {
      const x = enemy.gridPos.x + dx * step;
      const y = enemy.gridPos.y + dy * step;
      if (!ctx.floor.isWalkable(x, y)) break;
      tiles.push({ x, y });
      if (x === target.x && y === target.y) break;
    }
    return tiles;
  }

  buildRadialTiles(enemy: Enemy): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    const tiles: Array<{ x: number; y: number }> = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const x = enemy.gridPos.x + dx;
        const y = enemy.gridPos.y + dy;
        if (ctx.floor.isWalkable(x, y)) tiles.push({ x, y });
      }
    }
    return tiles;
  }

  buildHauntTiles(radius: number): Array<{ x: number; y: number }> {
    const ctx = this.ctx;
    const px = ctx.player.gridPos.x;
    const py = ctx.player.gridPos.y;
    const tiles: Array<{ x: number; y: number }> = [];
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > radius) continue;
        const x = px + dx;
        const y = py + dy;
        if (ctx.floor.isWalkable(x, y)) tiles.push({ x, y });
      }
    }
    return tiles;
  }

  nearbyCorpse(
    x: number,
    y: number,
    range: number,
  ): { x: number; y: number; kind: EnemyKind } | null {
    const ctx = this.ctx;
    let best: { x: number; y: number; kind: EnemyKind; dist: number } | null = null;
    for (const corpse of ctx.corpses) {
      const d = Math.abs(corpse.x - x) + Math.abs(corpse.y - y);
      if (d > range) continue;
      if (!ctx.floor.isWalkable(corpse.x, corpse.y)) continue;
      if (ctx.actorAt(corpse.x, corpse.y)) continue;
      if (!best || d < best.dist) best = { ...corpse, dist: d };
    }
    return best ? { x: best.x, y: best.y, kind: best.kind } : null;
  }

  private resolveRevive(
    caster: Enemy,
    pos: { x: number; y: number },
    enemyKind: EnemyKind,
  ): void {
    const ctx = this.ctx;
    if (!ctx.floor.isWalkable(pos.x, pos.y) || ctx.actorAt(pos.x, pos.y)) return;
    // Remove from corpse list
    const idx = ctx.corpses.findIndex(c => c.x === pos.x && c.y === pos.y);
    if (idx >= 0) ctx.corpses.splice(idx, 1);

    const config = ENEMY_CONFIGS[enemyKind];
    const revived = new Enemy(pos.x, pos.y, config);
    revived.cooldown = ENEMY_COOLDOWN_S[enemyKind];
    ctx.enemies.push(revived);
    const texKey = ENEMY_TEX_MAP[enemyKind];
    const go = this.scene.add.image(
      pos.x * TILE_SIZE + TILE_SIZE / 2,
      pos.y * TILE_SIZE + TILE_SIZE / 2,
      texKey,
    ).setOrigin(0.5).setAlpha(0);
    ctx.entityLayer.add(go);
    ctx.enemyGOs.set(revived, go);
    this.scene.tweens.add({ targets: go, alpha: 1, duration: 400 });
    ctx.log.push(`${ENEMY_LABEL[caster.kind]} revive um ${ENEMY_LABEL[enemyKind]}!`, "death");
    ctx.spawnParticles(
      pos.x * TILE_SIZE + TILE_SIZE / 2,
      pos.y * TILE_SIZE + TILE_SIZE / 2,
      0xcc44ee, 10, 400,
    );
  }

  private enemyCooldown(enemy: Enemy): number {
    if (enemy.kind === "lich" && enemy.phase >= 2) return 0.55;
    if (enemy.kind === "dragon") return DRAGON_AGGRO_COOLDOWN_S;
    if (enemy.kind === "goblin_king" && enemy.phase >= 2) return 0.40;
    if (enemy.kind === "troll_king" && enemy.phase >= 2) return 0.70;
    if (enemy.kind === "ghost_king" && enemy.phase >= 2) return 0.45;
    if (enemy.kind === "sun_wukong" && enemy.phase === 2) return 0.40;
    if (enemy.kind === "sun_wukong" && enemy.phase === 3) return 0.35;
    if (enemy.kind === "jiangshi" && enemy.phase >= 2) return 0.40;
    if (enemy.kind === "kun" && enemy.phase >= 2) return 0.65;
    return ENEMY_COOLDOWN_S[enemy.kind];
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
    const BOSS_KINDS = new Set([
      "lich", "dragon", "necromancer", "goblin_king", "orc_king", "troll_king", "ghost_king",
      "sun_wukong", "jiangshi", "kun",
    ]);
    if (BOSS_KINDS.has(enemy.kind)) return;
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

  private repositionDragonAway(enemy: Enemy): void {
    const ctx = this.ctx;
    const room = ctx.bossRoomIdx() >= 0 ? ctx.floor.rooms[ctx.bossRoomIdx()] : undefined;
    if (!room) return;
    let best: { x: number; y: number; dist: number } | null = null;
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) {
        if (!ctx.floor.isWalkable(x, y)) continue;
        if (ctx.actorAt(x, y) && (enemy.gridPos.x !== x || enemy.gridPos.y !== y)) continue;
        const dist = manhattan({ x, y }, ctx.player.gridPos);
        if (best === null || dist > best.dist) best = { x, y, dist };
      }
    }
    if (!best) return;
    enemy.gridPos.x = best.x;
    enemy.gridPos.y = best.y;
    enemy.renderPos.x = best.x;
    enemy.renderPos.y = best.y;
    ctx.spawnParticles(best.x * TILE_SIZE + TILE_SIZE / 2, best.y * TILE_SIZE + TILE_SIZE / 2, COLOR.DRAGON_BREATH, 18, 500);
  }

  private resolveDragonArenaWaves(enemy: Enemy): void {
    const ctx = this.ctx;
    const room = ctx.bossRoomIdx() >= 0 ? ctx.floor.rooms[ctx.bossRoomIdx()] : undefined;
    if (!room) return;
    const patterns: Array<(x: number, y: number) => boolean> = [
      (x) => (x - room.x) % 2 === 0,
      (_x, y) => (y - room.y) % 2 === 0,
      (x, y) => ((x - room.x) + (y - room.y)) % 2 === 0,
    ];
    for (let i = 0; i < patterns.length; i++) {
      const targetTiles: Array<{ x: number; y: number }> = [];
      const accepts = patterns[i]!;
      for (let y = room.y; y < room.y + room.h; y++) {
        for (let x = room.x; x < room.x + room.w; x++) {
          if (!ctx.floor.isWalkable(x, y) || !accepts(x, y)) continue;
          targetTiles.push({ x, y });
        }
      }
      ctx.pendingAttacks.push({
        attacker: enemy,
        targetTiles,
        elapsed: -i * DRAGON_ARENA_WAVE_GAP_S,
        duration: DRAGON_ARENA_WAVE_TELEGRAPH_S,
        isRanged: false,
        kind: "dragon_fire",
      });
    }
  }

  lichTeleportTarget(): { x: number; y: number } | null {
    const ctx = this.ctx;
    if (ctx.bossRoomIdx() < 0) return null;
    const room = ctx.floor.rooms[ctx.bossRoomIdx()]!;
    for (let a = 0; a < 20; a++) {
      const x = room.x + ctx.lootRng.int(0, room.w);
      const y = room.y + ctx.lootRng.int(0, room.h);
      if (ctx.floor.isWalkable(x, y) && !ctx.actorAt(x, y)) return { x, y };
    }
    return null;
  }

  private teleportLich(enemy: Enemy): void {
    const ctx = this.ctx;
    const pos = this.lichTeleportTarget();
    if (!pos) return;
    enemy.gridPos.x = pos.x;
    enemy.gridPos.y = pos.y;
    enemy.renderPos.x = pos.x;
    enemy.renderPos.y = pos.y;
    enemy.specialCooldown = Math.min(enemy.specialCooldown, 1);
    ctx.log.push("O Lich se teleporta!", "death");
    ctx.spawnParticles(
      pos.x * TILE_SIZE + TILE_SIZE / 2,
      pos.y * TILE_SIZE + TILE_SIZE / 2,
      0x9c64f0, 12, 400,
    );
  }

  nearbyFreeForSummon(x: number, y: number): { x: number; y: number } | null {
    const ctx = this.ctx;
    const DIRS8: Array<[number, number]> = [
      [1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],
    ];
    for (const [dx, dy] of DIRS8) {
      const nx = x + dx, ny = y + dy;
      if (ctx.floor.isWalkable(nx, ny) && !ctx.actorAt(nx, ny)) return { x: nx, y: ny };
    }
    return null;
  }

  private resolveSummon(summoner: Enemy, px: number, py: number, kind: EnemyKind = "skeleton"): void {
    const ctx = this.ctx;
    const actives = ctx.enemies.filter(e => e.kind === kind && !e.isDead).length;
    if (actives >= 10) return;
    const config = ENEMY_CONFIGS[kind];
    const minion = new Enemy(px, py, config);
    minion.cooldown = ENEMY_COOLDOWN_S[kind];
    ctx.enemies.push(minion);
    const texKey = ENEMY_TEX_MAP[kind];
    const go = this.scene.add.image(px * TILE_SIZE + TILE_SIZE / 2, py * TILE_SIZE + TILE_SIZE / 2, texKey)
      .setOrigin(0.5)
      .setAlpha(0);
    ctx.entityLayer.add(go);
    ctx.enemyGOs.set(minion, go);
    this.scene.tweens.add({ targets: go, alpha: 1, duration: 300 });
    const summonerLabel = ENEMY_LABEL[summoner.kind] ?? summoner.kind;
    const minionLabel = ENEMY_LABEL[kind] ?? kind;
    ctx.log.push(`${summonerLabel} invoca ${minionLabel}!`, "death");
    ctx.sounds.playSummon();
  }

  private resolveBoneBarrier(caster: Enemy): void {
    const ctx = this.ctx;
    const DIRS4 = [[1,0],[-1,0],[0,1],[0,-1]] as const;
    let spawned = 0;
    for (const [dx, dy] of DIRS4) {
      const x = ctx.player.gridPos.x + dx;
      const y = ctx.player.gridPos.y + dy;
      if (!ctx.floor.isWalkable(x, y) || ctx.actorAt(x, y) || ctx.propBlocksAt(x, y)) continue;
      ctx.spawnBoneWall(x, y);
      spawned++;
      if (spawned >= 3) break;
    }
    if (spawned > 0) ctx.log.push("O Lich ergue uma barreira de ossos!", "death");
    void caster;
  }

  private resolveSpread(caster: Enemy): void {
    const ctx = this.ctx;
    const targetTiles: Array<{ x: number; y: number }> = [];
    const dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
    for (const [dx, dy] of dirs) {
      for (let step = 1; step <= LICH_SPREAD_RANGE; step++) {
        const x = caster.gridPos.x + dx * step;
        const y = caster.gridPos.y + dy * step;
        if (!ctx.floor.isWalkable(x, y)) break;
        targetTiles.push({ x, y });
      }
    }
    if (targetTiles.length === 0) return;
    ctx.pendingAttacks.push({
      attacker: caster,
      targetTiles,
      elapsed: 0,
      duration: LICH_SPREAD_TELEGRAPH_S,
      isRanged: true,
      kind: "spread",
    });
  }

  private resolveCurse(caster: Enemy, radius: number): void {
    const ctx = this.ctx;
    const targetTiles: Array<{ x: number; y: number }> = [];
    const cx = caster.gridPos.x;
    const cy = caster.gridPos.y;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > radius) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!ctx.floor.isWalkable(x, y)) continue;
        targetTiles.push({ x, y });
      }
    }
    if (targetTiles.length === 0) return;
    ctx.pendingAttacks.push({
      attacker: caster,
      targetTiles,
      elapsed: 0,
      duration: ATTACK_TELEGRAPH_S * 1.5,
      isRanged: false,
      kind: "curse",
    });
  }

  private resolveAoe(caster: Enemy, radius: number): void {
    const ctx = this.ctx;
    if (caster.kind === "orc_king") {
      ctx.log.push("O Rei Orc golpeia o chão com força!", "death");
    } else {
      ctx.log.push("O Lich lança um pulso de gelo!", "death");
    }
    ctx.sounds.playIcePulse();
    const cx = caster.gridPos.x;
    const cy = caster.gridPos.y;
    const g = this.scene.add.graphics().setDepth(20);
    g.fillStyle(COLOR.LICH_PULSE, 0.35);
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (Math.abs(dx) + Math.abs(dy) <= radius) {
          g.fillRect((cx + dx) * TILE_SIZE, (cy + dy) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
    }
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 500, onComplete: () => g.destroy() });
    if (manhattan(ctx.player.gridPos, { x: cx, y: cy }) <= radius) {
      ctx.performAttack(caster, ctx.player);
    }
  }
}
