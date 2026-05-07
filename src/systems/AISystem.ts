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
  allyPositions?: readonly Vec2[];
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
  phylacterySpawned: boolean;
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
    return { kind: "breath", target: { x: ctx.player.x, y: ctx.player.y } };
  }
  return decideGoblin(ctx);
};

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

/** Necromancer — revives nearby corpse; else curse_hex at dist<=4; else approaches. */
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
    // Phase 3: frenzy > sacrifice > double_strike > mine_field > summon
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

/** Jiangshi — 3 phases; freezes in bright light. */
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

/** Kun — 3-phase boss: waves → tidal attacks → apocalypse tier. */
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

/** Sun Wukong — 3-phase boss: summon+spin(1), clones+extend(2), havoc+golden_slam(3). */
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

// ── fase 2: behavioral uniqueness ────────────────────────────────────────────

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

export interface GhostBehaviorAIContext extends AIContext { specialCooldown: number }
export const GHOST_WAIL_COOLDOWN = 5;

export const decideGhostBehavior = (ctx: GhostBehaviorAIContext): Action => {
  const dist = manhattan(ctx.self, ctx.player);
  if (ctx.specialCooldown === 0 && dist <= 3) {
    return { kind: "wail", radius: 2 };
  }
  return decideGhost(ctx);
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

  // If BFS step is occupied by an ally, try adjacent alternatives closer to player
  if (ctx.allyPositions?.some(a => a.x === step.x && a.y === step.y)) {
    const sorted = DIRS.slice().sort((a, b) =>
      manhattan({ x: ctx.self.x + a[0]!, y: ctx.self.y + a[1]! }, ctx.player) -
      manhattan({ x: ctx.self.x + b[0]!, y: ctx.self.y + b[1]! }, ctx.player),
    );
    for (const [dx, dy] of sorted) {
      const nx = ctx.self.x + dx!;
      const ny = ctx.self.y + dy!;
      if (!ctx.isWalkable(nx, ny)) continue;
      if (ctx.isBlockedByActor(nx, ny)) continue;
      if (ctx.allyPositions?.some(a => a.x === nx && a.y === ny)) continue;
      return { kind: "move", dx, dy };
    }
  }

  return { kind: "move", dx: step.x - ctx.self.x, dy: step.y - ctx.self.y };
};
