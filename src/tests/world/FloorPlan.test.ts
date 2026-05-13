import { describe, expect, it } from "vitest";
import {
  advanceFloorPlan,
  createFloorPlan,
  getCurrentRoom,
  type DoorDir,
} from "../../world/FloorPlan";

const walk = (seed: number, depth: number, dirs: DoorDir[], forceBossFloor = false) => {
  const plan = createFloorPlan({ seed, depth, forceBossFloor });
  for (const dir of dirs) advanceFloorPlan(plan, dir);
  return plan;
};

describe("FloorPlan", () => {
  it("gera o mesmo plano para mesma seed, depth e escolhas", () => {
    const dirs: DoorDir[] = ["north", "east", "south", "west", "north", "north"];
    expect(walk(123, 5, dirs, true)).toEqual(walk(123, 5, dirs, true));
  });

  it("mantem uma sala atual e avanca pela porta escolhida", () => {
    const plan = createFloorPlan({ seed: 7, depth: 1 });
    expect(getCurrentRoom(plan).ordinal).toBe(1);
    advanceFloorPlan(plan, "east");
    expect(getCurrentRoom(plan).ordinal).toBe(2);
    expect(getCurrentRoom(plan).graphPos).toEqual({ x: 1, y: 0 });
  });

  it("forca fonte, boss e saida em andar de boss", () => {
    const plan = createFloorPlan({ seed: 99, depth: 5, forceBossFloor: true });
    while (getCurrentRoom(plan).ordinal < plan.targetRoomCount) {
      advanceFloorPlan(plan, "north");
    }
    expect(plan.rooms[`room_${plan.fountainOrdinal}`]!.kind).toBe("fountain");
    expect(plan.bossOrdinal).toBeDefined();
    expect(plan.rooms[`room_${plan.bossOrdinal}`]!.kind).toBe("boss");
    expect(getCurrentRoom(plan).kind).toBe("exit");
  });

  it("forca fonte antes da saida em andar comum", () => {
    const plan = createFloorPlan({ seed: 42, depth: 3, forceBossFloor: false });
    while (getCurrentRoom(plan).ordinal < plan.targetRoomCount) {
      advanceFloorPlan(plan, "west");
    }
    expect(plan.bossOrdinal).toBeUndefined();
    expect(plan.rooms[`room_${plan.fountainOrdinal}`]!.kind).toBe("fountain");
    expect(getCurrentRoom(plan).kind).toBe("exit");
  });
});
