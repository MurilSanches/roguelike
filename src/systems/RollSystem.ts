import type { Vec2 } from "../utils/math";

export interface RollContext {
  origin: Vec2;
  dir: Vec2;
  distance: number;
  isWalkable: (x: number, y: number) => boolean;
  blocksLanding: (x: number, y: number) => boolean;
  blocksPath?: (x: number, y: number) => boolean;
}

export const computeRollDestination = (ctx: RollContext): Vec2 | null => {
  if (ctx.dir.x === 0 && ctx.dir.y === 0) return null;

  for (let step = 1; step <= ctx.distance; step++) {
    const x = ctx.origin.x + ctx.dir.x * step;
    const y = ctx.origin.y + ctx.dir.y * step;
    if (!ctx.isWalkable(x, y)) return null;
    if (ctx.blocksPath?.(x, y)) return null;
  }

  const dest = {
    x: ctx.origin.x + ctx.dir.x * ctx.distance,
    y: ctx.origin.y + ctx.dir.y * ctx.distance,
  };
  if (ctx.blocksLanding(dest.x, dest.y)) return null;
  return dest;
};
