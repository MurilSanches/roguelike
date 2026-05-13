import {
  AGILITY_TURNS,
  BUFF_ATK,
  FURY_SECONDS,
  LICH_CURSE_SLOW_MULT,
  ROLL_COOLDOWN_TURNS,
  SHIELD_TEMP_HP,
  TANK_DEF,
  TANK_SECONDS,
} from "../config/gameConstants";
import { bootsRollReduction, potionHealAmount } from "../entities/Item";
import { PLAYER_TURN_COOLDOWN } from "../entities/Player";
import type { Player } from "../entities/Player";
import type { PlayerProgress } from "../entities/PlayerProgress";
import { healStats } from "../entities/Stats";
import type { MessageLog } from "../ui/MessageLog";
import { selectStatusEffectsForHud, type StatusEffect, type StatusEffectId } from "../ui/StatusEffects";

export interface BuffSystemContext {
  player: Player;
  progress: PlayerProgress;
  log: MessageLog;
  onPotionConsumed?: () => void;
}

export class BuffSystem {
  buffTurns         = 0;
  defBuffTurns      = 0;
  slowTurns         = 0;
  agilityTurns      = 0;
  hexTurns          = 0;
  tempHp            = 0;
  rollCooldownTurns = 0;
  // ── fase 2B status effects ───────────────────────────────────────────────
  stunnedTurns   = 0;  // cannot act
  fearedTurns    = 0;  // forced to move away from enemy
  rigidityTurns  = 0;  // next N moves each cost 2 turns
  stiffnessTurns = 0;  // all moves cost 2 turns
  defDebuffTurns = 0;
  defDebuffAmt   = 0;

  private ctx: BuffSystemContext;
  private nextStatusActivation = 1;
  private readonly statusActivations: Partial<Record<StatusEffectId, number>> = {};

  constructor(ctx: BuffSystemContext) {
    this.ctx = ctx;
  }

  private markStatusActive(id: StatusEffectId): void {
    this.statusActivations[id] ??= this.nextStatusActivation++;
  }

  get rollCooldownBase(): number {
    const equipped = this.ctx.progress.equipped;
    const agilityBonus = this.agilityTurns > 0 ? 1 : 0;
    const classBonus = this.ctx.progress.classId === "bandoleiro" ? 1 : 0;
    return Math.max(1, ROLL_COOLDOWN_TURNS - bootsRollReduction(equipped.boots, equipped.bootsTier) - agilityBonus - classBonus);
  }

  get actionCooldown(): number {
    const base = this.slowTurns > 0 ? PLAYER_TURN_COOLDOWN * LICH_CURSE_SLOW_MULT : PLAYER_TURN_COOLDOWN;
    return (this.rigidityTurns > 0 || this.stiffnessTurns > 0) ? base * 2 : base;
  }

  tick(dt: number): void {
    if (this.buffTurns > 0) {
      this.buffTurns = Math.max(0, this.buffTurns - dt);
      if (this.buffTurns === 0) {
        this.ctx.player.stats.attack -= BUFF_ATK;
        this.ctx.log.push("O buff de ATK expirou.", "info");
      }
    }
    if (this.defBuffTurns > 0) {
      this.defBuffTurns = Math.max(0, this.defBuffTurns - dt);
      if (this.defBuffTurns === 0) {
        this.ctx.player.stats.defense -= TANK_DEF;
        this.ctx.log.push("O buff de DEF expirou.", "info");
      }
    }
    this.tickDefDebuff(dt);
  }

  advanceSlowTurn(): void {
    if (this.slowTurns <= 0) return;
    this.slowTurns--;
    if (this.slowTurns === 0) this.ctx.log.push("A lentidao acaba.", "info");
  }

  advanceAgilityTurn(): void {
    if (this.agilityTurns <= 0) return;
    this.agilityTurns--;
    if (this.agilityTurns === 0) this.ctx.log.push("A agilidade acaba.", "info");
  }

  /** Apply ATK buff, undoing any active buff first to avoid double-stacking. */
  applyAtkBuff(seconds: number): void {
    if (this.buffTurns > 0) this.ctx.player.stats.attack -= BUFF_ATK;
    this.ctx.player.stats.attack += BUFF_ATK;
    this.buffTurns = seconds;
    this.markStatusActive("atk_up");
  }

  applyCurse(turns: number): void {
    if (this.ctx.progress.relics.includes("relic_stone_heart")) {
      this.ctx.log.push("Coracao de Pedra: imune a lentidao!", "good");
      return;
    }
    this.slowTurns = Math.max(this.slowTurns, turns);
    this.markStatusActive("slow");
  }

  applyHex(turns: number): void {
    this.hexTurns = Math.max(this.hexTurns, turns);
    this.markStatusActive("hex");
  }

  advanceHexTurn(): void {
    if (this.hexTurns <= 0) return;
    this.hexTurns--;
    if (this.hexTurns === 0) this.ctx.log.push("O controle invertido acabou.", "info");
  }

  absorbTempHp(amount: number): number {
    if (this.tempHp <= 0 || amount <= 0) return amount;
    const absorbed = Math.min(this.tempHp, amount);
    this.tempHp -= absorbed;
    this.ctx.log.push(`Escudo absorve ${absorbed} dano.`, "good");
    return amount - absorbed;
  }

  tryUsePotion(): void {
    const { player, progress, log, onPotionConsumed } = this.ctx;
    if (progress.potions <= 0) { log.push("Sem poções.", "bad"); return; }
    if (player.stats.hp >= player.stats.maxHp) { log.push("HP já está cheio.", "info"); return; }
    progress.potions -= 1;
    const healed = healStats(player.stats, potionHealAmount(progress.depth));
    log.push(`Você bebe uma poção. +${healed} HP.`, "good");
    onPotionConsumed?.();
  }

  tryUseFuryPotion(): void {
    const { progress, log, onPotionConsumed } = this.ctx;
    if (progress.potionsFury <= 0) { log.push("Sem poções de fúria.", "bad"); return; }
    progress.potionsFury -= 1;
    this.applyAtkBuff(FURY_SECONDS);
    log.push(`Poção de fúria! +${BUFF_ATK} ATK por ${FURY_SECONDS}s.`, "good");
    onPotionConsumed?.();
  }

  tryUseTankPotion(): void {
    const { progress, player, log, onPotionConsumed } = this.ctx;
    if (progress.potionsTank <= 0) { log.push("Sem poções de escudo.", "bad"); return; }
    progress.potionsTank -= 1;
    if (this.defBuffTurns > 0) player.stats.defense -= TANK_DEF;
    player.stats.defense += TANK_DEF;
    this.defBuffTurns = TANK_SECONDS;
    this.markStatusActive("def_up");
    log.push(`Poção de escudo! +${TANK_DEF} DEF por ${TANK_SECONDS}s.`, "good");
    onPotionConsumed?.();
  }

  tryUseShieldPotion(): void {
    const { progress, log, onPotionConsumed } = this.ctx;
    if (progress.potionsShield <= 0) { log.push("Sem pocoes de escudo.", "bad"); return; }
    progress.potionsShield -= 1;
    this.tempHp = Math.max(this.tempHp, SHIELD_TEMP_HP);
    this.markStatusActive("shield");
    log.push(`Pocao de escudo! +${SHIELD_TEMP_HP} HP temporario.`, "good");
    onPotionConsumed?.();
  }

  tryUseAgilityPotion(): void {
    const { progress, log, onPotionConsumed } = this.ctx;
    if (progress.potionsAgility <= 0) { log.push("Sem pocoes de agilidade.", "bad"); return; }
    progress.potionsAgility -= 1;
    this.agilityTurns = AGILITY_TURNS;
    this.markStatusActive("agility");
    if (this.rollCooldownTurns > 0) this.rollCooldownTurns = Math.min(this.rollCooldownTurns, this.rollCooldownBase);
    log.push(`Pocao de agilidade! Roll reduzido por ${AGILITY_TURNS} turnos.`, "good");
    onPotionConsumed?.();
  }

  // ── fase 2B ─────────────────────────────────────────────────────────────

  applyStun(turns: number): void {
    this.stunnedTurns = Math.max(this.stunnedTurns, turns);
    this.markStatusActive("stun");
    this.ctx.log.push(`Você está atordoado por ${turns} turno(s)!`, "bad");
  }

  applyFear(turns: number): void {
    this.fearedTurns = Math.max(this.fearedTurns, turns);
    this.markStatusActive("fear");
    this.ctx.log.push(`Você está com medo! Força recuada por ${turns} turno(s)!`, "bad");
  }

  applyRigidity(turns: number): void {
    this.rigidityTurns = Math.max(this.rigidityTurns, turns);
    this.markStatusActive("rigidity");
    this.ctx.log.push("Rigidez! Próximos movimentos custam 2 turnos.", "bad");
  }

  applyStiffness(turns: number): void {
    this.stiffnessTurns = Math.max(this.stiffnessTurns, turns);
    this.markStatusActive("stiffness");
    this.ctx.log.push(`Campo de rigidez! Todos os movimentos custam 2 turnos por ${turns} turnos.`, "bad");
  }

  applyDefDebuff(amount: number, turns: number): void {
    if (this.defDebuffTurns > 0) this.ctx.player.stats.defense += this.defDebuffAmt;
    this.defDebuffAmt = amount;
    this.defDebuffTurns = turns;
    this.ctx.player.stats.defense = Math.max(0, this.ctx.player.stats.defense - amount);
    this.markStatusActive("def_down");
    this.ctx.log.push(`DEF -${amount} por ${turns} turnos!`, "bad");
  }

  advanceStunnedTurn(): void {
    if (this.stunnedTurns <= 0) return;
    this.stunnedTurns--;
    if (this.stunnedTurns === 0) this.ctx.log.push("O atordoamento acabou.", "info");
  }

  advanceFearedTurn(): void {
    if (this.fearedTurns <= 0) return;
    this.fearedTurns--;
    if (this.fearedTurns === 0) this.ctx.log.push("Você para de ter medo.", "info");
  }

  advanceRigidityTurn(): void {
    if (this.rigidityTurns <= 0) return;
    this.rigidityTurns--;
  }

  advanceStiffnessTurn(): void {
    if (this.stiffnessTurns <= 0) return;
    this.stiffnessTurns--;
    if (this.stiffnessTurns === 0) this.ctx.log.push("O campo de rigidez desapareceu.", "info");
  }

  tickDefDebuff(dt: number): void {
    if (this.defDebuffTurns <= 0) return;
    this.defDebuffTurns = Math.max(0, this.defDebuffTurns - dt);
    if (this.defDebuffTurns === 0) {
      this.ctx.player.stats.defense += this.defDebuffAmt;
      this.defDebuffAmt = 0;
      this.ctx.log.push("O debuff de DEF expirou.", "info");
    }
  }

  get isStunned(): boolean { return this.stunnedTurns > 0; }
  get isFeared():  boolean { return this.fearedTurns > 0; }
  get isRigid():   boolean { return this.rigidityTurns > 0; }
  get isStiff():   boolean { return this.stiffnessTurns > 0; }

  getActiveEffects(): StatusEffect[] {
    const effects: StatusEffect[] = [];
    const add = (
      id: StatusEffectId,
      label: string,
      icon: string,
      remaining: number,
      unit: StatusEffect["unit"],
      kind: StatusEffect["kind"],
    ): void => {
      effects.push({
        id,
        label,
        icon,
        remaining,
        unit,
        kind,
        activatedAt: this.statusActivations[id] ?? 0,
      });
    };
    if (this.stunnedTurns > 0)    add("stun",      "ATORD", "!", this.stunnedTurns,   "t", "debuff");
    if (this.fearedTurns > 0)     add("fear",      "MEDO",  "!", this.fearedTurns,    "t", "debuff");
    if (this.slowTurns > 0)       add("slow",      "LENTO", "~", this.slowTurns,      "t", "debuff");
    if (this.hexTurns > 0)        add("hex",       "HEX",   "?", this.hexTurns,       "t", "debuff");
    if (this.stiffnessTurns > 0)  add("stiffness", "TESO",  "#", this.stiffnessTurns, "t", "debuff");
    if (this.rigidityTurns > 0)   add("rigidity",  "RIG",   "#", this.rigidityTurns,  "t", "debuff");
    if (this.defDebuffTurns > 0)  add("def_down",  "DEF-",  "v", this.defDebuffTurns, "s", "debuff");
    if (this.buffTurns > 0)       add("atk_up",    "ATK+",  "^", this.buffTurns,      "s", "buff");
    if (this.defBuffTurns > 0)    add("def_up",    "DEF+",  "^", this.defBuffTurns,   "s", "buff");
    if (this.agilityTurns > 0)    add("agility",   "AGI",   ">", this.agilityTurns,   "t", "buff");
    if (this.tempHp > 0)          add("shield",    "SH",    "+", this.tempHp,         "hp", "buff");
    return selectStatusEffectsForHud(effects);
  }
}

export type { StatusEffect } from "../ui/StatusEffects";
