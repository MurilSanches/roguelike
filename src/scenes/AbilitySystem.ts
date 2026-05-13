import * as Phaser from "phaser";
import { TILE_SIZE } from "../config/phaserConfig";
import {
  ABILITY_CD, ARROW_TRAP_DMG, BARDO_HEAL_AMT, BERSERKER_ATK, BERSERKER_DEF_COST,
  BERSERKER_DURATION, BLINK_DIST, BOW_RANGE, COMBO_BONUS_PER_STACK, COMBO_MAX_STACK,
  BLESSING_ARCANE_MULT, FIREBALL_DMG, IADO_RANGE, PLAYER_CRIT_BONUS_MULT, SMOKE_DURATION,
  TAUNT_DURATION, TAUNT_RADIUS,
} from "../config/gameConstants";
import type { Actor } from "../entities/Actor";
import { Enemy } from "../entities/Enemy";
import type { Floor } from "../world/Floor";
import type { Player } from "../entities/Player";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { BuffSystem } from "./BuffSystem";
import type { CombatManager } from "./CombatManager";

export interface AbilityContext {
  player:         Player;
  progress:       PlayerProgress;
  floor:          Floor;
  log:            MessageLog;
  sounds:         SoundSystem;
  buff:           BuffSystem;
  combat:         CombatManager;
  enemies:        Enemy[];
  getLastPlayerDir: () => { x: number; y: number } | null;
  actorAt:        (x: number, y: number) => Actor | null;
  spawnParticles: (wx: number, wy: number, color: number, count: number, life: number) => void;
}

interface ArrowTrap { x: number; y: number }
interface SmokeCloud { x: number; y: number; timer: number }

export class AbilitySystem {
  skill1Cd = 0;
  skill2Cd = 0;

  concentrationReady = false;
  backstabReady      = false;
  comboStack         = 0;

  private berserkerActive = false;
  private berserkerTimer  = 0;

  private arrowTraps: ArrowTrap[] = [];
  private smokeClouds: SmokeCloud[] = [];

  private readonly trapGfx:  Phaser.GameObjects.Graphics;
  private readonly smokeGfx: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    private readonly ctx: AbilityContext,
  ) {
    this.trapGfx  = scene.add.graphics().setDepth(6);
    this.smokeGfx = scene.add.graphics().setDepth(7);
  }

  tick(dt: number): void {
    this.skill1Cd = Math.max(0, this.skill1Cd - dt);
    this.skill2Cd = Math.max(0, this.skill2Cd - dt);

    if (this.berserkerTimer > 0) {
      this.berserkerTimer = Math.max(0, this.berserkerTimer - dt);
      if (this.berserkerTimer === 0 && this.berserkerActive) this.endBerserker();
    }

    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      this.smokeClouds[i]!.timer -= dt;
      if (this.smokeClouds[i]!.timer <= 0) this.smokeClouds.splice(i, 1);
    }

    this.checkArrowTraps();
    this.drawVisuals();
  }

  isSmokyTile(x: number, y: number): boolean {
    return this.smokeClouds.some(s => s.x === x && s.y === y);
  }

  trySkill1(): boolean {
    if (this.skill1Cd > 0) {
      this.ctx.log.push(`Habilidade 1 recarregando (${this.skill1Cd.toFixed(1)}s).`, "bad");
      return false;
    }
    const cls = this.ctx.progress.classId;
    if (!cls) return false;
    switch (cls) {
      case "guerreiro":  return this.guerreiroShield();
      case "arqueiro":   return this.arqueiroMultiShot();
      case "mago":       return this.magoFireball();
      case "samurai":    return this.samuraiIado();
      case "bardo":      return this.bardoHeal();
      case "bandoleiro": return this.bandoleiroSmoke();
    }
  }

  trySkill2(): boolean {
    if (this.skill2Cd > 0) {
      this.ctx.log.push(`Habilidade 2 recarregando (${this.skill2Cd.toFixed(1)}s).`, "bad");
      return false;
    }
    const cls = this.ctx.progress.classId;
    if (!cls) return false;
    switch (cls) {
      case "guerreiro":  return this.guerreiroBerserker();
      case "arqueiro":   return this.arqueiroArrowTrap();
      case "mago":       return this.magoBlink();
      case "samurai":    return this.samuraiConcentration();
      case "bardo":      return this.bardoTaunt();
      case "bandoleiro": return this.bandoleiroBackstab();
    }
  }

  // ── Guerreiro ──────────────────────────────────────────────────────────────

  private guerreiroShield(): boolean {
    const dir = this.ctx.getLastPlayerDir() ?? { x: 1, y: 0 };
    const tx = this.ctx.player.gridPos.x + dir.x;
    const ty = this.ctx.player.gridPos.y + dir.y;
    const target = this.ctx.actorAt(tx, ty);
    if (!target || target === this.ctx.player) {
      this.ctx.log.push("Golpe de Escudo: nenhum inimigo na frente.", "bad");
      return false;
    }
    const enemy = target as Enemy;
    const px = tx + dir.x;
    const py = ty + dir.y;
    if (this.ctx.floor.isWalkable(px, py) && !this.ctx.actorAt(px, py)) {
      enemy.gridPos.x = px;
      enemy.gridPos.y = py;
    }
    enemy.stunTurns = 1;
    this.ctx.log.push(`Golpe de Escudo! ${enemy.label} empurrado e atordoado.`, "good");
    this.skill1Cd = ABILITY_CD["guerreiro"]![0];
    return true;
  }

  private guerreiroBerserker(): boolean {
    if (this.berserkerActive) {
      this.ctx.log.push("Berserker já está ativo!", "info");
      return false;
    }
    this.berserkerActive = true;
    this.berserkerTimer  = BERSERKER_DURATION;
    this.ctx.player.stats.attack  += BERSERKER_ATK;
    this.ctx.player.stats.defense -= BERSERKER_DEF_COST;
    this.ctx.log.push(`Berserker! +${BERSERKER_ATK} ATK, -${BERSERKER_DEF_COST} DEF por ${BERSERKER_DURATION}s.`, "good");
    this.skill2Cd = ABILITY_CD["guerreiro"]![1];
    return true;
  }

  private endBerserker(): void {
    this.berserkerActive = false;
    this.ctx.player.stats.attack  -= BERSERKER_ATK;
    this.ctx.player.stats.defense += BERSERKER_DEF_COST;
    this.ctx.log.push("Berserker expirou.", "info");
  }

  // ── Arqueiro ───────────────────────────────────────────────────────────────

  private arqueiroMultiShot(): boolean {
    const dir = this.ctx.getLastPlayerDir() ?? { x: 1, y: 0 };
    const dirs = [
      dir,
      { x: -dir.y, y:  dir.x },
      { x:  dir.y, y: -dir.x },
    ];
    const range = BOW_RANGE + 1; // Arqueiro class bonus
    let hits = 0;
    for (const d of dirs) {
      for (let step = 1; step <= range; step++) {
        const ex = this.ctx.player.gridPos.x + d.x * step;
        const ey = this.ctx.player.gridPos.y + d.y * step;
        if (!this.ctx.floor.isWalkable(ex, ey)) break;
        const t = this.ctx.actorAt(ex, ey);
        if (t && t !== this.ctx.player) {
          this.ctx.combat.performAttack(this.ctx.player, t);
          hits++;
          break;
        }
      }
    }
    this.ctx.log.push(
      hits > 0 ? `Tiro Múltiplo! ${hits} alvo(s) atingido(s).` : "Tiro Múltiplo! Sem alvos.",
      hits > 0 ? "good" : "info",
    );
    this.skill1Cd = ABILITY_CD["arqueiro"]![0];
    return true;
  }

  private arqueiroArrowTrap(): boolean {
    const { x, y } = this.ctx.player.gridPos;
    this.arrowTraps.push({ x, y });
    this.ctx.log.push("Armadilha de Flecha colocada!", "good");
    this.skill2Cd = ABILITY_CD["arqueiro"]![1];
    return true;
  }

  // ── Mago ───────────────────────────────────────────────────────────────────

  private magoFireball(): boolean {
    const dir = this.ctx.getLastPlayerDir() ?? { x: 1, y: 0 };
    const cx = this.ctx.player.gridPos.x + dir.x;
    const cy = this.ctx.player.gridPos.y + dir.y;
    let hits = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const tx = cx + dx;
        const ty = cy + dy;
        const t = this.ctx.actorAt(tx, ty);
        if (t && t !== this.ctx.player) {
          const arcMult = this.ctx.progress.floorBlessing === "arcane" ? BLESSING_ARCANE_MULT : 1.0;
          const dmg = Math.ceil(FIREBALL_DMG * arcMult);
          const e = t as Enemy;
          e.stats.hp = Math.max(0, e.stats.hp - dmg);
          if (e.isDead) this.ctx.combat.killEnemy(e);
          hits++;
        }
      }
    }
    this.ctx.spawnParticles(
      cx * TILE_SIZE + TILE_SIZE / 2,
      cy * TILE_SIZE + TILE_SIZE / 2,
      0xff4400, 20, 500,
    );
    const arcMult2 = this.ctx.progress.floorBlessing === "arcane" ? BLESSING_ARCANE_MULT : 1.0;
    const fireballDmg = Math.ceil(FIREBALL_DMG * arcMult2);
    this.ctx.log.push(
      hits > 0 ? `Bola de Fogo! ${hits} inimigo(s) atingido(s) por ${fireballDmg} dano.` : "Bola de Fogo! Sem alvos.",
      hits > 0 ? "good" : "info",
    );
    this.skill1Cd = ABILITY_CD["mago"]![0];
    this.comboStack = Math.min(COMBO_MAX_STACK, this.comboStack + 1);
    this.ctx.log.push(`Combo arcano: ${this.comboStack}/${COMBO_MAX_STACK} (×${(1 + this.comboStack * COMBO_BONUS_PER_STACK).toFixed(2)}).`, "info");
    return true;
  }

  private magoBlink(): boolean {
    const dir = this.ctx.getLastPlayerDir() ?? { x: 1, y: 0 };
    let destX = this.ctx.player.gridPos.x;
    let destY = this.ctx.player.gridPos.y;
    for (let step = 1; step <= BLINK_DIST; step++) {
      const tx = this.ctx.player.gridPos.x + dir.x * step;
      const ty = this.ctx.player.gridPos.y + dir.y * step;
      if (!this.ctx.floor.isWalkable(tx, ty)) break;
      destX = tx;
      destY = ty;
    }
    if (destX === this.ctx.player.gridPos.x && destY === this.ctx.player.gridPos.y) {
      this.ctx.log.push("Piscar: caminho bloqueado.", "bad");
      return false;
    }
    this.ctx.player.gridPos.x  = destX;
    this.ctx.player.gridPos.y  = destY;
    this.ctx.player.renderPos.x = destX;
    this.ctx.player.renderPos.y = destY;
    this.ctx.spawnParticles(
      destX * TILE_SIZE + TILE_SIZE / 2,
      destY * TILE_SIZE + TILE_SIZE / 2,
      0x8844ff, 12, 350,
    );
    this.ctx.log.push("Piscar! Teletransportado.", "good");
    this.skill2Cd = ABILITY_CD["mago"]![1];
    this.comboStack = Math.min(COMBO_MAX_STACK, this.comboStack + 1);
    this.ctx.log.push(`Combo arcano: ${this.comboStack}/${COMBO_MAX_STACK} (×${(1 + this.comboStack * COMBO_BONUS_PER_STACK).toFixed(2)}).`, "info");
    return true;
  }

  // ── Samurai ────────────────────────────────────────────────────────────────

  private samuraiIado(): boolean {
    const dir = this.ctx.getLastPlayerDir() ?? { x: 1, y: 0 };
    let hits = 0;
    for (let step = 1; step <= IADO_RANGE; step++) {
      const tx = this.ctx.player.gridPos.x + dir.x * step;
      const ty = this.ctx.player.gridPos.y + dir.y * step;
      if (!this.ctx.floor.isWalkable(tx, ty)) break;
      const t = this.ctx.actorAt(tx, ty);
      if (t && t !== this.ctx.player) {
        this.ctx.combat.performAttack(this.ctx.player, t);
        hits++;
      }
    }
    this.ctx.log.push(
      hits > 0 ? `Iado! ${hits} inimigo(s) cortado(s) em linha.` : "Iado! Sem alvos.",
      hits > 0 ? "good" : "info",
    );
    this.skill1Cd = ABILITY_CD["samurai"]![0];
    return true;
  }

  private samuraiConcentration(): boolean {
    this.concentrationReady = true;
    this.ctx.log.push("Concentração! Próximo ataque é crítico garantido.", "good");
    this.skill2Cd = ABILITY_CD["samurai"]![1];
    return true;
  }

  // ── Bardo ──────────────────────────────────────────────────────────────────

  private bardoHeal(): boolean {
    const { player, log } = this.ctx;
    const healed = Math.min(BARDO_HEAL_AMT, player.stats.maxHp - player.stats.hp);
    player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + BARDO_HEAL_AMT);
    log.push(healed > 0 ? `Canção de Cura! +${healed} HP.` : "HP já está cheio.", healed > 0 ? "good" : "info");
    this.skill1Cd = ABILITY_CD["bardo"]![0];
    return true;
  }

  private bardoTaunt(): boolean {
    const { player, enemies, log } = this.ctx;
    let count = 0;
    for (const e of enemies) {
      if (e.isDead) continue;
      const dist = Math.abs(e.gridPos.x - player.gridPos.x) + Math.abs(e.gridPos.y - player.gridPos.y);
      if (dist <= TAUNT_RADIUS) {
        e.tauntedTimer = TAUNT_DURATION;
        count++;
      }
    }
    log.push(
      count > 0 ? `Provocação! ${count} inimigo(s) forçado(s) a atacar você por ${TAUNT_DURATION}s.` : "Sem inimigos próximos.",
      count > 0 ? "good" : "info",
    );
    this.skill2Cd = ABILITY_CD["bardo"]![1];
    return true;
  }

  // ── Bandoleiro ─────────────────────────────────────────────────────────────

  private bandoleiroSmoke(): boolean {
    const { x, y } = this.ctx.player.gridPos;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        this.smokeClouds.push({ x: x + dx, y: y + dy, timer: SMOKE_DURATION });
      }
    }
    this.ctx.log.push("Bomba de Fumaça! Inimigos na névoa não podem atacar.", "good");
    this.skill1Cd = ABILITY_CD["bandoleiro"]![0];
    return true;
  }

  private bandoleiroBackstab(): boolean {
    this.backstabReady = true;
    this.ctx.log.push("Facada nas Costas! Próximo ataque causa dano triplo se o alvo estiver telegrafando.", "good");
    this.skill2Cd = ABILITY_CD["bandoleiro"]![1];
    return true;
  }

  // ── Concentração crit helper (called by CombatManager) ────────────────────

  consumeConcentrationCrit(): boolean {
    if (!this.concentrationReady) return false;
    this.concentrationReady = false;
    return true;
  }

  consumeBackstab(target: Enemy, pendingAttackers: Set<Enemy>): boolean {
    if (!this.backstabReady) return false;
    if (!pendingAttackers.has(target)) return false;
    this.backstabReady = false;
    return true;
  }

  // ── Arrow trap check ───────────────────────────────────────────────────────

  private checkArrowTraps(): void {
    if (this.arrowTraps.length === 0) return;
    for (const enemy of this.ctx.enemies) {
      if (enemy.isDead) continue;
      const { x, y } = enemy.gridPos;
      const idx = this.arrowTraps.findIndex(t => t.x === x && t.y === y);
      if (idx === -1) continue;
      this.arrowTraps.splice(idx, 1);
      enemy.stats.hp = Math.max(0, enemy.stats.hp - ARROW_TRAP_DMG);
      this.ctx.log.push(
        `Armadilha de Flecha! ${enemy.label} levou ${ARROW_TRAP_DMG} de dano.`,
        "good",
      );
      if (enemy.isDead) this.ctx.combat.killEnemy(enemy);
    }
  }

  // ── Visual drawing ─────────────────────────────────────────────────────────

  private drawVisuals(): void {
    this.trapGfx.clear();
    for (const t of this.arrowTraps) {
      this.trapGfx.fillStyle(0xff8800, 0.55);
      this.trapGfx.fillRect(t.x * TILE_SIZE + 2, t.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      this.trapGfx.lineStyle(1, 0xffcc00, 0.8);
      this.trapGfx.strokeRect(t.x * TILE_SIZE + 2, t.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }

    this.smokeGfx.clear();
    for (const s of this.smokeClouds) {
      this.smokeGfx.fillStyle(0xaabbcc, 0.35);
      this.smokeGfx.fillRect(s.x * TILE_SIZE, s.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
  }

  // ── Apply concentration crit in-combat (utility used by CombatManager) ──

  /** Returns bonus damage if concentration crit fires; -1 if not applicable. */
  applyConcentrationBonus(baseDamage: number): number {
    if (!this.consumeConcentrationCrit()) return -1;
    if (baseDamage <= 0) { this.concentrationReady = false; return -1; }
    return Math.max(1, Math.floor(baseDamage * PLAYER_CRIT_BONUS_MULT));
  }

  /** Mago combo: returns current multiplier (1.0 = no bonus) and resets stack. */
  consumeComboMultiplier(): number {
    if (this.comboStack === 0) return 1;
    const mult = 1 + this.comboStack * COMBO_BONUS_PER_STACK;
    this.comboStack = 0;
    return mult;
  }
}
