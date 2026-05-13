import type { Action } from "../../core/Action";
import { manhattan, type Vec2 } from "../../utils/math";

export interface AIContext {
  self: Vec2;
  player: Vec2;
  playerPrev?: Vec2;
  sightRange: number;
  isWalkable: (x: number, y: number) => boolean;
  isBlockedByActor: (x: number, y: number) => boolean;
  rangedRange?: number;
  allyPositions?: readonly Vec2[];
}

export const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

export const isAdjacent = (a: Vec2, b: Vec2): boolean => manhattan(a, b) === 1;

export const fleeStep = (ctx: AIContext): Action | null => {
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
