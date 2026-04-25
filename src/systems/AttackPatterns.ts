import type { Vec2 } from "../utils/math";
import type { EnemyKind } from "../entities/Enemy";

export const buildAttackTiles = (
  enemyKind: EnemyKind,
  enemyPos: Vec2,
  primary: Vec2,
  lastPlayerDir: Vec2 | null,
): ReadonlyArray<Vec2> => {
  switch (enemyKind) {
    case "goblin": {
      if (!lastPlayerDir) return [primary];
      return [{ x: primary.x + lastPlayerDir.x, y: primary.y + lastPlayerDir.y }];
    }
    case "orc": {
      const ax = Math.abs(primary.x - enemyPos.x);
      const ay = Math.abs(primary.y - enemyPos.y);
      return ax >= ay
        ? [{ x: primary.x, y: primary.y - 1 }, primary, { x: primary.x, y: primary.y + 1 }]
        : [{ x: primary.x - 1, y: primary.y }, primary, { x: primary.x + 1, y: primary.y }];
    }
    case "troll": {
      const tiles: Vec2[] = [];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if (dx !== 0 || dy !== 0)
            tiles.push({ x: enemyPos.x + dx, y: enemyPos.y + dy });
      return tiles;
    }
    default:
      return [primary];
  }
};
