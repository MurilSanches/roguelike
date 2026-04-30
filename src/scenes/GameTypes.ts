import * as Phaser from "phaser";
import type { Enemy } from "../entities/Enemy";

export interface PendingAttack {
  attacker: Enemy;
  targetTiles: ReadonlyArray<{ x: number; y: number }>;
  elapsed: number;
  duration: number;
  isRanged: boolean;
  kind?: "breath" | "spread" | "curse" | "charge" | "dragon_fire" | "tail_sweep" | "scythe" | "rush" | "radial" | "haunt";
}

export interface Projectile {
  attacker: Enemy;
  targetTile: { x: number; y: number };
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  elapsed: number;
  duration: number;
  go: Phaser.GameObjects.Rectangle;
}

export interface BurningTile {
  x: number;
  y: number;
  remaining: number;
  tick: number;
  go: Phaser.GameObjects.Rectangle;
}
