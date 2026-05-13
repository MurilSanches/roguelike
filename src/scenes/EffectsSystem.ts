import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import {
  DRAGON_FIRE_DAMAGE, DRAGON_FIRE_SECONDS, DRAGON_FIRE_TICK_S,
  LICH_CURSE_SLOW_TURNS,
  PROJ_MIN_S, PROJ_SIZE_PX, PROJ_SPEED_TILES,
} from "../config/gameConstants";
import type { Actor } from "../entities/Actor";
import type { Enemy } from "../entities/Enemy";
import type { Player } from "../entities/Player";
import type { Floor } from "../world/Floor";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import { VIS, type VisibilityMap } from "../world/Visibility";
import type { PendingAttack, Projectile, BurningTile } from "./GameTypes";
import { TEX } from "../config/texKeys";

export interface EffectsSystemContext {
  floor: Floor;
  player: Player;
  visibility: VisibilityMap;
  log: MessageLog;
  sounds: SoundSystem;
  actorAt: (x: number, y: number) => Actor | null;
  performAttack: (attacker: Actor, defender: Actor) => void;
  scheduleGameOver: () => void;
  killEnemy: (e: Enemy) => void;
  pruneDead: () => void;
  absorbPlayerTempHp: (dmg: number) => number;
  applyPlayerCurse: (minTurns: number) => void;
  applyPlayerKnockback: (dx: number, dy: number) => void;
  isGameOverScheduled: () => boolean;
  isDescending: () => boolean;
  isOverlayOpen: () => boolean;
  onPlayerDamaged?: () => void;
  extraFireDamage?: () => number;
}

export class EffectsSystem {
  private readonly scene: Phaser.Scene;
  private readonly ctx: EffectsSystemContext;
  private telegraphGfx: Phaser.GameObjects.Graphics;

  readonly pendingAttacks: PendingAttack[] = [];
  readonly projectiles: Projectile[] = [];
  readonly burningTiles: BurningTile[] = [];

  constructor(
    scene: Phaser.Scene,
    telegraphGfx: Phaser.GameObjects.Graphics,
    ctx: EffectsSystemContext,
  ) {
    this.scene = scene;
    this.telegraphGfx = telegraphGfx;
    this.ctx = ctx;
  }

  reset(): void {
    for (const p of this.projectiles) p.go.destroy();
    for (const b of this.burningTiles) b.go.destroy();
    this.pendingAttacks.length = 0;
    this.projectiles.length = 0;
    this.burningTiles.length = 0;
  }

  tick(dt: number): void {
    if (this.ctx.isGameOverScheduled() || this.ctx.isDescending() || this.ctx.isOverlayOpen()) {
      this.telegraphGfx?.clear();
      return;
    }
    this.tickPendingAttacks(dt);
    this.tickProjectiles(dt);
    this.tickBurningTiles(dt);
  }

  spawnParticles(wx: number, wy: number, color: number, count = 12, lifespan = 400): void {
    const em = this.scene.add.particles(wx, wy, TEX.PARTICLE, {
      speed: { min: 40, max: 130 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.9, end: 0 },
      tint: color,
      lifespan,
      frequency: -1,
    });
    em.setDepth(25);
    em.explode(count);
    this.scene.time.delayedCall(lifespan + 100, () => em.destroy());
  }

  spawnDamageNumber(wx: number, wy: number, damage: number, isCrit: boolean): void {
    const fontSize = Math.min(42, Math.round(14 + damage * 0.3));
    const color = isCrit ? "#ffdd00" : "#ffffff";
    const text = this.scene.add.text(wx, wy, `${damage}`, {
      fontSize: `${fontSize}px`,
      fontFamily: "monospace",
      fontStyle: isCrit ? "bold" : "normal",
      color,
      stroke: "#000000",
      strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(30).setScrollFactor(1);
    this.scene.tweens.add({
      targets: text,
      y: wy - 28,
      alpha: 0,
      duration: 700,
      ease: "Cubic.easeOut",
      onComplete: () => text.destroy(),
    });
  }

  spawnMeleeSlash(x: number, y: number): void {
    const g = this.scene.add.graphics().setDepth(22);
    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;
    g.fillStyle(0xffffff, 0.16);
    g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    g.lineStyle(4, 0xffffff, 0.95);
    g.beginPath();
    g.moveTo(px + 6, py + TILE_SIZE - 6);
    g.lineTo(px + TILE_SIZE - 6, py + 6);
    g.strokePath();
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 160, onComplete: () => g.destroy() });
  }

  launchProjectile(attacker: Enemy, tx: number, ty: number): void {
    const sx = attacker.gridPos.x * TILE_SIZE + TILE_SIZE / 2;
    const sy = attacker.gridPos.y * TILE_SIZE + TILE_SIZE / 2;
    const ex = tx * TILE_SIZE + TILE_SIZE / 2;
    const ey = ty * TILE_SIZE + TILE_SIZE / 2;
    const distTiles = Math.hypot(ex - sx, ey - sy) / TILE_SIZE;
    const duration = Math.max(PROJ_MIN_S, distTiles / PROJ_SPEED_TILES);
    const color = attacker.kind === "lich" ? 0xcc44ff : 0xffdd44;
    const go = this.scene.add.rectangle(sx, sy, PROJ_SIZE_PX, PROJ_SIZE_PX, color).setDepth(20);
    this.projectiles.push({
      attacker, targetTile: { x: tx, y: ty },
      startX: sx, startY: sy, endX: ex, endY: ey,
      elapsed: 0, duration, go,
    });
  }

  spawnProjectile(fx: number, fy: number, tx: number, ty: number): void {
    const sx = fx * TILE_SIZE + TILE_SIZE / 2;
    const sy = fy * TILE_SIZE + TILE_SIZE / 2;
    const ex = tx * TILE_SIZE + TILE_SIZE / 2;
    const ey = ty * TILE_SIZE + TILE_SIZE / 2;
    const dot = this.scene.add.rectangle(sx, sy, 5, 5, 0xd0d0d0).setDepth(20);
    this.scene.tweens.add({
      targets: dot, x: ex, y: ey, duration: 150, ease: "Linear",
      onComplete: () => dot.destroy(),
    });
  }

  igniteTile(x: number, y: number): void {
    if (!this.ctx.floor.isWalkable(x, y)) return;
    const existing = this.burningTiles.find(t => t.x === x && t.y === y);
    if (existing) {
      existing.remaining = DRAGON_FIRE_SECONDS;
      existing.tick = DRAGON_FIRE_TICK_S;
      return;
    }
    const go = this.scene.add
      .rectangle(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE, COLOR.DRAGON_BREATH, 0.28)
      .setOrigin(0)
      .setDepth(9);
    this.burningTiles.push({ x, y, remaining: DRAGON_FIRE_SECONDS, tick: DRAGON_FIRE_TICK_S, go });
  }

  private tickPendingAttacks(dt: number): void {
    let i = 0;
    while (i < this.pendingAttacks.length) {
      const pa = this.pendingAttacks[i]!;
      pa.elapsed += dt;
      if (pa.elapsed < 0) { i++; continue; }

      if (pa.elapsed >= pa.duration) {
        if (!pa.attacker.isDead) {
          pa.attacker.recoveryCooldown = pa.attacker.recoverySec;
          if (pa.kind === "breath") {
            this.ctx.log.push("O Dragão solta fogo!", "death");
            this.ctx.sounds.playBreath();
            const g = this.scene.add.graphics().setDepth(20);
            g.fillStyle(COLOR.DRAGON_BREATH, 0.55);
            for (const tile of pa.targetTiles) {
              g.fillRect(tile.x * TILE_SIZE, tile.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
              this.igniteTile(tile.x, tile.y);
            }
            this.scene.tweens.add({ targets: g, alpha: 0, duration: 600, onComplete: () => g.destroy() });
          } else if (pa.kind === "dragon_fire") {
            this.ctx.log.push("Chamas varrem a arena!", "death");
            this.ctx.sounds.playBreath();
            for (const tile of pa.targetTiles) this.igniteTile(tile.x, tile.y);
          } else if (pa.kind === "charge") {
            this.resolveDragonCharge(pa);
            this.pendingAttacks.splice(i, 1);
            continue;
          } else if (pa.kind === "curse") {
            this.ctx.log.push("O Lich lanca uma maldicao!", "death");
            this.ctx.sounds.playIcePulse();
            if (pa.targetTiles.some(t => t.x === this.ctx.player.gridPos.x && t.y === this.ctx.player.gridPos.y)) {
              this.ctx.applyPlayerCurse(LICH_CURSE_SLOW_TURNS);
              this.ctx.log.push(`Voce fica lento por ${LICH_CURSE_SLOW_TURNS} turnos.`, "bad");
            }
          } else if (pa.kind === "spread") {
            this.ctx.log.push("O Lich dispara nas diagonais!", "death");
          } else if (pa.kind === "radial") {
            this.ctx.log.push("O Rei Troll golpeia em todas as direções!", "death");
          } else if (pa.kind === "haunt") {
            this.ctx.log.push("O Rei Fantasma assombra a área!", "death");
          } else if (pa.kind === "rush") {
            this.resolveRush(pa);
            this.pendingAttacks.splice(i, 1);
            continue;
          } else if (pa.kind === "dash_attack") {
            this.resolveDashAttack(pa);
            this.pendingAttacks.splice(i, 1);
            continue;
          } else if (pa.kind === "knockback_slam") {
            this.resolveKnockbackSlam(pa);
            this.pendingAttacks.splice(i, 1);
            continue;
          } else if (pa.kind === "suppression") {
            this.resolveSuppressionAttack(pa);
            this.pendingAttacks.splice(i, 1);
            continue;
          } else if (pa.kind === "wail") {
            if (pa.targetTiles.some(t => t.x === this.ctx.player.gridPos.x && t.y === this.ctx.player.gridPos.y)) {
              this.ctx.applyPlayerCurse(2);
              this.ctx.log.push("O uivo te deixa mais lento!", "bad");
            }
            this.pendingAttacks.splice(i, 1);
            continue;
          } else if (pa.kind === "bone_spear") {
            this.ctx.log.push("Lança de osso!", "death");
          } else if (pa.kind === "ground_stomp") {
            this.ctx.log.push("O Troll esmaga o chao!", "death");
          }
          for (const tile of pa.targetTiles) {
            const target = this.ctx.actorAt(tile.x, tile.y);
            if (target && target !== pa.attacker) {
              if (pa.isRanged) {
                this.spawnProjectile(pa.attacker.gridPos.x, pa.attacker.gridPos.y, tile.x, tile.y);
              }
              this.ctx.performAttack(pa.attacker, target);
              if (this.ctx.player.isDead) this.ctx.scheduleGameOver();
            }
          }
          // wraithCharged haunt: second hit on player
          if (pa.kind === "haunt" && (pa.attacker as Enemy).wraithCharged) {
            const player = this.ctx.player;
            if (pa.targetTiles.some(t => t.x === player.gridPos.x && t.y === player.gridPos.y)) {
              (pa.attacker as Enemy).wraithCharged = false;
              this.ctx.performAttack(pa.attacker, player);
              this.ctx.log.push("Haunt Carregado! Dano duplo!", "death");
              if (player.isDead) this.ctx.scheduleGameOver();
            }
          }
          // soul drain / soul rip: heal attacker if player was hit
          if (pa.healAttackerFlat && !pa.attacker.isDead) {
            const player = this.ctx.player;
            if (pa.targetTiles.some(t => t.x === player.gridPos.x && t.y === player.gridPos.y)) {
              pa.attacker.stats.hp = Math.min(pa.attacker.stats.maxHp, pa.attacker.stats.hp + pa.healAttackerFlat);
            }
          }
        }
        this.pendingAttacks.splice(i, 1);
      } else {
        i++;
      }
    }
    this.drawTelegraphs();
    this.ctx.pruneDead();
  }

  private resolveDragonCharge(pa: PendingAttack): void {
    const dragon = pa.attacker;
    this.ctx.log.push("O Dragao avanca em voo rasante!", "death");
    this.ctx.sounds.playBreath();
    const playerHit = pa.targetTiles.some(
      tile => tile.x === this.ctx.player.gridPos.x && tile.y === this.ctx.player.gridPos.y,
    );
    let landing: { x: number; y: number } | null = null;
    for (const tile of pa.targetTiles) {
      const occupant = this.ctx.actorAt(tile.x, tile.y);
      if (occupant === null || occupant === dragon) landing = tile;
    }
    if (playerHit) {
      this.ctx.performAttack(dragon, this.ctx.player);
      if (this.ctx.player.isDead) this.ctx.scheduleGameOver();
    }
    if (landing) {
      dragon.gridPos.x = landing.x;
      dragon.gridPos.y = landing.y;
      dragon.renderPos.x = landing.x;
      dragon.renderPos.y = landing.y;
      this.spawnParticles(
        landing.x * TILE_SIZE + TILE_SIZE / 2,
        landing.y * TILE_SIZE + TILE_SIZE / 2,
        COLOR.DRAGON_BREATH, 16, 450,
      );
    }
  }

  private resolveRush(pa: PendingAttack): void {
    const boss = pa.attacker;
    this.ctx.log.push("O Rei Goblin avança em disparada!", "death");
    const playerHit = pa.targetTiles.some(
      tile => tile.x === this.ctx.player.gridPos.x && tile.y === this.ctx.player.gridPos.y,
    );
    let landing: { x: number; y: number } | null = null;
    for (const tile of pa.targetTiles) {
      const occupant = this.ctx.actorAt(tile.x, tile.y);
      if (occupant === null || occupant === boss) landing = tile;
    }
    if (playerHit) {
      this.ctx.performAttack(boss, this.ctx.player);
      if (this.ctx.player.isDead) this.ctx.scheduleGameOver();
    }
    if (landing) {
      boss.gridPos.x = landing.x;
      boss.gridPos.y = landing.y;
      boss.renderPos.x = landing.x;
      boss.renderPos.y = landing.y;
      this.spawnParticles(
        landing.x * TILE_SIZE + TILE_SIZE / 2,
        landing.y * TILE_SIZE + TILE_SIZE / 2,
        0x88ff44, 12, 350,
      );
    }
  }

  private resolveDashAttack(pa: PendingAttack): void {
    const attacker = pa.attacker;
    this.ctx.log.push("Goblin avança em disparada!", "death");
    const playerHit = pa.targetTiles.some(
      tile => tile.x === this.ctx.player.gridPos.x && tile.y === this.ctx.player.gridPos.y,
    );
    if (playerHit) {
      this.ctx.performAttack(attacker, this.ctx.player);
      if (this.ctx.player.isDead) this.ctx.scheduleGameOver();
    }
  }

  private resolveKnockbackSlam(pa: PendingAttack): void {
    const attacker = pa.attacker;
    const tile = pa.targetTiles[0];
    if (!tile) return;
    const target = this.ctx.actorAt(tile.x, tile.y);
    if (target && target !== attacker) {
      this.ctx.log.push("O Orc golpeia com força!", "death");
      this.ctx.performAttack(attacker, target);
      if (this.ctx.player.isDead) { this.ctx.scheduleGameOver(); return; }
      if (target === this.ctx.player) {
        const dx = Math.sign(tile.x - attacker.gridPos.x);
        const dy = Math.sign(tile.y - attacker.gridPos.y);
        this.ctx.applyPlayerKnockback(dx, dy);
      }
    }
  }

  private resolveSuppressionAttack(pa: PendingAttack): void {
    this.ctx.log.push("Tiro de supressão!", "death");
    for (const tile of pa.targetTiles) {
      const target = this.ctx.actorAt(tile.x, tile.y);
      if (target && target !== pa.attacker) {
        this.ctx.performAttack(pa.attacker, target);
        if (this.ctx.player.isDead) { this.ctx.scheduleGameOver(); return; }
        if (target === this.ctx.player) {
          this.ctx.applyPlayerCurse(2);
          this.ctx.log.push("Você está suprimido por 2 turnos!", "bad");
        }
      }
    }
  }

  private drawTelegraphs(): void {
    if (this.pendingAttacks.length === 0) {
      this.telegraphGfx.clear();
      return;
    }
    this.telegraphGfx.clear();
    for (const pa of this.pendingAttacks) {
      if (pa.elapsed < 0) continue;
      const progress = pa.elapsed / pa.duration;
      // Color by urgency: yellow=slow (≥1.4s), orange=medium, red=fast (<0.75s)
      const tileColor = pa.duration >= 1.4 ? 0xffdd00 : pa.duration >= 0.75 ? 0xff8800 : 0xff2200;
      const barColor  = pa.duration >= 1.4 ? 0xffff44 : pa.duration >= 0.75 ? 0xffaa00 : 0xff6600;
      for (const tile of pa.targetTiles) {
        if (this.ctx.visibility.get(tile.x, tile.y) !== VIS.VISIBLE) continue;
        const alpha = 0.15 + progress * 0.55;
        this.telegraphGfx.fillStyle(tileColor, alpha);
        this.telegraphGfx.fillRect(tile.x * TILE_SIZE, tile.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        const barW = Math.floor(TILE_SIZE * progress);
        this.telegraphGfx.fillStyle(barColor, 0.9);
        this.telegraphGfx.fillRect(tile.x * TILE_SIZE, (tile.y + 1) * TILE_SIZE - 4, barW, 4);
      }
    }
  }

  private tickProjectiles(dt: number): void {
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
          const target = this.ctx.actorAt(proj.targetTile.x, proj.targetTile.y);
          if (target && target !== proj.attacker) {
            this.ctx.performAttack(proj.attacker, target);
            proj.attacker.recoveryCooldown = proj.attacker.recoverySec;
            if (this.ctx.player.isDead) this.ctx.scheduleGameOver();
          }
        }
        this.projectiles.splice(i, 1);
      } else {
        i++;
      }
    }
  }

  private tickBurningTiles(dt: number): void {
    let i = 0;
    while (i < this.burningTiles.length) {
      const fire = this.burningTiles[i]!;
      fire.remaining -= dt;
      fire.tick -= dt;
      fire.go.setAlpha(0.18 + 0.12 * Math.max(0, Math.sin(fire.remaining * 8)));

      if (fire.tick <= 0) {
        fire.tick += DRAGON_FIRE_TICK_S;
        const target = this.ctx.actorAt(fire.x, fire.y);
        if (target) {
          if (target === this.ctx.player) {
            const fireBonus = this.ctx.extraFireDamage?.() ?? 0;
            const dealt = this.ctx.absorbPlayerTempHp(DRAGON_FIRE_DAMAGE + fireBonus);
            this.ctx.player.stats.hp -= dealt;
            if (dealt > 0) this.ctx.onPlayerDamaged?.();
            this.ctx.log.push(`Fogo causa ${dealt} dano.`, "death");
            if (this.ctx.player.isDead) this.ctx.scheduleGameOver();
          } else {
            target.stats.hp -= DRAGON_FIRE_DAMAGE;
            if (target.isDead) this.ctx.killEnemy(target as Enemy);
          }
        }
      }

      if (fire.remaining <= 0) {
        fire.go.destroy();
        this.burningTiles.splice(i, 1);
      } else {
        i++;
      }
    }
  }
}
