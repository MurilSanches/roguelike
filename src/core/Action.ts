import type { Vec2 } from "../utils/math";

export type Action =
  | { kind: "wait" }
  | { kind: "move"; dx: number; dy: number }
  | { kind: "attack"; target: Vec2 }
  | { kind: "summon"; pos: Vec2 }
  | { kind: "aoe"; radius: number }
  | { kind: "breath"; target: Vec2 }
  | { kind: "teleport"; pos: Vec2 };

export const ACTION_WAIT: Action = { kind: "wait" };
