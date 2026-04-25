import { describe, expect, it } from "vitest";
import { clamp, lerp, manhattan, vec2 } from "../../utils/math";

describe("vec2", () => {
  it("retorna objeto com x e y", () => {
    expect(vec2(3, 4)).toEqual({ x: 3, y: 4 });
  });
});

describe("lerp", () => {
  it("retorna a quando t=0", () => {
    expect(lerp(10, 20, 0)).toBe(10);
  });

  it("retorna b quando t=1", () => {
    expect(lerp(10, 20, 1)).toBe(20);
  });

  it("retorna ponto medio quando t=0.5", () => {
    expect(lerp(0, 100, 0.5)).toBe(50);
  });

  it("aceita valores negativos", () => {
    expect(lerp(-10, 10, 0.5)).toBe(0);
  });
});

describe("clamp", () => {
  it("retorna o valor quando esta dentro do range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it("retorna min quando valor esta abaixo", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it("retorna max quando valor esta acima", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("retorna o limite quando valor igual ao limite", () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe("manhattan", () => {
  it("retorna 0 para mesmo ponto", () => {
    expect(manhattan({ x: 5, y: 5 }, { x: 5, y: 5 })).toBe(0);
  });

  it("calcula distancia em eixo unico", () => {
    expect(manhattan({ x: 0, y: 0 }, { x: 3, y: 0 })).toBe(3);
    expect(manhattan({ x: 0, y: 0 }, { x: 0, y: 4 })).toBe(4);
  });

  it("soma diferencas absolutas em ambos eixos", () => {
    expect(manhattan({ x: 1, y: 2 }, { x: 4, y: 6 })).toBe(7);
  });

  it("e simetrica", () => {
    const a = { x: 2, y: 7 };
    const b = { x: -3, y: 1 };
    expect(manhattan(a, b)).toBe(manhattan(b, a));
  });
});
