import type { Vec2 } from "../utils/math";

export type PropKind = "box" | "trap" | "torch" | "fountain" | "merchant";

export interface Prop {
  readonly pos: Vec2;
  readonly kind: PropKind;
  alive: boolean;
}

export const TRAP_DAMAGE = 4;

export const makeProp = (x: number, y: number, kind: PropKind): Prop => ({
  pos: { x, y },
  kind,
  alive: true,
});
