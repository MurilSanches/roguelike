import type { Vec2 } from "../utils/math";

export interface Room {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const roomCenter = (r: Room): Vec2 => ({
  x: Math.floor(r.x + r.w / 2),
  y: Math.floor(r.y + r.h / 2),
});

export const roomsOverlap = (a: Room, b: Room, margin = 0): boolean => {
  const aRight = a.x + a.w + margin;
  const bRight = b.x + b.w + margin;
  const aBottom = a.y + a.h + margin;
  const bBottom = b.y + b.h + margin;
  return !(aRight <= b.x || bRight <= a.x || aBottom <= b.y || bBottom <= a.y);
};

export const roomContains = (r: Room, x: number, y: number): boolean =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
