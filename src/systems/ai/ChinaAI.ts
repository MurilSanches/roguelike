import type { Action } from "../../core/Action";
import { manhattan, type Vec2 } from "../../utils/math";
import { type AIContext, isAdjacent, fleeStep, hasLineOfSight, decideGoblin } from "./AIUtils";
import { decideGhost } from "./CatacombsAI";

// ── china enemies ─────────────────────────────────────────────────────────────

export interface NianAIContext extends AIContext {
  specialCooldown: number;
  playerInLight: boolean;
  selfInLight: boolean;
}

export const NIAN_SPECIAL_COOLDOWN = 3;

export const decideNian = (ctx: NianAIContext): Action => {
  if (ctx.selfInLight) {
    const flee = fleeStep(ctx);
    if (flee) return flee;
    return { kind: "wait" };
  }
  if (!ctx.playerInLight && ctx.specialCooldown === 0) {
    const dist = manhattan(ctx.self, ctx.player);
    if (dist <= ctx.sightRange && dist > 1) {
      return { kind: "charge_dark", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }
  return decideGoblin(ctx);
};

export const decideLong = (ctx: AIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  const dist = manhattan(ctx.self, ctx.player);
  if (dist <= ctx.sightRange) {
    const KNIGHT_MOVES: ReadonlyArray<readonly [number, number]> = [
      [2, 1], [2, -1], [-2, 1], [-2, -1],
      [1, 2], [1, -2], [-1, 2], [-1, -2],
    ];
    let bestMove: { dx: number; dy: number } | null = null;
    let bestDist = dist;
    for (const [dx, dy] of KNIGHT_MOVES) {
      const nx = ctx.self.x + dx;
      const ny = ctx.self.y + dy;
      if (!ctx.isWalkable(nx, ny) || ctx.isBlockedByActor(nx, ny)) continue;
      const d = manhattan({ x: nx, y: ny }, ctx.player);
      if (d < bestDist) {
        bestDist = d;
        bestMove = { dx, dy };
      }
    }
    if (bestMove) return { kind: "move", dx: bestMove.dx, dy: bestMove.dy };
  }
  return decideGoblin(ctx);
};

export const decideFenghuang = (ctx: AIContext): Action => decideGoblin(ctx);

export interface QilinAIContext extends AIContext {
  playerHasArtifact: boolean;
}

export const decideQilin = (ctx: QilinAIContext): Action => {
  if (ctx.playerHasArtifact) return { kind: "wait" };
  return decideGoblin(ctx);
};

export interface PixiuAIContext extends AIContext {
  specialCooldown: number;
}

export const PIXIU_SPECIAL_COOLDOWN = 4;

export const decidePixiu = (ctx: PixiuAIContext): Action => decideGoblin(ctx);

export interface NineTailFoxAIContext extends AIContext {
  specialCooldown: number;
  cloneSpawned: boolean;
  nearbyFree: (x: number, y: number) => Vec2 | null;
}

export const NINE_TAIL_FOX_SPECIAL_COOLDOWN = 5;

export const decideNineTailFox = (ctx: NineTailFoxAIContext): Action => {
  if (!ctx.cloneSpawned && ctx.specialCooldown === 0) {
    return { kind: "spawn_clones" };
  }
  return decideGoblin(ctx);
};

export const decideNineHeadBird = (ctx: AIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  if (dist <= ctx.sightRange && dist <= 2) {
    return { kind: "eight_dir" };
  }
  return decideGoblin(ctx);
};

// ── china bosses ──────────────────────────────────────────────────────────────

export interface JiangshiAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  playerInLight: boolean;
  selfInLight: boolean;
}

export const JIANGSHI_SPECIAL_COOLDOWN = 3;

export const decideJiangshi = (ctx: JiangshiAIContext): Action => {
  if (ctx.selfInLight) return { kind: "wait" };
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;

  if (ctx.phase === 3 && cd0) {
    if (dist <= 5) return { kind: "blood_nova", radius: 4 };
    return { kind: "stiffness_field" };
  }
  if (ctx.phase >= 2 && cd0) {
    if (dist <= 5 && hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)) {
      return { kind: "blood_missile", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    return { kind: "summon_jiangshi_action" };
  }
  if (cd0) {
    if (isAdjacent(ctx.self, ctx.player)) return { kind: "qi_drain" };
    if (dist > 1 && dist <= ctx.sightRange) {
      return { kind: "hop_combo", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGhost(ctx);
};

export interface KunAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
}

export const KUN_SPECIAL_COOLDOWN = 4;

export const decideKun = (ctx: KunAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;
  const dx = Math.sign(ctx.player.x - ctx.self.x);
  const dy = Math.sign(ctx.player.y - ctx.self.y);
  const dir = Math.abs(dx) >= Math.abs(dy)
    ? { x: dx === 0 ? 1 : dx, y: 0 }
    : { x: 0, y: dy === 0 ? 1 : dy };

  if (ctx.phase === 3 && cd0) {
    if (dist <= 4) return { kind: "abyssal_pull" };
    return { kind: "tidal_apocalypse" };
  }
  if (ctx.phase >= 2 && cd0) {
    return { kind: "tsunami", dir };
  }
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (cd0) {
    const roll = dist % 3;
    if (roll === 0) return { kind: "tidal_pressure", radius: 3 };
    if (roll === 1) return { kind: "wave", dir };
    return { kind: "deep_current", dir };
  }
  return decideGoblin(ctx);
};

export interface SunWukongAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  hp: number;
  maxHp: number;
  nearbyFree: (x: number, y: number) => Vec2 | null;
  teleportTarget: () => Vec2 | null;
}

export const SUN_WUKONG_SPECIAL_COOLDOWN = 4;

export const decideSunWukong = (ctx: SunWukongAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const cd0 = ctx.specialCooldown === 0;
  const dir = { x: Math.sign(ctx.player.x - ctx.self.x), y: Math.sign(ctx.player.y - ctx.self.y) };

  if (ctx.phase === 3 && cd0) {
    if (dist >= 2) return { kind: "havoc" };
    return { kind: "golden_staff_slam", radius: 4 };
  }

  if (ctx.phase === 2) {
    if (cd0) {
      if (dist > 3) {
        const pos = ctx.teleportTarget();
        if (pos) return { kind: "teleport", pos };
      }
      if (dist >= 2 && dist <= 6) {
        return { kind: "staff_extend", dir };
      }
      return { kind: "clone_72" };
    }
  }

  if (ctx.phase === 1) {
    if (cd0) {
      if (isAdjacent(ctx.self, ctx.player)) return { kind: "staff_spin" };
      return { kind: "cloud_step" };
    }
    if (isAdjacent(ctx.self, ctx.player)) {
      return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    if (cd0) {
      const pos = ctx.nearbyFree(ctx.self.x, ctx.self.y);
      if (pos) return { kind: "summon", pos, enemyKind: "goblin" };
    }
  }

  return decideGoblin(ctx);
};
