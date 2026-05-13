import type { Action } from "../../core/Action";
import { manhattan } from "../../utils/math";
import { type AIContext, isAdjacent, hasLineOfSight, decideGoblin } from "./AIUtils";

// ── nordic enemies ────────────────────────────────────────────────────────────

export interface VikingAIContext extends AIContext {
  specialCooldown: number;
  hp: number;
  maxHp: number;
}
export const VIKING_SPECIAL_COOLDOWN = 4;

export const decideViking = (ctx: VikingAIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player) && ctx.specialCooldown === 0) {
    if (ctx.hp < ctx.maxHp * 0.4) {
      return { kind: "frenzy_strike", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    return { kind: "shield_bash", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};

export interface ValkyrieAIContext extends AIContext { specialCooldown: number }
export const VALKYRIE_SPECIAL_COOLDOWN = 3;

export const decideValkyrie = (ctx: ValkyrieAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (ctx.specialCooldown === 0 && dist === 2) {
    return { kind: "spear_throw", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  const dx = Math.sign(ctx.player.x - ctx.self.x);
  const dy = Math.sign(ctx.player.y - ctx.self.y);
  if (dx === 0 && dy === 0) return { kind: "wait" };
  return { kind: "move", dx, dy };
};

export interface IceJotunAIContext extends AIContext { specialCooldown: number }
export const ICE_JOTUN_SPECIAL_COOLDOWN = 5;

export const decideIceJotun = (ctx: IceJotunAIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player) && ctx.specialCooldown === 0) {
    return { kind: "ice_slam", radius: 1 };
  }
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};

export interface FenrirWolfAIContext extends AIContext {
  specialCooldown: number;
  nearbyWolves: number;
}
export const FENRIR_WOLF_SPECIAL_COOLDOWN = 6;

export const decideFenrirWolf = (ctx: FenrirWolfAIContext): Action => {
  if (ctx.specialCooldown === 0 && ctx.nearbyWolves >= 2) {
    return { kind: "pack_howl" };
  }
  return decideGoblin(ctx);
};

// ── nordic bosses ─────────────────────────────────────────────────────────────

export interface MidgardSerpenteAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  serpentPoisonActive: boolean;
}

export const MIDGARD_SERPENTE_SPECIAL_COOLDOWN = 3;

export const decideMidgardSerpente = (ctx: MidgardSerpenteAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;
  const dir = {
    x: Math.sign(ctx.player.x - ctx.self.x) || 1,
    y: ctx.self.y === ctx.player.y ? 0 : Math.sign(ctx.player.y - ctx.self.y),
  };

  if (ctx.phase === 3 && cd0) {
    if (dist <= 5) return { kind: "serpent_coil" };
    return { kind: "venom_storm", radius: 4 };
  }
  if (ctx.phase >= 2 && cd0) {
    if (!ctx.serpentPoisonActive) return { kind: "poison_border" };
    if (dist >= 3) return { kind: "serpent_wave", dir };
    return { kind: "serpent_tail", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (cd0) {
    if (dist >= 2 && dist <= ctx.sightRange) {
      return { kind: "serpent_wave", dir };
    }
  }
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};

export interface ThorAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  thorStormActive: boolean;
}

export const THOR_SPECIAL_COOLDOWN = 3;

export const decideThor = (ctx: ThorAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;
  const hasLos = hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable);

  if (ctx.phase === 3 && cd0) {
    if (!ctx.thorStormActive) return { kind: "storm_form" };
    if (dist <= 3) return { kind: "mjolnir_spin", radius: 3 };
    return { kind: "chain_lightning", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (ctx.phase >= 2 && cd0) {
    if (dist <= ctx.sightRange && hasLos) {
      return { kind: "chain_lightning", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    return { kind: "summon_valkyries" };
  }
  if (cd0) {
    if (dist >= 2 && dist <= 6 && hasLos) {
      return { kind: "hammer_throw", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    if (dist >= 2 && dist <= ctx.sightRange && hasLos) {
      return { kind: "lightning_strike", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};

export interface LokiAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  lokiClonesSpawned: boolean;
  lokiSwapsUsed: number;
}

export const LOKI_SPECIAL_COOLDOWN = 3;

export const decideLoki = (ctx: LokiAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;
  const hasLos = hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable);

  if (ctx.phase === 3 && cd0) {
    if (dist <= 4) return { kind: "chaos_field", radius: 3 };
    return { kind: "true_form" };
  }
  if (ctx.phase >= 2 && cd0) {
    if (dist <= 5 && hasLos) {
      return { kind: "illusion_attack", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    return { kind: "control_hex" };
  }
  if (cd0) {
    if (!ctx.lokiClonesSpawned) return { kind: "spawn_loki_clones" };
    if (ctx.lokiSwapsUsed < 3 && isAdjacent(ctx.self, ctx.player)) {
      return { kind: "loki_swap" };
    }
    if (dist >= 2 && dist <= 5 && hasLos) {
      return { kind: "illusion_attack", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};
