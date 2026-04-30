import type { Action } from "../core/Action";
import { manhattan, type Vec2 } from "../utils/math";
import type { EnemyKind } from "../entities/Enemy";

export interface AIContext {
  self: Vec2;
  player: Vec2;
  playerPrev?: Vec2; // previous grid pos — ranged enemies aim here for dodge window
  sightRange: number;
  isWalkable: (x: number, y: number) => boolean;
  isBlockedByActor: (x: number, y: number) => boolean;
  rangedRange?: number;
}

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const isAdjacent = (a: Vec2, b: Vec2): boolean => manhattan(a, b) === 1;

const fleeStep = (ctx: AIContext): Action | null => {
  let best: Vec2 | null = null;
  let bestDist = manhattan(ctx.self, ctx.player);
  for (const [dx, dy] of DIRS) {
    const x = ctx.self.x + dx;
    const y = ctx.self.y + dy;
    if (!ctx.isWalkable(x, y) || ctx.isBlockedByActor(x, y)) continue;
    const dist = manhattan({ x, y }, ctx.player);
    if (dist > bestDist) {
      bestDist = dist;
      best = { x, y };
    }
  }
  return best ? { kind: "move", dx: best.x - ctx.self.x, dy: best.y - ctx.self.y } : null;
};

export const hasLineOfSight = (
  x0: number, y0: number,
  x1: number, y1: number,
  isWalkable: (x: number, y: number) => boolean,
): boolean => {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0, y = y0;

  for (;;) {
    if (x === x1 && y === y1) return true;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 <  dx) { err += dx; y += sy; }
    if (x === x1 && y === y1) return true;
    if (!isWalkable(x, y)) return false;
  }
};

const UNVISITED = -1;

interface BfsScratch {
  cameFrom: Int32Array;
  queue: Int32Array;
  width: number;
  originX: number;
  originY: number;
}

let scratch: BfsScratch | null = null;

const ensureScratch = (sightRange: number): BfsScratch => {
  const size = sightRange * 2 + 3;
  const cells = size * size;
  if (!scratch || scratch.width < size) {
    scratch = {
      cameFrom: new Int32Array(cells),
      queue: new Int32Array(cells),
      width: size,
      originX: 0,
      originY: 0,
    };
  }
  scratch.cameFrom.fill(UNVISITED);
  return scratch;
};

const bfsNextStep = (ctx: AIContext): Vec2 | null => {
  const { self, player, sightRange, isWalkable, isBlockedByActor } = ctx;
  if (manhattan(self, player) > sightRange) return null;
  if (self.x === player.x && self.y === player.y) return null;

  const s = ensureScratch(sightRange);
  const width = s.width;
  const half = (width - 1) >> 1;
  s.originX = self.x - half;
  s.originY = self.y - half;

  const toIdx = (x: number, y: number): number => {
    const lx = x - s.originX;
    const ly = y - s.originY;
    if (lx < 0 || ly < 0 || lx >= width || ly >= width) return -1;
    return ly * width + lx;
  };

  const startIdx = toIdx(self.x, self.y);
  const goalIdx = toIdx(player.x, player.y);
  if (startIdx < 0 || goalIdx < 0) return null;

  s.cameFrom[startIdx] = startIdx;
  s.queue[0] = startIdx;
  let head = 0;
  let tail = 1;
  let found = false;

  while (head < tail) {
    const cur = s.queue[head++]!;
    if (cur === goalIdx) {
      found = true;
      break;
    }
    const cx = (cur % width) + s.originX;
    const cy = Math.floor(cur / width) + s.originY;
    if (Math.abs(cx - self.x) + Math.abs(cy - self.y) >= sightRange) continue;

    for (let i = 0; i < DIRS.length; i++) {
      const dx = DIRS[i]![0];
      const dy = DIRS[i]![1];
      const nx = cx + dx;
      const ny = cy + dy;
      const nIdx = toIdx(nx, ny);
      if (nIdx < 0) continue;
      if (s.cameFrom[nIdx] !== UNVISITED) continue;
      if (!isWalkable(nx, ny)) continue;
      const isGoal = nIdx === goalIdx;
      if (!isGoal && isBlockedByActor(nx, ny)) continue;
      s.cameFrom[nIdx] = cur;
      s.queue[tail++] = nIdx;
    }
  }

  if (!found) return null;

  let curIdx = goalIdx;
  let prev = s.cameFrom[curIdx]!;
  while (prev !== startIdx && prev !== curIdx) {
    curIdx = prev;
    prev = s.cameFrom[curIdx]!;
  }
  if (prev === curIdx) return null;
  const x = (curIdx % width) + s.originX;
  const y = Math.floor(curIdx / width) + s.originY;
  return { x, y };
};

export interface LichAIContext extends AIContext {
  hp: number;
  maxHp: number;
  phase: number;
  specialCooldown: number;
  nearbyFree: (x: number, y: number) => Vec2 | null;
  teleportTarget: () => Vec2 | null;
}

export const LICH_SPECIAL_COOLDOWN = 3;
export const DRAGON_SPECIAL_COOLDOWN = 4;

export interface DragonAIContext extends AIContext {
  phase: number;
  specialCooldown: number;
}

export const decideDragon = (ctx: DragonAIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    if (ctx.phase >= 2 && ctx.specialCooldown === 0) {
      return { kind: "tail_sweep", target: { x: ctx.player.x, y: ctx.player.y } };
    }
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (ctx.specialCooldown === 0) {
    const dist = manhattan(ctx.self, ctx.player);
    if (
      dist <= ctx.sightRange &&
      hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)
    ) {
      if (ctx.phase >= 2 && dist > 2) {
        return { kind: "charge", target: { x: ctx.player.x, y: ctx.player.y } };
      }
      return { kind: "breath", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }
  return decideGoblin(ctx);
};

export const decideLich = (ctx: LichAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  const hasLos = hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable);

  if (ctx.phase === 1) {
    if (ctx.specialCooldown === 0) {
      if (dist <= 5 && hasLos) {
        return { kind: "spread" };
      }
      const pos = ctx.nearbyFree(ctx.self.x, ctx.self.y);
      if (pos) return { kind: "summon", pos };
      return { kind: "bone_barrier" };
    }
    if (dist <= ctx.sightRange) {
      const flee = fleeStep(ctx);
      if (flee) return flee;
    }
  }

  // Phase 2 special abilities
  if (ctx.phase >= 2 && ctx.specialCooldown === 0) {
    // Teleport when HP drops below 30%
    if (ctx.hp < ctx.maxHp * 0.3) {
      const pos = ctx.teleportTarget();
      if (pos) return { kind: "teleport", pos };
    }
    if (hasLos) {
      if (dist <= 3) return { kind: "hex" };
      if (dist <= 5) return { kind: "curse", radius: 5 };
    }
    const pos = ctx.nearbyFree(ctx.self.x, ctx.self.y);
    if (pos) return { kind: "summon", pos };
    return { kind: "aoe", radius: 3 };
  }
  if (ctx.phase >= 2 && dist <= ctx.sightRange) {
    const flee = fleeStep(ctx);
    if (flee) return flee;
  }
  return decideGoblin(ctx);
};

/** Ghost — ignores walls, moves directly toward player (diagonal ok). */
export const decideGhost = (ctx: AIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  const dx = Math.sign(ctx.player.x - ctx.self.x);
  const dy = Math.sign(ctx.player.y - ctx.self.y);
  if (dx === 0 && dy === 0) return { kind: "wait" };
  return { kind: "move", dx, dy };
};

/** Skeleton Reaper — scythe when player is diagonal, else BFS like goblin. */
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

export interface NecromancerAIContext extends AIContext {
  specialCooldown: number;
  nearbyCorpse: (x: number, y: number, range: number) => { x: number; y: number; kind: EnemyKind } | null;
}

export const NECROMANCER_SPECIAL_COOLDOWN = 4;

/** Necromancer — revives nearby corpse when cooldown ready, else approaches. */
export const decideNecromancer = (ctx: NecromancerAIContext): Action => {
  if (ctx.specialCooldown === 0) {
    const corpse = ctx.nearbyCorpse(ctx.self.x, ctx.self.y, ctx.sightRange);
    if (corpse) return { kind: "revive", pos: { x: corpse.x, y: corpse.y }, enemyKind: corpse.kind };
  }
  return decideGoblin(ctx);
};

export interface GoblinKingAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  nearbyFree: (x: number, y: number) => Vec2 | null;
}

export const GOBLIN_KING_SPECIAL_COOLDOWN = 3;

export const decideGoblinKing = (ctx: GoblinKingAIContext): Action => {
  if (ctx.specialCooldown === 0) {
    if (ctx.phase >= 2) {
      const dist = manhattan(ctx.self, ctx.player);
      if (dist > 1 && dist <= 5) {
        return { kind: "rush", target: { x: ctx.player.x, y: ctx.player.y } };
      }
    }
    const pos = ctx.nearbyFree(ctx.self.x, ctx.self.y);
    if (pos) return { kind: "summon", pos, enemyKind: "goblin" };
  }
  return decideGoblin(ctx);
};

export interface OrcKingAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
}

export const ORC_KING_SPECIAL_COOLDOWN = 3;

export const decideOrcKing = (ctx: OrcKingAIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    if (ctx.specialCooldown === 0) {
      return { kind: "aoe", radius: 2 };
    }
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (ctx.specialCooldown === 0) {
    const dist = manhattan(ctx.self, ctx.player);
    if (dist <= ctx.sightRange && dist > 1) {
      if (hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)) {
        if (ctx.phase >= 2 && dist > 3) {
          return { kind: "charge", target: { x: ctx.player.x, y: ctx.player.y } };
        }
        if (dist <= 4) return { kind: "aoe", radius: 2 };
      }
    }
  }
  return decideGoblin(ctx);
};

export interface TrollKingAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
}

export const TROLL_KING_SPECIAL_COOLDOWN = 3;

export const decideTrollKing = (ctx: TrollKingAIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    if (ctx.phase >= 2 && ctx.specialCooldown === 0) {
      return { kind: "radial" };
    }
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};

export interface GhostKingAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
}

export const GHOST_KING_SPECIAL_COOLDOWN = 3;

export const decideGhostKing = (ctx: GhostKingAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  if (ctx.specialCooldown === 0 && dist <= 4) {
    return { kind: "haunt", radius: 2 };
  }
  return decideGhost(ctx);
};

// ── China mythology enemies ──────────────────────────────────────────────────

export interface NianAIContext extends AIContext {
  specialCooldown: number;
  playerInLight: boolean;  // whether the player tile is brightly lit
  selfInLight: boolean;    // whether nian's own tile is brightly lit
}

export const NIAN_SPECIAL_COOLDOWN = 3;

/** Nian — flees lit tiles; charges player when both are in darkness. */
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

/** Long — moves in L-shape (knight-like) toward player; basic melee otherwise. */
export const decideLong = (ctx: AIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  const dist = manhattan(ctx.self, ctx.player);
  if (dist <= ctx.sightRange) {
    // Try knight moves (L-shape): 2+1 offsets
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

/** Fenghuang — fast melee attacker; resurrection handled in EnemyAI killEnemy. */
export const decideFenghuang = (ctx: AIContext): Action => decideGoblin(ctx);

export interface QilinAIContext extends AIContext {
  playerHasArtifact: boolean;
}

/** Qilin — invulnerable while player has artifact; standard melee otherwise. */
export const decideQilin = (ctx: QilinAIContext): Action => {
  if (ctx.playerHasArtifact) return { kind: "wait" };
  return decideGoblin(ctx);
};

export interface PixiuAIContext extends AIContext {
  specialCooldown: number;
}

export const PIXIU_SPECIAL_COOLDOWN = 4;

/** Pixiu — standard melee; consumable theft handled in EnemyAI performAttack hook. */
export const decidePixiu = (ctx: PixiuAIContext): Action => decideGoblin(ctx);

export interface NineTailFoxAIContext extends AIContext {
  specialCooldown: number;
  cloneSpawned: boolean;
  nearbyFree: (x: number, y: number) => Vec2 | null;
}

export const NINE_TAIL_FOX_SPECIAL_COOLDOWN = 5;

/** Nine-tail fox — spawns 2 fake clones on first action; basic melee thereafter. */
export const decideNineTailFox = (ctx: NineTailFoxAIContext): Action => {
  if (!ctx.cloneSpawned && ctx.specialCooldown === 0) {
    return { kind: "spawn_clones" };
  }
  return decideGoblin(ctx);
};

/** Nine-head bird — 8-dir telegraphed attack when player in range, else BFS. */
export const decideNineHeadBird = (ctx: AIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  if (dist <= ctx.sightRange && dist <= 2) {
    return { kind: "eight_dir" };
  }
  return decideGoblin(ctx);
};

// ── China bosses ──────────────────────────────────────────────────────────────

export interface JiangshiAIContext extends AIContext {
  specialCooldown: number;
  phase: number;
  playerInLight: boolean;
  selfInLight: boolean;
}

export const JIANGSHI_SPECIAL_COOLDOWN = 3;

/** Jiangshi — jumps 3 tiles toward player; freezes in bright light (invuln handled in EnemyAI). */
export const decideJiangshi = (ctx: JiangshiAIContext): Action => {
  if (ctx.selfInLight) return { kind: "wait" };
  const dist = manhattan(ctx.self, ctx.player);
  if (ctx.specialCooldown === 0 && dist > 1 && dist <= ctx.sightRange) {
    return { kind: "jump_attack", target: { x: ctx.player.x, y: ctx.player.y } };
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

/** Kun — fires line waves in cardinal directions; melee when adjacent. */
export const decideKun = (ctx: KunAIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (ctx.specialCooldown === 0) {
    const dx = Math.sign(ctx.player.x - ctx.self.x);
    const dy = Math.sign(ctx.player.y - ctx.self.y);
    const dir = Math.abs(dx) >= Math.abs(dy)
      ? { x: dx === 0 ? 1 : dx, y: 0 }
      : { x: 0, y: dy === 0 ? 1 : dy };
    return { kind: "wave", dir };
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

/** Sun Wukong — 3-phase: melee+summon(1), teleport+rush(2), transform(3). */
export const decideSunWukong = (ctx: SunWukongAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);

  if (ctx.phase === 1) {
    if (ctx.specialCooldown === 0) {
      const pos = ctx.nearbyFree(ctx.self.x, ctx.self.y);
      if (pos) return { kind: "summon", pos, enemyKind: "goblin" };
    }
    if (isAdjacent(ctx.self, ctx.player)) {
      return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }

  if (ctx.phase === 2) {
    if (ctx.specialCooldown === 0) {
      if (dist > 3) {
        const pos = ctx.teleportTarget();
        if (pos) return { kind: "teleport", pos };
      }
      return { kind: "rush", target: { x: ctx.player.x, y: ctx.player.y } };
    }
  }

  if (ctx.phase === 3 && ctx.specialCooldown === 0) {
    return { kind: "transform" };
  }

  return decideGoblin(ctx);
};

export const decideGoblin = (ctx: AIContext): Action => {
  if (isAdjacent(ctx.self, ctx.player)) {
    return { kind: "attack", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  if (ctx.rangedRange && ctx.rangedRange > 0) {
    const dist = manhattan(ctx.self, ctx.player);
    if (
      dist <= ctx.rangedRange &&
      hasLineOfSight(ctx.self.x, ctx.self.y, ctx.player.x, ctx.player.y, ctx.isWalkable)
    ) {
      const aimAt = ctx.playerPrev ?? ctx.player;
      return { kind: "attack", target: { x: aimAt.x, y: aimAt.y } };
    }
  }
  const step = bfsNextStep(ctx);
  if (!step) return { kind: "wait" };
  return { kind: "move", dx: step.x - ctx.self.x, dy: step.y - ctx.self.y };
};
