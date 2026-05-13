import type { Vec2 } from "../utils/math";

export type PropKind =
  | "box" | "trap" | "torch" | "fountain" | "merchant" | "merchant_tent"
  | "bone_wall" | "portal" | "forge"
  | "cursed_altar" | "fleeing_merchant" | "blood_portal"
  | "captive_ally";

export interface Prop {
  readonly pos: Vec2;
  readonly kind: PropKind;
  alive: boolean;
  ttl?: number;
  actionsLeft?: number;
}

export const TRAP_DAMAGE = 4;

export const makeProp = (x: number, y: number, kind: PropKind, ttl?: number, actionsLeft?: number): Prop => ({
  pos: { x, y },
  kind,
  alive: true,
  ...(ttl         !== undefined ? { ttl }         : {}),
  ...(actionsLeft !== undefined ? { actionsLeft } : {}),
});
