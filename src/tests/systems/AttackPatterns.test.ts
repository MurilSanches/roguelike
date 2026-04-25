import { describe, it, expect } from "vitest";
import { buildAttackTiles } from "../../systems/AttackPatterns";

describe("buildAttackTiles - goblin", () => {
  it("sem lastPlayerDir retorna o tile primario", () => {
    const tiles = buildAttackTiles("goblin", { x: 0, y: 0 }, { x: 1, y: 0 }, null);
    expect(tiles).toEqual([{ x: 1, y: 0 }]);
  });

  it("com lastPlayerDir prediz tile adiante", () => {
    const tiles = buildAttackTiles("goblin", { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0 });
    expect(tiles).toEqual([{ x: 2, y: 0 }]);
  });

  it("predicao vertical", () => {
    const tiles = buildAttackTiles("goblin", { x: 2, y: 2 }, { x: 2, y: 1 }, { x: 0, y: -1 });
    expect(tiles).toEqual([{ x: 2, y: 0 }]);
  });
});

describe("buildAttackTiles - orc", () => {
  it("ataque horizontal gera sweep vertical (3 tiles)", () => {
    // primary à direita do orc: ax=1 >= ay=0
    const tiles = buildAttackTiles("orc", { x: 0, y: 2 }, { x: 1, y: 2 }, null);
    expect(tiles).toHaveLength(3);
    expect(tiles).toContainEqual({ x: 1, y: 1 });
    expect(tiles).toContainEqual({ x: 1, y: 2 });
    expect(tiles).toContainEqual({ x: 1, y: 3 });
  });

  it("ataque vertical gera sweep horizontal (3 tiles)", () => {
    // primary acima do orc: ay=2 > ax=0
    const tiles = buildAttackTiles("orc", { x: 2, y: 4 }, { x: 2, y: 2 }, null);
    expect(tiles).toHaveLength(3);
    expect(tiles).toContainEqual({ x: 1, y: 2 });
    expect(tiles).toContainEqual({ x: 2, y: 2 });
    expect(tiles).toContainEqual({ x: 3, y: 2 });
  });
});

describe("buildAttackTiles - troll", () => {
  it("retorna 8 tiles ao redor", () => {
    const tiles = buildAttackTiles("troll", { x: 5, y: 5 }, { x: 6, y: 5 }, null);
    expect(tiles).toHaveLength(8);
  });

  it("nao inclui o tile do proprio troll", () => {
    const pos = { x: 3, y: 3 };
    const tiles = buildAttackTiles("troll", pos, { x: 4, y: 3 }, null);
    expect(tiles).not.toContainEqual(pos);
  });

  it("inclui todas as 8 direcoes", () => {
    const tiles = buildAttackTiles("troll", { x: 5, y: 5 }, { x: 6, y: 5 }, null);
    const expected = [
      { x: 4, y: 4 }, { x: 5, y: 4 }, { x: 6, y: 4 },
      { x: 4, y: 5 },                  { x: 6, y: 5 },
      { x: 4, y: 6 }, { x: 5, y: 6 }, { x: 6, y: 6 },
    ];
    for (const e of expected) expect(tiles).toContainEqual(e);
  });
});

describe("buildAttackTiles - tipos sem padrao especial", () => {
  it.each(["skeleton", "lich", "dragon"] as const)("%s retorna somente o tile primario", (kind) => {
    const primary = { x: 3, y: 3 };
    const tiles = buildAttackTiles(kind, { x: 2, y: 3 }, primary, null);
    expect(tiles).toEqual([primary]);
  });
});
