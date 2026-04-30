import type { Vec2 } from "../utils/math";
import { Entity } from "./Entity";
import type { Stats } from "./Stats";

export abstract class Actor extends Entity {
  readonly stats: Stats;

  constructor(pos: Vec2, stats: Stats) {
    super(pos);
    this.stats = stats;
  }

  get isDead(): boolean {
    return this.stats.hp <= 0;
  }

  commitMove(dx: number, dy: number): void {
    this.prevGridPos.x = this.gridPos.x;
    this.prevGridPos.y = this.gridPos.y;
    this.gridPos.x += dx;
    this.gridPos.y += dy;
    this.inTransit = true;
  }
}
