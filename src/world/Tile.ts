export const Tile = {
  WALL: 0,
  FLOOR: 1,
  EXIT: 2,
  DOOR: 3,
} as const;

export type TileType = (typeof Tile)[keyof typeof Tile];

export const isTileWalkable = (t: TileType): boolean => t !== Tile.WALL;
