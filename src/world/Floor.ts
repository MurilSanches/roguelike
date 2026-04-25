import type { Vec2 } from "../utils/math";
import type { Room } from "./Room";
import { Tile, type TileType, isTileWalkable } from "./Tile";

export interface FloorInit {
  width: number;
  height: number;
  tiles: Uint8Array;
  rooms: readonly Room[];
  entrance: Vec2;
  exit: Vec2;
}

export class Floor {
  readonly width: number;
  readonly height: number;
  readonly rooms: readonly Room[];
  readonly entrance: Vec2;
  readonly exit: Vec2;
  private readonly tiles: Uint8Array;

  constructor(init: FloorInit) {
    if (init.tiles.length !== init.width * init.height) {
      throw new Error(
        `Floor tiles length ${init.tiles.length} does not match ${init.width}x${init.height}`,
      );
    }
    this.width = init.width;
    this.height = init.height;
    this.tiles = init.tiles;
    this.rooms = init.rooms;
    this.entrance = init.entrance;
    this.exit = init.exit;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  getTile(x: number, y: number): TileType {
    if (!this.inBounds(x, y)) return Tile.WALL;
    return this.tiles[y * this.width + x] as TileType;
  }

  setTile(x: number, y: number, t: TileType): void {
    if (!this.inBounds(x, y)) return;
    this.tiles[y * this.width + x] = t;
  }

  isWalkable(x: number, y: number): boolean {
    return isTileWalkable(this.getTile(x, y));
  }
}
