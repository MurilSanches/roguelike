import * as Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import type { FloorTheme } from "../config/floorTheme";
import type { Enemy } from "../entities/Enemy";
import type { Player } from "../entities/Player";
import type { Floor } from "../world/Floor";
import type { FloorPlan } from "../world/FloorPlan";
import { Tile } from "../world/Tile";
import { VIS, type VisibilityMap } from "../world/Visibility";

export interface RoomMarker { x: number; y: number; color: number }

export function drawMapOverlay(
  gfx: Phaser.GameObjects.Graphics,
  floor: Floor,
  enemies: Enemy[],
  player: Player,
  theme?: FloorTheme,
  roomMarkers?: ReadonlyArray<RoomMarker>,
): void {
  const TILE_PX = 8;
  const mapW = floor.width * TILE_PX;
  const mapH = floor.height * TILE_PX;
  const offX = Math.floor((GAME_WIDTH  - mapW) / 2);
  const offY = Math.floor((GAME_HEIGHT - mapH) / 2);

  const wallColor  = theme?.wallFill  ?? 0x2a2a2a;
  const floorColor = theme?.floorFill ?? 0x666666;

  gfx.clear();
  gfx.fillStyle(0x000000, 0.88);
  gfx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  gfx.lineStyle(1, theme?.wallBorder ?? 0x555555, 1);
  gfx.strokeRect(offX - 1, offY - 1, mapW + 2, mapH + 2);

  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      const tile = floor.getTile(tx, ty);
      if (tile === Tile.WALL) {
        gfx.fillStyle(wallColor, 1);
      } else if (tile === Tile.EXIT) {
        gfx.fillStyle(0xf0c864, 1);
      } else if (tile === Tile.DOOR) {
        gfx.fillStyle(0xc88a35, 1);
      } else {
        gfx.fillStyle(floorColor, 1);
      }
      gfx.fillRect(offX + tx * TILE_PX, offY + ty * TILE_PX, TILE_PX, TILE_PX);
    }
  }

  for (const enemy of enemies) {
    if (enemy.isDead) continue;
    gfx.fillStyle(0xe03c3c, 1);
    gfx.fillRect(offX + enemy.gridPos.x * TILE_PX + 2, offY + enemy.gridPos.y * TILE_PX + 2, 4, 4);
  }

  if (roomMarkers) {
    for (const m of roomMarkers) {
      gfx.fillStyle(m.color, 1);
      gfx.fillRect(offX + m.x * TILE_PX - 2, offY + m.y * TILE_PX - 2, 6, 6);
    }
  }

  gfx.fillStyle(0x4ea1ff, 1);
  gfx.fillRect(offX + player.gridPos.x * TILE_PX + 1, offY + player.gridPos.y * TILE_PX + 1, 6, 6);
}

export function drawMiniMap(
  gfx: Phaser.GameObjects.Graphics,
  floor: Floor,
  enemies: Enemy[],
  player: Player,
  visibility: VisibilityMap,
  exitRevealed: boolean,
  revealAllEnemies = false,
): void {
  const TILE_PX = 2;
  const mapW = floor.width * TILE_PX;
  const mapH = floor.height * TILE_PX;
  const offX = GAME_WIDTH - mapW - 10;
  const offY = GAME_HEIGHT - mapH - 10;

  gfx.clear();
  gfx.fillStyle(0x000000, 0.62);
  gfx.fillRect(offX - 3, offY - 3, mapW + 6, mapH + 6);
  gfx.lineStyle(1, 0x444444, 0.9);
  gfx.strokeRect(offX - 3, offY - 3, mapW + 6, mapH + 6);

  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      const tile = floor.getTile(tx, ty);
      if (tile === Tile.WALL) continue;
      const vis = visibility.get(tx, ty);
      if (vis === VIS.HIDDEN) continue;
      const color = tile === Tile.EXIT && exitRevealed
        ? 0xf0c864
        : tile === Tile.DOOR
          ? 0xc88a35
          : vis === VIS.VISIBLE ? 0x777777 : 0x333333;
      gfx.fillStyle(color, 1);
      gfx.fillRect(offX + tx * TILE_PX, offY + ty * TILE_PX, TILE_PX, TILE_PX);
    }
  }

  for (const enemy of enemies) {
    if (enemy.isDead) continue;
    if (!revealAllEnemies && visibility.get(enemy.gridPos.x, enemy.gridPos.y) !== VIS.VISIBLE) continue;
    gfx.fillStyle(0xe03c3c, 1);
    gfx.fillRect(offX + enemy.gridPos.x * TILE_PX, offY + enemy.gridPos.y * TILE_PX, TILE_PX + 1, TILE_PX + 1);
  }

  gfx.fillStyle(0x4ea1ff, 1);
  gfx.fillRect(
    offX + player.gridPos.x * TILE_PX - 1,
    offY + player.gridPos.y * TILE_PX - 1,
    TILE_PX + 2,
    TILE_PX + 2,
  );
}

export function drawFloorPlanOverlay(
  gfx: Phaser.GameObjects.Graphics,
  plan: FloorPlan,
  theme?: FloorTheme,
): void {
  gfx.clear();
  gfx.fillStyle(0x000000, 0.88);
  gfx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  const rooms = plan.path.map(id => plan.rooms[id]!).filter(Boolean);
  if (rooms.length === 0) return;

  const minX = Math.min(...rooms.map(r => r.graphPos.x));
  const maxX = Math.max(...rooms.map(r => r.graphPos.x));
  const minY = Math.min(...rooms.map(r => r.graphPos.y));
  const maxY = Math.max(...rooms.map(r => r.graphPos.y));
  const spanX = Math.max(1, maxX - minX + 1);
  const spanY = Math.max(1, maxY - minY + 1);
  const step = Math.min(48, Math.max(28, Math.floor(Math.min(GAME_WIDTH / (spanX + 2), GAME_HEIGHT / (spanY + 2)))));
  const offX = Math.floor(GAME_WIDTH / 2 - ((minX + maxX) * step) / 2);
  const offY = Math.floor(GAME_HEIGHT / 2 - ((minY + maxY) * step) / 2);

  gfx.lineStyle(3, theme?.wallBorder ?? 0x555555, 0.75);
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1]!;
    const b = rooms[i]!;
    gfx.lineBetween(
      offX + a.graphPos.x * step,
      offY + a.graphPos.y * step,
      offX + b.graphPos.x * step,
      offY + b.graphPos.y * step,
    );
  }

  for (const room of rooms) {
    const x = offX + room.graphPos.x * step;
    const y = offY + room.graphPos.y * step;
    const isCurrent = room.id === plan.currentRoomId;
    const color = roomColor(room.kind);
    gfx.fillStyle(color, isCurrent ? 1 : 0.78);
    gfx.fillCircle(x, y, isCurrent ? 10 : 8);
    gfx.lineStyle(isCurrent ? 3 : 1, isCurrent ? 0x4ea1ff : 0x111111, 1);
    gfx.strokeCircle(x, y, isCurrent ? 11 : 8);
  }
}

const roomColor = (kind: FloorPlan["rooms"][string]["kind"]): number => {
  switch (kind) {
    case "start": return 0x4ea1ff;
    case "combat": return 0xe03c3c;
    case "elite": return 0xff6600;
    case "treasure": return 0xf0c864;
    case "npc": return 0x88ddff;
    case "merchant": return 0xf0c040;
    case "forge": return 0xff8800;
    case "altar": return 0xaa2244;
    case "fountain": return 0x44aaff;
    case "boss": return 0xcc44ff;
    case "exit": return 0xf0c864;
  }
};
