import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../utils/math";
import { decideGoblin, decideLich, decideDragon, type AIContext, type LichAIContext, type DragonAIContext } from "../../systems/AISystem";

const openWorld: AIContext["isWalkable"] = () => true;
const noBlock: AIContext["isBlockedByActor"] = () => false;

const ctx = (over: Partial<AIContext>): AIContext => ({
  self: { x: 0, y: 0 },
  player: { x: 5, y: 0 },
  sightRange: 8,
  isWalkable: openWorld,
  isBlockedByActor: noBlock,
  ...over,
});

describe("decideGoblin", () => {
  it("ataca quando adjacente (leste)", () => {
    const a = decideGoblin(
      ctx({ self: { x: 2, y: 2 }, player: { x: 3, y: 2 } }),
    );
    expect(a).toEqual({ kind: "attack", target: { x: 3, y: 2 } });
  });

  it("ataca quando adjacente (norte)", () => {
    const a = decideGoblin(
      ctx({ self: { x: 2, y: 2 }, player: { x: 2, y: 1 } }),
    );
    expect(a.kind).toBe("attack");
  });

  it("nao ataca quando diagonal (manhattan 2)", () => {
    const a = decideGoblin(
      ctx({ self: { x: 2, y: 2 }, player: { x: 3, y: 3 } }),
    );
    expect(a.kind).not.toBe("attack");
  });

  it("wait quando player esta fora do sightRange", () => {
    const a = decideGoblin(
      ctx({ self: { x: 0, y: 0 }, player: { x: 20, y: 0 }, sightRange: 5 }),
    );
    expect(a.kind).toBe("wait");
  });

  it("move um passo na direcao do player em mundo aberto", () => {
    const a = decideGoblin(
      ctx({ self: { x: 0, y: 0 }, player: { x: 5, y: 0 } }),
    );
    expect(a.kind).toBe("move");
    if (a.kind === "move") {
      expect([a.dx, a.dy]).toEqual([1, 0]);
    }
  });

  it("move verticalmente quando player esta acima", () => {
    const a = decideGoblin(
      ctx({ self: { x: 0, y: 5 }, player: { x: 0, y: 0 } }),
    );
    if (a.kind !== "move") throw new Error("expected move");
    expect([a.dx, a.dy]).toEqual([0, -1]);
  });

  it("desvia de parede (BFS em L)", () => {
    //  . . . P
    //  . # . .
    //  G . . .
    const walls = new Set(["1,1", "2,1"]);
    const a = decideGoblin(
      ctx({
        self: { x: 0, y: 2 },
        player: { x: 3, y: 0 },
        isWalkable: (x, y) => !walls.has(`${x},${y}`),
      }),
    );
    expect(a.kind).toBe("move");
    if (a.kind === "move") {
      const next = { x: 0 + a.dx, y: 2 + a.dy };
      expect(walls.has(`${next.x},${next.y}`)).toBe(false);
    }
  });

  it("wait quando sem caminho (bloqueado por paredes)", () => {
    const walls = new Set(["1,0", "0,1"]);
    const a = decideGoblin(
      ctx({
        self: { x: 0, y: 0 },
        player: { x: 5, y: 5 },
        isWalkable: (x, y) => !walls.has(`${x},${y}`),
      }),
    );
    expect(a.kind).toBe("wait");
  });

  it("respeita bloqueio por outros actors no caminho", () => {
    // path leste tem outro goblin, deve ir via Y
    const blockers = new Set(["1,0", "2,0", "3,0"]);
    const a = decideGoblin(
      ctx({
        self: { x: 0, y: 0 },
        player: { x: 4, y: 0 },
        isBlockedByActor: (x, y) => blockers.has(`${x},${y}`),
      }),
    );
    if (a.kind !== "move") throw new Error("expected move");
    const next = { x: a.dx, y: a.dy };
    expect(blockers.has(`${next.x},${next.y}`)).toBe(false);
  });

  it("nao trata tile do player como bloqueado (para poder encostar)", () => {
    // blocker marca player tile por engano; AI ainda deve planejar ate la
    const playerPos: Vec2 = { x: 2, y: 0 };
    const a = decideGoblin(
      ctx({
        self: { x: 0, y: 0 },
        player: playerPos,
        isBlockedByActor: (x, y) => x === playerPos.x && y === playerPos.y,
      }),
    );
    expect(a.kind === "move" || a.kind === "attack").toBe(true);
  });
});

describe("decideGoblin - ranged attack (esqueleto)", () => {
  it("ataca à distância quando player está dentro do alcance e LOS livre", () => {
    const a = decideGoblin(
      ctx({ self: { x: 0, y: 0 }, player: { x: 4, y: 0 }, rangedRange: 5 }),
    );
    expect(a).toEqual({ kind: "attack", target: { x: 4, y: 0 } });
  });

  it("nao ataca à distância quando player fora do rangedRange", () => {
    const a = decideGoblin(
      ctx({ self: { x: 0, y: 0 }, player: { x: 8, y: 0 }, sightRange: 12, rangedRange: 5 }),
    );
    expect(a.kind).toBe("move");
  });

  it("nao ataca à distância quando parede bloqueia LOS", () => {
    const walls = new Set(["2,0"]);
    const a = decideGoblin(
      ctx({
        self: { x: 0, y: 0 },
        player: { x: 4, y: 0 },
        rangedRange: 5,
        isWalkable: (x, y) => !walls.has(`${x},${y}`),
      }),
    );
    // deve mover, nao atacar (nao ha LOS)
    expect(a.kind).toBe("move");
  });

  it("usa melee quando adjacente mesmo com rangedRange", () => {
    const a = decideGoblin(
      ctx({ self: { x: 2, y: 0 }, player: { x: 3, y: 0 }, rangedRange: 5 }),
    );
    expect(a).toEqual({ kind: "attack", target: { x: 3, y: 0 } });
  });

  it("ataca em diagonal com LOS livre", () => {
    const a = decideGoblin(
      ctx({ self: { x: 0, y: 0 }, player: { x: 3, y: 3 }, rangedRange: 8 }),
    );
    expect(a).toEqual({ kind: "attack", target: { x: 3, y: 3 } });
  });
});

const lichCtx = (over: Partial<LichAIContext>): LichAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 12,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  rangedRange: 6,
  hp: 30,
  maxHp: 30,
  phase: 1,
  specialCooldown: 0,
  nearbyFree: () => ({ x: 6, y: 5 }),
  teleportTarget: () => null,
  ...over,
});

describe("decideLich", () => {
  it("fase 1 comporta-se como decideGoblin (ataque ranged)", () => {
    const a = decideLich(lichCtx({ phase: 1 }));
    expect(a.kind).toBe("attack");
  });

  it("fase 1 nunca usa especial mesmo com cooldown 0", () => {
    for (let i = 0; i < 20; i++) {
      const a = decideLich(lichCtx({ phase: 1, specialCooldown: 0 }));
      expect(a.kind).not.toBe("summon");
      expect(a.kind).not.toBe("aoe");
    }
  });

  it("fase 2 com cooldown 0 e tile livre retorna summon", () => {
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 0, nearbyFree: () => ({ x: 6, y: 5 }) }));
    expect(a).toEqual({ kind: "summon", pos: { x: 6, y: 5 } });
  });

  it("fase 2 com cooldown 0 sem tile livre retorna aoe", () => {
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 0, nearbyFree: () => null }));
    expect(a).toEqual({ kind: "aoe", radius: 3 });
  });

  it("fase 2 com cooldown > 0 nao usa especial", () => {
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 2 }));
    expect(a.kind).not.toBe("summon");
    expect(a.kind).not.toBe("aoe");
  });

  it("fase 2 ataca normalmente quando cooldown > 0", () => {
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 1 }));
    expect(a.kind).toBe("attack");
  });

  it("pos do summon vem de nearbyFree", () => {
    const pos = { x: 3, y: 7 };
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 0, nearbyFree: () => pos }));
    if (a.kind !== "summon") throw new Error("expected summon");
    expect(a.pos).toEqual(pos);
  });
});

const dragonCtx = (over: Partial<DragonAIContext>): DragonAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 10,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  specialCooldown: 0,
  ...over,
});

describe("decideDragon", () => {
  it("usa fogo quando cooldown 0 e LOS livre (dist > 1)", () => {
    const a = decideDragon(dragonCtx({}));
    expect(a).toEqual({ kind: "breath", target: { x: 5, y: 9 } });
  });

  it("nao usa fogo quando cooldown > 0", () => {
    const a = decideDragon(dragonCtx({ specialCooldown: 2 }));
    expect(a.kind).not.toBe("breath");
  });

  it("usa melee quando adjacente mesmo com cooldown 0", () => {
    const a = decideDragon(dragonCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "attack", target: { x: 5, y: 9 } });
  });

  it("nao usa fogo quando parede bloqueia LOS", () => {
    const walls = new Set(["5,7"]);
    const a = decideDragon(dragonCtx({
      isWalkable: (x, y) => !walls.has(`${x},${y}`),
    }));
    expect(a.kind).not.toBe("breath");
  });

  it("nao usa fogo quando player fora do sightRange", () => {
    const a = decideDragon(dragonCtx({ self: { x: 0, y: 0 }, player: { x: 0, y: 15 }, sightRange: 10 }));
    expect(a.kind).not.toBe("breath");
  });

  it("move em direcao ao player quando fora de LOS e cooldown > 0", () => {
    const walls = new Set(["5,7"]);
    const a = decideDragon(dragonCtx({
      specialCooldown: 1,
      isWalkable: (x, y) => !walls.has(`${x},${y}`),
    }));
    expect(a.kind).toBe("move");
  });
});
