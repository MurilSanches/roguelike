import { describe, expect, it } from "vitest";
import { roomCenter, roomContains, roomsOverlap, type Room } from "../../world/Room";

describe("roomCenter", () => {
  it("retorna centro inteiro de sala par", () => {
    expect(roomCenter({ x: 0, y: 0, w: 4, h: 4 })).toEqual({ x: 2, y: 2 });
  });

  it("arredonda para baixo em sala impar", () => {
    expect(roomCenter({ x: 1, y: 1, w: 3, h: 5 })).toEqual({ x: 2, y: 3 });
  });
});

describe("roomsOverlap", () => {
  const base: Room = { x: 0, y: 0, w: 4, h: 4 };

  it("detecta overlap quando salas se sobrepoem", () => {
    expect(roomsOverlap(base, { x: 2, y: 2, w: 3, h: 3 })).toBe(true);
  });

  it("nao detecta overlap quando salas estao separadas", () => {
    expect(roomsOverlap(base, { x: 10, y: 10, w: 2, h: 2 })).toBe(false);
  });

  it("salas adjacentes (touching) sem margem nao overlapam", () => {
    expect(roomsOverlap(base, { x: 4, y: 0, w: 2, h: 4 })).toBe(false);
  });

  it("salas adjacentes com margem 1 detectam overlap", () => {
    expect(roomsOverlap(base, { x: 4, y: 0, w: 2, h: 4 }, 1)).toBe(true);
  });

  it("salas com 1 tile de gap nao overlapam com margem 1", () => {
    expect(roomsOverlap(base, { x: 5, y: 0, w: 2, h: 4 }, 1)).toBe(false);
  });

  it("e simetrico", () => {
    const a: Room = { x: 0, y: 0, w: 5, h: 5 };
    const b: Room = { x: 3, y: 3, w: 4, h: 4 };
    expect(roomsOverlap(a, b)).toBe(roomsOverlap(b, a));
  });
});

describe("roomContains", () => {
  const r: Room = { x: 2, y: 3, w: 4, h: 5 };

  it("inclui canto top-left", () => {
    expect(roomContains(r, 2, 3)).toBe(true);
  });

  it("exclui canto bottom-right (exclusive)", () => {
    expect(roomContains(r, 6, 8)).toBe(false);
  });

  it("inclui ultimo tile valido", () => {
    expect(roomContains(r, 5, 7)).toBe(true);
  });

  it("rejeita ponto fora", () => {
    expect(roomContains(r, 0, 0)).toBe(false);
    expect(roomContains(r, 10, 10)).toBe(false);
  });
});
