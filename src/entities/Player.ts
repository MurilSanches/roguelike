import type { Action } from "../core/Action";
import { lerp } from "../utils/math";
import { Actor } from "./Actor";
import type { Stats } from "./Stats";

export const PLAYER_TURN_COOLDOWN = 0.22;
const LERP_SPEED = 16;
const TRANSIT_THRESHOLD = 0.05;

export interface Direction {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

export interface DirectionProvider {
  peekDirection(): Direction | null;
}

export const defaultPlayerStats = (): Stats => ({
  hp: 20,
  maxHp: 20,
  attack: 4,
  defense: 1,
});

export class Player extends Actor {
  private readonly input: DirectionProvider;

  rollInvulnerableFor = 0;

  constructor(
    startX: number,
    startY: number,
    input: DirectionProvider,
    stats: Stats = defaultPlayerStats(),
  ) {
    super({ x: startX, y: startY }, stats);
    this.input = input;
  }

  update(dt: number): Action | null {
    if (this.cooldown > 0) this.cooldown -= dt;

    let action: Action | null = null;
    if (this.cooldown <= 0 && !this.isDead) {
      const dir = this.input.peekDirection();
      if (dir) action = { kind: "move", dx: dir.x, dy: dir.y };
    }

    const t = 1 - Math.exp(-LERP_SPEED * dt);
    this.renderPos.x = lerp(this.renderPos.x, this.gridPos.x, t);
    this.renderPos.y = lerp(this.renderPos.y, this.gridPos.y, t);
    if (this.inTransit) {
      const dx = Math.abs(this.renderPos.x - this.gridPos.x);
      const dy = Math.abs(this.renderPos.y - this.gridPos.y);
      if (dx + dy < TRANSIT_THRESHOLD) this.inTransit = false;
    }

    return action;
  }
}
