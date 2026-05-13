import { describe, expect, it } from "vitest";
import { generateRoomFloor, doorPositions } from "../../world/RoomFloorGenerator";
import { Tile } from "../../world/Tile";

describe("generateRoomFloor", () => {
  it("gera uma sala unica centralizada com quatro portas", () => {
    const floor = generateRoomFloor({ width: 80, height: 50, kind: "combat", doors: true });
    expect(floor.rooms).toHaveLength(1);
    expect(floor.entrance).toEqual({ x: 40, y: 25 });
    const doors = doorPositions(floor.rooms[0]!);
    expect(floor.getTile(doors.north.x, doors.north.y)).toBe(Tile.DOOR);
    expect(floor.getTile(doors.east.x, doors.east.y)).toBe(Tile.DOOR);
    expect(floor.getTile(doors.south.x, doors.south.y)).toBe(Tile.DOOR);
    expect(floor.getTile(doors.west.x, doors.west.y)).toBe(Tile.DOOR);
  });

  it("gera sala de saida com Tile.EXIT separado da entrada", () => {
    const floor = generateRoomFloor({ width: 80, height: 50, kind: "exit", doors: false });
    expect(floor.getTile(floor.exit.x, floor.exit.y)).toBe(Tile.EXIT);
    expect(floor.exit).not.toEqual(floor.entrance);
  });
});
