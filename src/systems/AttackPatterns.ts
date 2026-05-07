import { bresenhamLine } from "../utils/grid";
import type { Vec2 } from "../utils/math";
import type { EnemyKind } from "../entities/Enemy";
import type { Room } from "../world/Room";
import type { Rng } from "../utils/rng";

export const buildAttackTiles = (
  enemyKind: EnemyKind,
  enemyPos: Vec2,
  primary: Vec2,
  lastPlayerDir: Vec2 | null,
): ReadonlyArray<Vec2> => {
  switch (enemyKind) {
    case "goblin": {
      if (!lastPlayerDir) return [primary];
      return [{ x: primary.x + lastPlayerDir.x, y: primary.y + lastPlayerDir.y }];
    }
    case "orc": {
      const ax = Math.abs(primary.x - enemyPos.x);
      const ay = Math.abs(primary.y - enemyPos.y);
      return ax >= ay
        ? [{ x: primary.x, y: primary.y - 1 }, primary, { x: primary.x, y: primary.y + 1 }]
        : [{ x: primary.x - 1, y: primary.y }, primary, { x: primary.x + 1, y: primary.y }];
    }
    case "troll": {
      const tiles: Vec2[] = [];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if (dx !== 0 || dy !== 0)
            tiles.push({ x: enemyPos.x + dx, y: enemyPos.y + dy });
      return tiles;
    }
    default:
      return [primary];
  }
};

export const buildBreathConeTiles = (
  from: Vec2,
  to: Vec2,
): Vec2[] => {
  const mainLine = bresenhamLine(from.x, from.y, to.x, to.y);
  const range = Math.max(mainLine.length, 1);
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  const rotate45CW  = (x: number, y: number): [number, number] => [x + y, y - x];
  const rotate45CCW = (x: number, y: number): [number, number] => [x - y, y + x];
  const norm = ([rx, ry]: [number, number]): [number, number] => [Math.sign(rx), Math.sign(ry)];
  const [ldx, ldy] = norm(rotate45CCW(dx, dy));
  const [rdx, rdy] = norm(rotate45CW(dx, dy));
  const leftLine  = bresenhamLine(from.x, from.y, from.x + ldx * range, from.y + ldy * range);
  const rightLine = bresenhamLine(from.x, from.y, from.x + rdx * range, from.y + rdy * range);
  const seen = new Set(mainLine.map(p => `${p.x},${p.y}`));
  const result: Vec2[] = [...mainLine];
  for (const p of [...leftLine, ...rightLine]) {
    const k = `${p.x},${p.y}`;
    if (!seen.has(k)) { seen.add(k); result.push(p); }
  }
  return result;
};

export const buildDragonChargeTiles = (
  enemyPos: Vec2,
  target: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const dx = Math.sign(target.x - enemyPos.x);
  const dy = Math.sign(target.y - enemyPos.y);
  if (dx === 0 && dy === 0) return [];
  const tiles: Vec2[] = [];
  for (let step = 1; step <= 8; step++) {
    const x = enemyPos.x + dx * step;
    const y = enemyPos.y + dy * step;
    if (!isWalkable(x, y)) break;
    tiles.push({ x, y });
    if (x === target.x && y === target.y) break;
  }
  return tiles;
};

export const buildTailSweepTiles = (
  enemyPos: Vec2,
  playerPos: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const pdx = Math.sign(playerPos.x - enemyPos.x);
  const pdy = Math.sign(playerPos.y - enemyPos.y);
  const tx = -pdy;
  const ty = pdx;
  const tiles: Vec2[] = [];
  for (const sign of [-1, 1] as const) {
    for (let step = 1; step <= 3; step++) {
      const x = enemyPos.x + tx * sign * step;
      const y = enemyPos.y + ty * sign * step;
      if (!isWalkable(x, y)) break;
      tiles.push({ x, y });
    }
  }
  return tiles;
};

export const buildScytheTiles = (
  enemyPos: Vec2,
  target: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const ex = enemyPos.x;
  const ey = enemyPos.y;
  const dx = Math.sign(target.x - ex);
  const dy = Math.sign(target.y - ey);
  const tiles: Vec2[] = [];
  for (let step = 1; step <= 3; step++) {
    const tx = ex + dx * step;
    const ty = ey + dy * step;
    if (!isWalkable(tx, ty)) break;
    tiles.push({ x: tx, y: ty });
  }
  const hook1 = { x: ex + dx, y: ey };
  const hook2 = { x: ex, y: ey + dy };
  if (isWalkable(hook1.x, hook1.y)) tiles.push(hook1);
  if (isWalkable(hook2.x, hook2.y)) tiles.push(hook2);
  return tiles;
};

export const buildRushTiles = (
  enemyPos: Vec2,
  target: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const dx = Math.sign(target.x - enemyPos.x);
  const dy = Math.sign(target.y - enemyPos.y);
  if (dx === 0 && dy === 0) return [];
  const tiles: Vec2[] = [];
  for (let step = 1; step <= 4; step++) {
    const x = enemyPos.x + dx * step;
    const y = enemyPos.y + dy * step;
    if (!isWalkable(x, y)) break;
    tiles.push({ x, y });
    if (x === target.x && y === target.y) break;
  }
  return tiles;
};

export const buildRadialTiles = (
  enemyPos: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const x = enemyPos.x + dx;
      const y = enemyPos.y + dy;
      if (isWalkable(x, y)) tiles.push({ x, y });
    }
  }
  return tiles;
};

export const buildHauntTiles = (
  playerPos: Vec2,
  radius: number,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > radius) continue;
      const x = playerPos.x + dx;
      const y = playerPos.y + dy;
      if (isWalkable(x, y)) tiles.push({ x, y });
    }
  }
  return tiles;
};

export const buildNianChargeTiles = (
  enemyPos: Vec2,
  target: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const dx = Math.sign(target.x - enemyPos.x);
  const dy = Math.sign(target.y - enemyPos.y);
  if (dx === 0 && dy === 0) return [];
  const tiles: Vec2[] = [];
  for (let step = 1; step <= 3; step++) {
    const x = enemyPos.x + dx * step;
    const y = enemyPos.y + dy * step;
    if (!isWalkable(x, y)) break;
    tiles.push({ x, y });
    if (x === target.x && y === target.y) break;
  }
  return tiles;
};

export const buildJiangshiJumpTiles = (
  enemyPos: Vec2,
  target: Vec2,
  inBounds: (x: number, y: number) => boolean,
): Vec2[] => {
  const dx = Math.sign(target.x - enemyPos.x);
  const dy = Math.sign(target.y - enemyPos.y);
  if (dx === 0 && dy === 0) return [];
  const tiles: Vec2[] = [];
  for (let step = 1; step <= 3; step++) {
    const x = enemyPos.x + dx * step;
    const y = enemyPos.y + dy * step;
    tiles.push({ x, y });
    if (x === target.x && y === target.y) break;
  }
  return tiles.filter(t => inBounds(t.x, t.y));
};

export const buildWaveTiles = (
  enemyPos: Vec2,
  dir: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  for (let step = 1; step <= 8; step++) {
    const x = enemyPos.x + dir.x * step;
    const y = enemyPos.y + dir.y * step;
    if (!isWalkable(x, y)) break;
    tiles.push({ x, y });
  }
  return tiles;
};

// ── fase 2: behavioral uniqueness builders ───────────────────────────────────

export const buildDashAttackTiles = (
  pos: Vec2,
  target: Vec2,
  dist: number,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const dx = Math.sign(target.x - pos.x);
  const dy = Math.sign(target.y - pos.y);
  if (dx === 0 && dy === 0) return [target];
  const tiles: Vec2[] = [];
  for (let step = 1; step <= dist; step++) {
    const x = pos.x + dx * step;
    const y = pos.y + dy * step;
    if (!isWalkable(x, y)) break;
    tiles.push({ x, y });
    if (x === target.x && y === target.y) break;
  }
  return tiles;
};

export const buildKnockbackSlamTiles = (target: Vec2): Vec2[] => [target];

export const buildGroundStompTiles = (
  pos: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const x = pos.x + dx;
      const y = pos.y + dy;
      if (isWalkable(x, y)) tiles.push({ x, y });
    }
  }
  return tiles;
};

export const buildBoneSpearTiles = (
  pos: Vec2,
  dir: Vec2,
  len: number,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  for (let step = 1; step <= len; step++) {
    const x = pos.x + dir.x * step;
    const y = pos.y + dir.y * step;
    if (!isWalkable(x, y)) break;
    tiles.push({ x, y });
  }
  return tiles;
};

export const buildWailTiles = (
  pos: Vec2,
  radius: number,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > radius) continue;
      const x = pos.x + dx;
      const y = pos.y + dy;
      if (isWalkable(x, y)) tiles.push({ x, y });
    }
  }
  return tiles;
};

export const buildSuppressionTiles = (
  pos: Vec2,
  target: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const dx = Math.sign(target.x - pos.x);
  const dy = Math.sign(target.y - pos.y);
  if (dx === 0 && dy === 0) return [];
  const tiles: Vec2[] = [];
  for (let step = 1; step <= 5; step++) {
    const x = pos.x + dx * step;
    const y = pos.y + dy * step;
    if (!isWalkable(x, y)) break;
    tiles.push({ x, y });
    if (x === target.x && y === target.y) break;
  }
  return tiles;
};

// ── fase 2B: new builders ────────────────────────────────────────────────────

/** Frontal arc: main line + 45-degree rotated lines of same length. */
export const buildArcTiles = (
  pos: Vec2,
  dir: Vec2,
  width: number,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const len = width + 1;
  const seen = new Set<string>();
  const result: Vec2[] = [];
  const addLine = (dx: number, dy: number) => {
    for (let step = 1; step <= len; step++) {
      const x = pos.x + dx * step;
      const y = pos.y + dy * step;
      if (!isWalkable(x, y)) break;
      const k = `${x},${y}`;
      if (!seen.has(k)) { seen.add(k); result.push({ x, y }); }
    }
  };
  addLine(dir.x, dir.y);
  // 45-degree rotations
  addLine(dir.x + dir.y, dir.y - dir.x);   // rotate CCW 45°
  addLine(dir.x - dir.y, dir.y + dir.x);   // rotate CW 45°
  return result;
};

/** Line that bounces once off a wall. */
export const buildBounceLineTiles = (
  pos: Vec2,
  dir: Vec2,
  len: number,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  let cx = pos.x;
  let cy = pos.y;
  let dx = dir.x;
  let dy = dir.y;
  let bounced = false;
  for (let step = 0; step < len; step++) {
    const nx = cx + dx;
    const ny = cy + dy;
    if (!isWalkable(nx, ny)) {
      if (bounced) break;
      bounced = true;
      // Reflect: try reversing each axis
      if (isWalkable(cx - dx, cy + dy)) { dx = -dx; }
      else if (isWalkable(cx + dx, cy - dy)) { dy = -dy; }
      else break;
      continue;
    }
    tiles.push({ x: nx, y: ny });
    cx = nx;
    cy = ny;
  }
  return tiles;
};

/** N×N square centered on pos (radius=1 → 3×3). */
export const buildSquareTiles = (
  pos: Vec2,
  radius: number,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx === 0 && dy === 0) continue;
      const x = pos.x + dx;
      const y = pos.y + dy;
      if (isWalkable(x, y)) tiles.push({ x, y });
    }
  }
  return tiles;
};

/** Multiple parallel lines. */
export const buildParallelLinesTiles = (
  pos: Vec2,
  dir: Vec2,
  count: number,
  gap: number,
  len: number,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const perp = { x: -dir.y, y: dir.x };
  const seen = new Set<string>();
  const result: Vec2[] = [];
  const half = Math.floor(count / 2);
  for (let i = -half; i <= half; i++) {
    const ox = perp.x * i * (gap + 1);
    const oy = perp.y * i * (gap + 1);
    for (let step = 1; step <= len; step++) {
      const x = pos.x + ox + dir.x * step;
      const y = pos.y + oy + dir.y * step;
      if (!isWalkable(x, y)) break;
      const k = `${x},${y}`;
      if (!seen.has(k)) { seen.add(k); result.push({ x, y }); }
    }
  }
  return result;
};

/** Full room width in direction (tsunami). */
export const buildTsunamiTiles = (
  room: Room,
  dir: Vec2,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const tiles: Vec2[] = [];
  // Pick all tiles on the perpendicular axis covering full room width
  if (dir.x !== 0) {
    // Horizontal tsunami: scan full height of room
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) {
        if (isWalkable(x, y)) tiles.push({ x, y });
      }
    }
  } else {
    // Vertical tsunami: scan full width of room
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) {
        if (isWalkable(x, y)) tiles.push({ x, y });
      }
    }
  }
  return tiles;
};

/** Two separate non-adjacent target points (death coil). */
export const buildDeathCoilTiles = (t1: Vec2, t2: Vec2): Vec2[] => [t1, t2];

/** Random tiles within boss room (mine field). */
export const buildMineFieldTiles = (
  pos: Vec2,
  count: number,
  rng: Rng,
  room: Room,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const candidates: Vec2[] = [];
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      if (!isWalkable(x, y)) continue;
      if (Math.abs(x - pos.x) + Math.abs(y - pos.y) < 2) continue; // not adjacent to caster
      candidates.push({ x, y });
    }
  }
  const picked: Vec2[] = [];
  for (let i = 0; i < count && candidates.length > 0; i++) {
    const idx = rng.int(0, candidates.length);
    picked.push(candidates.splice(idx, 1)[0]!);
  }
  return picked;
};

/** Random percentage of room tiles (scatter). */
export const buildScatterTiles = (
  room: Room,
  coverage: number,
  rng: Rng,
  isWalkable: (x: number, y: number) => boolean,
): Vec2[] => {
  const candidates: Vec2[] = [];
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      if (isWalkable(x, y)) candidates.push({ x, y });
    }
  }
  const count = Math.floor(candidates.length * coverage);
  const result: Vec2[] = [];
  for (let i = 0; i < count && candidates.length > 0; i++) {
    const idx = rng.int(0, candidates.length);
    result.push(candidates.splice(idx, 1)[0]!);
  }
  return result;
};
