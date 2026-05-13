import { BLOCK_ABSORB_RATIO, BLOCK_REFLECT_DMG, ROLL_DISTANCE } from "../config/gameConstants";
import type { RelicKind } from "../entities/Item";
import type { Action } from "../core/Action";
import type { Actor } from "../entities/Actor";
import { Enemy } from "../entities/Enemy";
import type { Player } from "../entities/Player";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { ClassId } from "../entities/PlayerClass";
import type { Floor } from "../world/Floor";
import { computeRollDestination } from "../systems/RollSystem";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { BuffSystem } from "./BuffSystem";
import type { BowSystem } from "./BowSystem";
import type { PropsSystem } from "./PropsSystem";
import type { CombatManager } from "./CombatManager";
import type { EffectsSystem } from "./EffectsSystem";
import type { PhaserInputAdapter } from "../input/PhaserInputAdapter";
import type { PendingAttack } from "./GameTypes";

export interface PlayerActionContext {
  player: Player;
  progress: PlayerProgress;
  floor: Floor;
  log: MessageLog;
  sounds: SoundSystem;
  buff: BuffSystem;
  bow: BowSystem;
  propsSystem: PropsSystem;
  combat: CombatManager;
  effects: EffectsSystem;
  inputAdapter: PhaserInputAdapter;
  actorAt: (x: number, y: number) => Actor | null;
  getLastPlayerDir: () => { x: number; y: number } | null;
  setLastPlayerDir: (dir: { x: number; y: number }) => void;
  relics: RelicKind[];
  getNearestEnemy?: () => { x: number; y: number } | null;
  getClassId?: () => ClassId | null;
  pendingAttacks?: PendingAttack[];
  scheduleGameOver?: () => void;
  onPlayerAttacked?: () => void;
  onPlayerDamaged?: () => void;
}

const MELEE_ATTACK_LOCK_S = 0.30;

export class PlayerActionSystem {
  meleeAttackLock = 0;

  constructor(private ctx: PlayerActionContext) {}

  tick(dt: number): void {
    if (this.meleeAttackLock > 0) this.meleeAttackLock -= dt;
    if (this.ctx.player.rollInvulnerableFor > 0) this.ctx.player.rollInvulnerableFor -= dt;
  }

  resolve(action: Action): boolean {
    const ctx = this.ctx;
    if (action.kind === "wait") return true;

    // Stun: consume turn, no action
    if (ctx.buff.isStunned) {
      ctx.log.push("Atordoado! Você não pode agir.", "bad");
      return true;
    }

    // Fear: cannot attack, cannot move toward nearest enemy
    if (ctx.buff.isFeared) {
      if (action.kind === "attack") {
        ctx.log.push("Medo! Você recua e não consegue atacar.", "bad");
        return false;
      }
      if (action.kind === "move") {
        const nearest = ctx.getNearestEnemy?.();
        if (nearest) {
          const towardX = Math.sign(nearest.x - ctx.player.gridPos.x);
          const towardY = Math.sign(nearest.y - ctx.player.gridPos.y);
          if (action.dx === towardX && action.dy === towardY) {
            ctx.log.push("Medo! Você não consegue se aproximar.", "bad");
            return false;
          }
        }
      }
    }

    if (action.kind === "move") {
      const mdx = ctx.buff.hexTurns > 0 ? -action.dx : action.dx;
      const mdy = ctx.buff.hexTurns > 0 ? -action.dy : action.dy;
      const tx = ctx.player.gridPos.x + mdx;
      const ty = ctx.player.gridPos.y + mdy;
      const target = ctx.actorAt(tx, ty);
      if (target && target !== ctx.player) {
        // Guerreiro: Block — move into telegraphing enemy absorbs 60% + reflects 1
        const classId = ctx.getClassId?.();
        if (classId === "guerreiro" && ctx.pendingAttacks) {
          const targetEnemy = target as Enemy;
          const hasPending = ctx.pendingAttacks.some(pa => pa.attacker === targetEnemy);
          if (hasPending) {
            this.resolveBlock(targetEnemy);
            return true;
          }
        }
        if (this.meleeAttackLock > 0) return false;
        this.meleeAttack(target);
        ctx.onPlayerAttacked?.();
        (target as Enemy).cooldown = (target as Enemy).cooldownSec;
        return true;
      }
      const box = ctx.propsSystem.propAt(tx, ty, "box");
      if (box) { ctx.propsSystem.destroyBox(box); return true; }
      const rangedTarget = ctx.bow.findRangedTargetInDirection(mdx, mdy);
      if (rangedTarget && ctx.bow.fireBowAt(rangedTarget.gridPos.x, rangedTarget.gridPos.y, false)) {
        ctx.onPlayerAttacked?.();
        return true;
      }
      if (ctx.floor.isWalkable(tx, ty)) {
        ctx.setLastPlayerDir({ x: mdx, y: mdy });
        ctx.player.commitMove(mdx, mdy);
        ctx.sounds.playStep();
        ctx.propsSystem.checkTrapTrigger();
        // Arqueiro: Kite Shot — auto-fire when moving away from nearest enemy
        if (ctx.getClassId?.() === "arqueiro") {
          const nearest = ctx.getNearestEnemy?.();
          if (nearest) {
            const newPX = ctx.player.gridPos.x;
            const newPY = ctx.player.gridPos.y;
            const oldDist = Math.abs((newPX - mdx) - nearest.x) + Math.abs((newPY - mdy) - nearest.y);
            const newDist = Math.abs(newPX - nearest.x) + Math.abs(newPY - nearest.y);
            if (newDist > oldDist) {
              const kiteTarget = ctx.bow.findRangedTargetInDirection(mdx, mdy);
              if (kiteTarget) {
                ctx.bow.fireBowAt(kiteTarget.gridPos.x, kiteTarget.gridPos.y, false);
                ctx.log.push("Kite Shot!", "good");
              }
            }
          }
        }
        return true;
      }
      return false;
    }
    if (action.kind === "attack") {
      if (this.meleeAttackLock > 0) return false;
      const target = ctx.actorAt(action.target.x, action.target.y);
      if (target && target !== ctx.player) { this.meleeAttack(target); return true; }
      return false;
    }
    return false;
  }

  tryRoll(): boolean {
    const ctx = this.ctx;
    if (ctx.relics.includes("relic_lead_sole")) {
      ctx.log.push("Sola de Chumbo: rolamento indisponivel.", "bad");
      return false;
    }
    if (ctx.buff.rollCooldownTurns > 0) {
      ctx.log.push(`Rolamento recarregando (${ctx.buff.rollCooldownTurns}).`, "bad");
      return false;
    }
    const dir = ctx.inputAdapter.peekDirection() ?? ctx.getLastPlayerDir();
    if (!dir) {
      ctx.log.push("Escolha uma direcao para rolar.", "bad");
      return false;
    }
    const hasWindRing = ctx.relics.includes("relic_wind_ring");
    const rollDist = hasWindRing ? ROLL_DISTANCE + 1 : ROLL_DISTANCE;
    const dest = computeRollDestination({
      origin: ctx.player.gridPos,
      dir,
      distance: rollDist,
      isWalkable: (x, y) => ctx.floor.isWalkable(x, y),
      blocksLanding: (x, y) => ctx.actorAt(x, y) !== null,
      blocksPath: (x, y) => ctx.propsSystem.propAt(x, y, "box") !== null,
    });
    if (!dest) {
      ctx.log.push("Rolamento bloqueado.", "bad");
      return false;
    }
    ctx.setLastPlayerDir({ x: dir.x, y: dir.y });
    ctx.player.commitMove(dir.x * rollDist, dir.y * rollDist);
    ctx.player.rollInvulnerableFor = 0.25;
    ctx.buff.rollCooldownTurns = hasWindRing
      ? ctx.buff.rollCooldownBase
      : ctx.buff.rollCooldownBase + 1;
    ctx.sounds.playStep();
    ctx.propsSystem.checkTrapTrigger();
    ctx.log.push("Voce rola para longe.", "info");
    return true;
  }

  private resolveBlock(enemy: Enemy): void {
    const ctx = this.ctx;
    const pending = ctx.pendingAttacks!;
    for (let i = pending.length - 1; i >= 0; i--) {
      if (pending[i]!.attacker === enemy) pending.splice(i, 1);
    }
    const rawDmg = Math.max(1, enemy.stats.attack - ctx.player.stats.defense);
    const absorbed = Math.floor(rawDmg * BLOCK_ABSORB_RATIO);
    const taken = rawDmg - absorbed;
    ctx.player.stats.hp = Math.max(0, ctx.player.stats.hp - taken);
    ctx.progress.hp = ctx.player.stats.hp;
    if (taken > 0) ctx.onPlayerDamaged?.();
    enemy.stats.hp = Math.max(0, enemy.stats.hp - BLOCK_REFLECT_DMG);
    ctx.log.push(`Bloqueio! Absorveu ${absorbed} dano, refletiu ${BLOCK_REFLECT_DMG}.`, "good");
    if (enemy.isDead) ctx.combat.killEnemy(enemy);
    if (ctx.player.stats.hp <= 0) {
      ctx.sounds.playPlayerDeath();
      ctx.scheduleGameOver?.();
    }
    this.meleeAttackLock = MELEE_ATTACK_LOCK_S;
  }

  private meleeAttack(target: Actor): void {
    const ctx = this.ctx;
    ctx.effects.spawnMeleeSlash(target.gridPos.x, target.gridPos.y);
    ctx.combat.performAttack(ctx.player, target);
    this.meleeAttackLock = MELEE_ATTACK_LOCK_S;
  }
}
