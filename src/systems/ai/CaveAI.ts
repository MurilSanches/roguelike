import type { Action } from "../../core/Action";
import { manhattan, type Vec2 } from "../../utils/math";
import { type AIContext, isAdjacent, fleeStep, hasLineOfSight, decideGoblin } from "./AIUtils";

// ── cave enemies ──────────────────────────────────────────────────────────────

export interface GoblinAIContext extends AIContext { specialCooldown: number }
export const GOBLIN_DASH_COOLDOWN = 4;

export const decideGoblinBehavior = (ctx: GoblinAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  if (ctx.specialCooldown === 0 && dist >= 2 && dist <= 3) {
    if (hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)) {
      return { kind: "dash_attack", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }
  return decideGoblin(ctx);
};

export interface OrcAIContext extends AIContext { specialCooldown: number }
export const ORC_SLAM_COOLDOWN = 3;

export const decideOrc = (ctx: OrcAIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player) && ctx.specialCooldown === 0) {
    return { kind: "knockback_slam", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};

export interface TrollAIContext extends AIContext { specialCooldown: number; hp: number; maxHp: number }
export const TROLL_STOMP_COOLDOWN = 5;

export const decideTroll = (ctx: TrollAIContext): Action => {
  if (ctx.hp < ctx.maxHp * 0.5 && ctx.specialCooldown === 0) {
    return { kind: "ground_stomp" };
  }
  return decideGoblin(ctx);
};

export interface ArcherAIContext extends AIContext { specialCooldown: number }
export const ARCHER_SUPPRESSION_COOLDOWN = 4;

export const decideArcher = (ctx: ArcherAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  if (dist <= 2) {
    const flee = fleeStep(ctx);
    if (flee) return flee;
  }
  if (ctx.specialCooldown === 0 && dist >= 3 && dist <= 5) {
    if (hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)) {
      return { kind: "suppression", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }
  return decideGoblin(ctx);
};

// ── cave bosses ───────────────────────────────────────────────────────────────

export interface GoblinKingAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  nearbyFree: (x: number, y: number) => Vec2 | null;
  frenzyTurns: number;
}

export const GOBLIN_KING_SPECIAL_COOLDOWN = 3;

export const decideGoblinKing = (ctx: GoblinKingAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;

  if (ctx.phase === 3 && cd0) {
    if (ctx.frenzyTurns <= 0) return { kind: "frenzy" };
    return { kind: "sacrifice" };
  }
  if (ctx.phase >= 2 && cd0) {
    if (dist > 1 && dist <= 5 && hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)) {
      return { kind: "double_strike", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    return { kind: "mine_field" };
  }
  if (cd0) {
    if (dist > 1 && dist <= 6 && hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)) {
      return { kind: "rock_throw", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    const allies = ctx.allyPositions?.length ?? 0;
    if (allies > 0) return { kind: "war_cry" };
    if (dist > 1 && dist <= 5) return { kind: "rush", target: { x: ctx.player.x, y: ctx.player.y } };
    const pos = ctx.nearbyFree(ctx.self.x, ctx.self.y);
    if (pos) return { kind: "summon", pos, enemyKind: "goblin" };
  }
  return decideGoblin(ctx);
};

export interface OrcKingAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  hp: number;
  maxHp: number;
  adrenRushUsed: boolean;
  callToArmsUsed: boolean;
}

export const ORC_KING_SPECIAL_COOLDOWN = 3;

export const decideOrcKing = (ctx: OrcKingAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;
  const hasLos = hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable);

  if (ctx.phase === 3 && cd0) {
    if (!ctx.callToArmsUsed) return { kind: "call_to_arms" };
    return { kind: "rampage" };
  }
  if (ctx.phase >= 2 && cd0) {
    if (!ctx.adrenRushUsed && ctx.hp < ctx.maxHp * 0.4) return { kind: "adrenaline_rush" };
    if (dist > 3 && hasLos) return { kind: "charge", target: { x: ctx.player.x, y: ctx.player.y } };
    const dir = { x: Math.sign(ctx.player.x - ctx.self.x), y: Math.sign(ctx.player.y - ctx.self.y) };
    if (isAdjacent(ctx.self, ctx.player)) return { kind: "cleave_arc", dir };
    if (dist <= 5 && hasLos) return { kind: "ground_shatter" };
  }
  if (cd0) {
    if (isAdjacent(ctx.self, ctx.player)) return { kind: "aoe", radius: 2 };
    if (dist <= 6 && hasLos) return { kind: "hurl_boulder", target: { x: ctx.player.x, y: ctx.player.y } };
    return { kind: "summon_orcs" };
  }
  if (isAdjacent(ctx.self, ctx.player)) return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  return decideGoblin(ctx);
};

export interface TrollKingAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
}

export const TROLL_KING_SPECIAL_COOLDOWN = 3;

export const decideTrollKing = (ctx: TrollKingAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;

  if (ctx.phase === 3 && cd0) {
    if (dist <= 4) return { kind: "earth_spike_floor" };
    return { kind: "giant_stomp" };
  }
  if (ctx.phase >= 2 && cd0) {
    if (dist >= 3) return { kind: "boulder_roll", dir: { x: Math.sign(ctx.player.x - ctx.self.x), y: Math.sign(ctx.player.y - ctx.self.y) } };
    return { kind: "earthquake" };
  }
  if (cd0) {
    if (isAdjacent(ctx.self, ctx.player)) return { kind: "radial" };
    const dir = { x: Math.sign(ctx.player.x - ctx.self.x), y: Math.sign(ctx.player.y - ctx.self.y) };
    if (dist <= 4) return { kind: "tree_smash", dir };
    return { kind: "war_cry_troll" };
  }
  if (isAdjacent(ctx.self, ctx.player)) return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  return decideGoblin(ctx);
};

export interface DragonAIContext extends AIContext {
  phase: number;
  specialCooldown: number;
  /** Omitir ou false = Dragon normal. true = Shadow Dragon (double_breath). */
  isShadow?: boolean;
}

export const DRAGON_SPECIAL_COOLDOWN = 4;

export const decideDragon = (ctx: DragonAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;
  const hasLos = hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable);

  if (ctx.phase === 3 && cd0) {
    return { kind: "meteor_rain" };
  }
  if (ctx.phase === 3 && dist <= ctx.sightRange && hasLos) {
    if (cd0) return { kind: "dragon_roar" };
  }
  if (ctx.phase >= 2) {
    if (isAdjacent(ctx.self, ctx.player) && cd0) {
      return { kind: "tail_sweep", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    if (cd0 && dist <= 6 && hasLos) {
      if (dist > 2) return { kind: "charge", target: { x: ctx.player.x, y: ctx.player.y } };
      return { kind: "inferno", radius: 5 };
    }
  }
  if (isAdjacent(ctx.self, ctx.player)) {
    const dir = { x: Math.sign(ctx.player.x - ctx.self.x), y: Math.sign(ctx.player.y - ctx.self.y) };
    if (cd0) return { kind: "claw_rake", dir };
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (cd0 && dist <= ctx.sightRange && hasLos) {
    if (dist <= 3 && ctx.phase === 1) return { kind: "wing_gust" };
    if (ctx.isShadow) return { kind: "double_breath", target: { x: ctx.player.x, y: ctx.player.y } };
    return { kind: "breath", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};
