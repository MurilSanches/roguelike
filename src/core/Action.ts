import type { Vec2 } from "../utils/math";
import type { EnemyKind } from "../entities/Enemy";

export type Action =
  | { kind: "wait" }
  | { kind: "move"; dx: number; dy: number }
  | { kind: "attack"; target: Vec2 }
  | { kind: "summon"; pos: Vec2; enemyKind?: EnemyKind }
  | { kind: "aoe"; radius: number }
  | { kind: "spread" }
  | { kind: "curse"; radius: number }
  | { kind: "breath"; target: Vec2 }
  | { kind: "charge"; target: Vec2 }
  | { kind: "teleport"; pos: Vec2 }
  | { kind: "tail_sweep"; target: Vec2 }
  | { kind: "bone_barrier" }
  | { kind: "hex" }
  | { kind: "scythe"; target: Vec2 }
  | { kind: "revive"; pos: Vec2; enemyKind: EnemyKind }
  | { kind: "rush"; target: Vec2 }
  | { kind: "radial" }
  | { kind: "haunt"; radius: number }
  | { kind: "eight_dir" }                      // nine_head_bird: 8-dir telegraphed
  | { kind: "spawn_clones" }                   // nine_tail_fox: summon 2 fake clones
  | { kind: "charge_dark"; target: Vec2 }      // nian: charge 3 tiles when dark
  | { kind: "jump_attack"; target: Vec2 }      // jiangshi: leap 3 tiles
  | { kind: "wave"; dir: Vec2 }                // kun: line wave attack
  | { kind: "transform" };                     // sun_wukong: copy player stats 3 turns

export const ACTION_WAIT: Action = { kind: "wait" };
