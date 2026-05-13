import type { Action } from "../../core/Action";
import { manhattan, type Vec2 } from "../../utils/math";
import type { EnemyKind } from "../../entities/Enemy";
import { type AIContext, isAdjacent, fleeStep, hasLineOfSight, decideGoblin } from "./AIUtils";

// ── catacombs enemies ─────────────────────────────────────────────────────────

export const decideGhost = (ctx: AIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  const dx = Math.sign(ctx.player.x - ctx.self.x);
  const dy = Math.sign(ctx.player.y - ctx.self.y);
  if (dx === 0 && dy === 0) return { kind: "wait" };
  return { kind: "move", dx, dy };
};

export const decideReaper = (ctx: AIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  const dx = ctx.player.x - ctx.self.x;
  const dy = ctx.player.y - ctx.self.y;
  if (Math.abs(dx) === Math.abs(dy) && dx !== 0) {
    if (manhattan(ctx.self, ctx.player) <= ctx.sightRange) {
      return { kind: "scythe", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }
  return decideGoblin(ctx);
};

export interface SkeletonAIContext extends AIContext { specialCooldown: number }
export const SKELETON_SPEAR_COOLDOWN = 4;

export const decideSkeleton = (ctx: SkeletonAIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    const flee = fleeStep(ctx);
    if (flee) return flee;
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  const dist = manhattan(ctx.self, ctx.player);
  if (ctx.specialCooldown === 0 && dist >= 3 && dist <= 5) {
    if (hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)) {
      const dir = { x: Math.sign(ctx.player.x - ctx.self.x), y: Math.sign(ctx.player.y - ctx.self.y) };
      return { kind: "bone_spear", dir };
    }
  }
  return decideGoblin(ctx);
};

export interface GhostBehaviorAIContext extends AIContext { specialCooldown: number }
export const GHOST_WAIL_COOLDOWN = 5;

export const decideGhostBehavior = (ctx: GhostBehaviorAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  if (ctx.specialCooldown === 0 && dist <= 3) {
    return { kind: "wail", radius: 2 };
  }
  return decideGhost(ctx);
};

export interface NecromancerAIContext extends AIContext {
  specialCooldown: number;
  nearbyCorpse: (x: number, y: number, range: number) => { x: number; y: number; kind: EnemyKind } | null;
}

export const NECROMANCER_SPECIAL_COOLDOWN = 4;

export const decideNecromancer = (ctx: NecromancerAIContext): Action => {
  if (ctx.specialCooldown === 0) {
    const corpse = ctx.nearbyCorpse(ctx.self.x, ctx.self.y, ctx.sightRange);
    if (corpse) return { kind: "revive", pos: { x: corpse.x, y: corpse.y }, enemyKind: corpse.kind };
    const dist = manhattan(ctx.self, ctx.player);
    if (dist <= 4 && hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)) {
      return { kind: "curse_hex" };
    }
  }
  return decideGoblin(ctx);
};

// ── catacombs bosses ──────────────────────────────────────────────────────────

export interface LichAIContext extends AIContext {
  hp: number;
  maxHp: number;
  phase: number;
  specialCooldown: number;
  phylacterySpawned: boolean;
  nearbyFree: (x: number, y: number) => Vec2 | null;
  teleportTarget: () => Vec2 | null;
  /** Omitir ou false = Lich normal. true = Shadow Lich (blink imediato). */
  isShadow?: boolean;
}

export const LICH_SPECIAL_COOLDOWN = 3;

export const decideLich = (ctx: LichAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const hasLos = hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable);
  const cd0 = ctx.specialCooldown === 0;

  if (ctx.phase === 3) {
    if (cd0) {
      if (!ctx.phylacterySpawned) return { kind: "phylactery_spawn" };
      if (dist <= 3 && hasLos) return { kind: "triple_cast" };
      if (dist <= 5 && hasLos) return { kind: "bone_prison" };
      return { kind: "aoe", radius: 3 };
    }
    if (dist <= ctx.sightRange) { const f = fleeStep(ctx); if (f) return f; }
    return { kind: "wait" };
  }

  if (ctx.phase === 2) {
    if (cd0) {
      if (ctx.isShadow) return { kind: "shadow_teleport" };
      if (ctx.hp < ctx.maxHp * 0.3) {
        const pos = ctx.teleportTarget();
        if (pos) return { kind: "teleport", pos };
      }
      const t2 = ctx.nearbyFree(ctx.self.x, ctx.self.y);
      if (hasLos && dist <= 6) return { kind: "soul_rip", target: { x: ctx.player.x, y: ctx.player.y } };
      if (t2) { const t1 = { x: ctx.player.x, y: ctx.player.y }; return { kind: "death_coil", t1, t2 }; }
      if (hasLos && dist <= 3) return { kind: "hex" };
      if (hasLos && dist <= 5) return { kind: "necro_surge" };
      return { kind: "curse", radius: 5 };
    }
    if (dist <= ctx.sightRange) { const f = fleeStep(ctx); if (f) return f; }
    return { kind: "wait" };
  }

  // Phase 1
  if (cd0) {
    if (ctx.isShadow && dist > 4) return { kind: "shadow_teleport" };
    if (hasLos && dist <= 5) return { kind: "spread" };
    if (hasLos && dist <= 3) return { kind: "frost_nova", radius: 3 };
    if (hasLos && dist <= 6) return { kind: "soul_rip", target: { x: ctx.player.x, y: ctx.player.y } };
    const pos = ctx.nearbyFree(ctx.self.x, ctx.self.y);
    if (pos) return { kind: "summon", pos };
    return { kind: "bone_barrier" };
  }
  if (dist <= ctx.sightRange) { const f = fleeStep(ctx); if (f) return f; }
  return decideGoblin(ctx);
};

export interface GhostKingAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  wraithCharged: boolean;
}

export const GHOST_KING_SPECIAL_COOLDOWN = 3;

export const decideGhostKing = (ctx: GhostKingAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;

  if (ctx.phase === 3 && cd0) {
    if (dist <= 6) return { kind: "wraithform" };
    return { kind: "banshee_shriek", radius: 5 };
  }
  if (ctx.phase >= 2 && cd0) {
    if (dist <= 4) return { kind: "soul_drain", target: { x: ctx.player.x, y: ctx.player.y } };
    return { kind: "wail_aoe", radius: 3 };
  }
  if (cd0 && dist <= 4) {
    return { kind: "haunt", radius: ctx.wraithCharged ? 4 : 2 };
  }
  return decideGhost(ctx);
};
