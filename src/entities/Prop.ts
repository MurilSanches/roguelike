import type { Vec2 } from "../utils/math";

export type PropKind = "box" | "trap" | "torch" | "fountain" | "merchant" | "merchant_tent" | "bone_wall" | "portal";

export interface Prop {
  readonly pos: Vec2;
  readonly kind: PropKind;
  alive: boolean;
  ttl?: number;
}

export const TRAP_DAMAGE = 4;

export const makeProp = (x: number, y: number, kind: PropKind, ttl?: number): Prop => ({
  pos: { x, y },
  kind,
  alive: true,
  ...(ttl !== undefined ? { ttl } : {}),
});
