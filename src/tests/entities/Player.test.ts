import { describe, expect, it } from "vitest";
import { Player, PLAYER_TURN_COOLDOWN, type Direction, type DirectionProvider } from "../../entities/Player";

const fakeInput = (dir: Direction | null): DirectionProvider => ({
  peekDirection: () => dir,
});

const STEP = 1 / 60;

describe("Player", () => {
  it("retorna null quando nenhuma direcao esta pressionada", () => {
    const p = new Player(5, 5, fakeInput(null));
    const action = p.update(STEP);
    expect(action).toBeNull();
  });

  it("retorna intent move com direcao quando pressionada", () => {
    const p = new Player(5, 5, fakeInput({ x: 1, y: 0 }));
    const action = p.update(STEP);
    expect(action).toEqual({ kind: "move", dx: 1, dy: 0 });
  });

  it("nao muta gridPos ao retornar intent (Game resolve)", () => {
    const p = new Player(5, 5, fakeInput({ x: 1, y: 0 }));
    p.update(STEP);
    expect(p.gridPos).toEqual({ x: 5, y: 5 });
  });

  it("retorna null enquanto cooldown esta ativo", () => {
    const p = new Player(5, 5, fakeInput({ x: 1, y: 0 }));
    p.cooldown = PLAYER_TURN_COOLDOWN;
    const action = p.update(STEP);
    expect(action).toBeNull();
  });

  it("volta a emitir intent apos cooldown expirar", () => {
    const p = new Player(5, 5, fakeInput({ x: 1, y: 0 }));
    p.cooldown = PLAYER_TURN_COOLDOWN;
    for (let i = 0; i < 20; i++) p.update(STEP);
    const action = p.update(STEP);
    expect(action).toEqual({ kind: "move", dx: 1, dy: 0 });
  });

  it("nao emite intent quando esta morto", () => {
    const p = new Player(5, 5, fakeInput({ x: 1, y: 0 }));
    p.stats.hp = 0;
    const action = p.update(STEP);
    expect(action).toBeNull();
  });

  it("commitMove altera gridPos e renderPos converge via lerp", () => {
    const p = new Player(0, 0, fakeInput(null));
    p.commitMove(1, 0);
    expect(p.gridPos.x).toBe(1);
    expect(p.renderPos.x).toBeLessThan(1);
    for (let i = 0; i < 120; i++) p.update(STEP);
    expect(p.renderPos.x).toBeCloseTo(p.gridPos.x, 3);
  });

  it("renderPos comeca alinhada ao gridPos", () => {
    const p = new Player(7, 8, fakeInput(null));
    expect(p.renderPos).toEqual({ x: 7, y: 8 });
  });

  it("stats default tem hp 20 e attack 4", () => {
    const p = new Player(0, 0, fakeInput(null));
    expect(p.stats.hp).toBe(20);
    expect(p.stats.maxHp).toBe(20);
    expect(p.stats.attack).toBe(4);
  });
});
