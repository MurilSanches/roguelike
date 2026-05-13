export type { CompanionKind } from "./CompanionConfig";
export { COMPANION_BASE, COMPANION_DISPLAY_NAME } from "./CompanionConfig";

import type { CompanionKind } from "./CompanionConfig";
import { COMPANION_BASE } from "./CompanionConfig";
import { manhattan } from "../utils/math";
import { hasLineOfSight } from "../systems/AISystem";

export interface CompanionState {
  kind: CompanionKind;
  hp: number;
  maxHp: number;
  attack: number;
  kills: number;
  x: number;
  y: number;
  cooldown: number;
}

export type CompanionAction =
  | { kind: "wait" }
  | { kind: "move"; dx: number; dy: number }
  | { kind: "attack"; tx: number; ty: number }
  | { kind: "heal" };

export interface EnemyRef {
  readonly x: number;
  readonly y: number;
  readonly hp: number;
  readonly dead: boolean;
}

export function createCompanion(kind: CompanionKind, x: number, y: number): CompanionState {
  const base = COMPANION_BASE[kind];
  return { kind, hp: base.hp, maxHp: base.hp, attack: base.attack, kills: 0, x, y, cooldown: base.cooldown };
}

export function decideSquire(
  companion: CompanionState,
  enemies: readonly EnemyRef[],
  isWalkable: (x: number, y: number) => boolean,
  isOccupied: (x: number, y: number) => boolean,
): CompanionAction {
  let nearest: EnemyRef | null = null;
  let nearestDist = Infinity;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = manhattan({ x: companion.x, y: companion.y }, { x: e.x, y: e.y });
    if (d < nearestDist) { nearestDist = d; nearest = e; }
  }
  if (!nearest) return { kind: "wait" };
  if (nearestDist === 1) return { kind: "attack", tx: nearest.x, ty: nearest.y };

  const dirs: { dx: number; dy: number }[] = [];
  const mx = Math.sign(nearest.x - companion.x);
  const my = Math.sign(nearest.y - companion.y);
  if (mx !== 0) dirs.push({ dx: mx, dy: 0 });
  if (my !== 0) dirs.push({ dx: 0, dy: my });
  if (mx !== 0) dirs.push({ dx: -mx, dy: 0 });
  if (my !== 0) dirs.push({ dx: 0, dy: -my });

  for (const { dx, dy } of dirs) {
    const nx = companion.x + dx;
    const ny = companion.y + dy;
    if (isWalkable(nx, ny) && !isOccupied(nx, ny)) return { kind: "move", dx, dy };
  }
  return { kind: "wait" };
}

/**
 * Decide ação do healer. Não verifica cooldown — responsabilidade do chamador.
 * Chamador deve invocar apenas quando companionState.cooldown <= 0.
 */
export function decideHealer(
  companion: CompanionState,
  playerHp: number,
  playerMaxHp: number,
  playerX: number,
  playerY: number,
): CompanionAction {
  const dist = manhattan({ x: companion.x, y: companion.y }, { x: playerX, y: playerY });
  return playerHp < playerMaxHp && dist <= 2 ? { kind: "heal" } : { kind: "wait" };
}

const ARCHER_RANGE = 5;

export function decideArcher(
  companion: CompanionState,
  enemies: readonly EnemyRef[],
  isWalkable: (x: number, y: number) => boolean,
): CompanionAction {
  let nearest: EnemyRef | null = null;
  let nearestDist = Infinity;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = manhattan({ x: companion.x, y: companion.y }, { x: e.x, y: e.y });
    if (d > ARCHER_RANGE) continue;
    if (!hasLineOfSight(companion.x, companion.y, e.x, e.y, isWalkable)) continue;
    if (d < nearestDist) { nearestDist = d; nearest = e; }
  }
  if (!nearest) return { kind: "wait" };
  return { kind: "attack", tx: nearest.x, ty: nearest.y };
}

export function onCompanionKill(companion: CompanionState): void {
  companion.kills++;
  if (companion.kills % 3 === 0) companion.attack++;
}
