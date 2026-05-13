import { describe, expect, it } from "vitest";
import {
  createCompanion,
  decideSquire,
  decideHealer,
  decideArcher,
  onCompanionKill,
  COMPANION_BASE,
  COMPANION_DISPLAY_NAME,
  type EnemyRef,
} from "../../entities/Companion";

const walkAll = () => true;
const noOccupy = () => false;

describe("createCompanion", () => {
  it("squire base stats correct", () => {
    const c = createCompanion("squire", 5, 5);
    expect(c.hp).toBe(COMPANION_BASE.squire.hp);
    expect(c.maxHp).toBe(COMPANION_BASE.squire.hp);
    expect(c.attack).toBe(COMPANION_BASE.squire.attack);
    expect(c.kills).toBe(0);
    expect(c.x).toBe(5);
    expect(c.y).toBe(5);
    expect(c.cooldown).toBe(COMPANION_BASE.squire.cooldown);
  });

  it("healer has 5s cooldown", () => {
    const c = createCompanion("healer", 0, 0);
    expect(c.cooldown).toBe(5.0);
  });

  it("archer has highest attack", () => {
    const archer = createCompanion("allied_archer", 0, 0);
    const squire = createCompanion("squire", 0, 0);
    expect(archer.attack).toBeGreaterThan(squire.attack);
  });

  it("display names defined for all kinds", () => {
    expect(COMPANION_DISPLAY_NAME.squire).toBe("Escudeiro");
    expect(COMPANION_DISPLAY_NAME.healer).toBe("Curandeiro");
    expect(COMPANION_DISPLAY_NAME.allied_archer).toBe("Arqueiro Aliado");
  });
});

describe("decideSquire", () => {
  it("attacks adjacent enemy to the right", () => {
    const c = createCompanion("squire", 5, 5);
    const enemies: EnemyRef[] = [{ x: 6, y: 5, hp: 10, dead: false }];
    expect(decideSquire(c, enemies, walkAll, noOccupy)).toEqual({ kind: "attack", tx: 6, ty: 5 });
  });

  it("attacks adjacent enemy above", () => {
    const c = createCompanion("squire", 5, 5);
    const enemies: EnemyRef[] = [{ x: 5, y: 4, hp: 10, dead: false }];
    expect(decideSquire(c, enemies, walkAll, noOccupy)).toEqual({ kind: "attack", tx: 5, ty: 4 });
  });

  it("moves toward distant enemy", () => {
    const c = createCompanion("squire", 5, 5);
    const enemies: EnemyRef[] = [{ x: 9, y: 5, hp: 10, dead: false }];
    const action = decideSquire(c, enemies, walkAll, noOccupy);
    expect(action.kind).toBe("move");
    if (action.kind === "move") expect(action.dx).toBe(1);
  });

  it("waits with no enemies", () => {
    const c = createCompanion("squire", 5, 5);
    expect(decideSquire(c, [], walkAll, noOccupy)).toEqual({ kind: "wait" });
  });

  it("ignores dead enemies", () => {
    const c = createCompanion("squire", 5, 5);
    const enemies: EnemyRef[] = [{ x: 6, y: 5, hp: 0, dead: true }];
    expect(decideSquire(c, enemies, walkAll, noOccupy)).toEqual({ kind: "wait" });
  });

  it("waits when all moves blocked", () => {
    const c = createCompanion("squire", 5, 5);
    const enemies: EnemyRef[] = [{ x: 8, y: 5, hp: 10, dead: false }];
    const noWalk = () => false;
    expect(decideSquire(c, enemies, noWalk, noOccupy)).toEqual({ kind: "wait" });
  });

  it("targets nearest of multiple enemies", () => {
    const c = createCompanion("squire", 5, 5);
    const enemies: EnemyRef[] = [
      { x: 5, y: 9, hp: 10, dead: false },
      { x: 5, y: 6, hp: 10, dead: false },
    ];
    const action = decideSquire(c, enemies, walkAll, noOccupy);
    expect(action).toEqual({ kind: "attack", tx: 5, ty: 6 });
  });
});

describe("decideHealer", () => {
  const healer = createCompanion("healer", 5, 5);

  it("heals when player hp below max and adjacent", () => {
    expect(decideHealer(healer, 8, 15, 5, 6)).toEqual({ kind: "heal" });
  });

  it("waits when player at full hp", () => {
    expect(decideHealer(healer, 15, 15, 5, 6)).toEqual({ kind: "wait" });
  });

  it("waits when player too far", () => {
    expect(decideHealer(healer, 1, 20, 10, 10)).toEqual({ kind: "wait" });
  });

  it("heals at 1 hp when close", () => {
    expect(decideHealer(healer, 1, 20, 5, 6)).toEqual({ kind: "heal" });
  });
});

describe("decideArcher", () => {
  it("attacks enemy in range with LOS (open field)", () => {
    const c = createCompanion("allied_archer", 5, 5);
    const enemies: EnemyRef[] = [{ x: 8, y: 5, hp: 10, dead: false }];
    const action = decideArcher(c, enemies, walkAll);
    expect(action).toEqual({ kind: "attack", tx: 8, ty: 5 });
  });

  it("waits when enemy out of range (>5 tiles)", () => {
    const c = createCompanion("allied_archer", 5, 5);
    const enemies: EnemyRef[] = [{ x: 15, y: 5, hp: 10, dead: false }];
    expect(decideArcher(c, enemies, walkAll)).toEqual({ kind: "wait" });
  });

  it("waits when no enemies", () => {
    const c = createCompanion("allied_archer", 5, 5);
    expect(decideArcher(c, [], walkAll)).toEqual({ kind: "wait" });
  });

  it("ignores dead enemies", () => {
    const c = createCompanion("allied_archer", 5, 5);
    const enemies: EnemyRef[] = [{ x: 6, y: 5, hp: 0, dead: true }];
    expect(decideArcher(c, enemies, walkAll)).toEqual({ kind: "wait" });
  });

  it("picks nearest of two in-range enemies", () => {
    const c = createCompanion("allied_archer", 5, 5);
    const enemies: EnemyRef[] = [
      { x: 9, y: 5, hp: 10, dead: false },
      { x: 7, y: 5, hp: 10, dead: false },
    ];
    const action = decideArcher(c, enemies, walkAll);
    expect(action).toEqual({ kind: "attack", tx: 7, ty: 5 });
  });
});

describe("onCompanionKill", () => {
  it("increments kills counter", () => {
    const c = createCompanion("squire", 0, 0);
    onCompanionKill(c);
    expect(c.kills).toBe(1);
  });

  it("increases attack exactly at 3 kills", () => {
    const c = createCompanion("squire", 0, 0);
    const base = c.attack;
    onCompanionKill(c);
    onCompanionKill(c);
    expect(c.attack).toBe(base);
    onCompanionKill(c);
    expect(c.attack).toBe(base + 1);
    expect(c.kills).toBe(3);
  });

  it("increases attack again at 6 kills", () => {
    const c = createCompanion("squire", 0, 0);
    const base = c.attack;
    for (let i = 0; i < 6; i++) onCompanionKill(c);
    expect(c.attack).toBe(base + 2);
  });

  it("no attack boost at non-multiple of 3", () => {
    const c = createCompanion("allied_archer", 0, 0);
    const base = c.attack;
    onCompanionKill(c);
    onCompanionKill(c);
    expect(c.attack).toBe(base);
  });
});
