import { describe, expect, it } from "vitest";
import { computeRollDestination } from "../../systems/RollSystem";

const open = (): boolean => true;
const clear = (): boolean => false;

describe("computeRollDestination", () => {
  it("move a distancia completa na direcao informada", () => {
    const dest = computeRollDestination({
      origin: { x: 5, y: 5 },
      dir: { x: 1, y: 0 },
      distance: 2,
      isWalkable: open,
      blocksLanding: clear,
    });
    expect(dest).toEqual({ x: 7, y: 5 });
  });

  it("bloqueia se houver parede no caminho", () => {
    const dest = computeRollDestination({
      origin: { x: 5, y: 5 },
      dir: { x: 1, y: 0 },
      distance: 2,
      isWalkable: (x) => x !== 6,
      blocksLanding: clear,
    });
    expect(dest).toBeNull();
  });

  it("atravessa bloqueios de landing no primeiro tile", () => {
    const dest = computeRollDestination({
      origin: { x: 5, y: 5 },
      dir: { x: 1, y: 0 },
      distance: 2,
      isWalkable: open,
      blocksLanding: (x) => x === 6,
    });
    expect(dest).toEqual({ x: 7, y: 5 });
  });

  it("nao termina em tile ocupado", () => {
    const dest = computeRollDestination({
      origin: { x: 5, y: 5 },
      dir: { x: 1, y: 0 },
      distance: 2,
      isWalkable: open,
      blocksLanding: (x) => x === 7,
    });
    expect(dest).toBeNull();
  });

  it("permite bloqueios fisicos no caminho, como caixas", () => {
    const dest = computeRollDestination({
      origin: { x: 5, y: 5 },
      dir: { x: 1, y: 0 },
      distance: 2,
      isWalkable: open,
      blocksLanding: clear,
      blocksPath: (x) => x === 6,
    });
    expect(dest).toBeNull();
  });
});
