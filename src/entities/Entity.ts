import type { Vec2 } from "../utils/math";

export abstract class Entity {
  readonly gridPos: Vec2;
  readonly renderPos: Vec2;
  cooldown: number = 0;

  constructor(gridPos: Vec2) {
    this.gridPos = { ...gridPos };
    this.renderPos = { x: gridPos.x, y: gridPos.y };
  }

  abstract update(dt: number): unknown;
}
