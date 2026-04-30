import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../utils/math";
import {
  decideGoblin, decideLich, decideDragon, decideGhost, decideReaper, decideNecromancer,
  decideGoblinKing, decideOrcKing, decideTrollKing, decideGhostKing,
  type AIContext, type LichAIContext, type DragonAIContext, type NecromancerAIContext,
  type GoblinKingAIContext, type OrcKingAIContext, type TrollKingAIContext, type GhostKingAIContext,
} from "../../systems/AISystem";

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

  it("mira posicao anterior do player quando playerPrev fornecido", () => {
    const a = decideGoblin(
      ctx({
        self: { x: 0, y: 0 },
        player: { x: 4, y: 0 },
        playerPrev: { x: 3, y: 0 },
        rangedRange: 5,
      }),
    );
    expect(a).toEqual({ kind: "attack", target: { x: 3, y: 0 } });
  });

  it("sem playerPrev: mira posicao atual do player", () => {
    const a = decideGoblin(
      ctx({ self: { x: 0, y: 0 }, player: { x: 4, y: 0 }, rangedRange: 5 }),
    );
    expect(a).toEqual({ kind: "attack", target: { x: 4, y: 0 } });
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
  it("fase 1 invoca quando especial esta pronto", () => {
    const a = decideLich(lichCtx({
      phase: 1,
      player: { x: 5, y: 11 },
      specialCooldown: 0,
      nearbyFree: () => ({ x: 6, y: 5 }),
    }));
    expect(a).toEqual({ kind: "summon", pos: { x: 6, y: 5 } });
  });

  it("fase 1 usa spread quando player esta perto", () => {
    const a = decideLich(lichCtx({ phase: 1, specialCooldown: 0, player: { x: 7, y: 7 } }));
    expect(a).toEqual({ kind: "spread" });
  });

  it("fase 1 foge do player quando especial esta em cooldown", () => {
    const a = decideLich(lichCtx({ phase: 1, specialCooldown: 2 }));
    expect(a.kind).toBe("move");
    if (a.kind !== "move") return;
    const before = Math.abs(5 - 5) + Math.abs(5 - 9);
    const after = Math.abs((5 + a.dx) - 5) + Math.abs((5 + a.dy) - 9);
    expect(after).toBeGreaterThan(before);
  });

  it("fase 2 com cooldown 0 e tile livre retorna summon", () => {
    const a = decideLich(lichCtx({
      phase: 2,
      player: { x: 5, y: 11 },
      specialCooldown: 0,
      nearbyFree: () => ({ x: 6, y: 5 }),
    }));
    expect(a).toEqual({ kind: "summon", pos: { x: 6, y: 5 } });
  });

  it("fase 2 usa curse quando player esta perto", () => {
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 0, player: { x: 7, y: 7 } }));
    expect(a).toEqual({ kind: "curse", radius: 5 });
  });

  it("fase 2 com cooldown 0 sem tile livre retorna aoe", () => {
    const a = decideLich(lichCtx({
      phase: 2,
      player: { x: 5, y: 11 },
      specialCooldown: 0,
      nearbyFree: () => null,
    }));
    expect(a).toEqual({ kind: "aoe", radius: 3 });
  });

  it("fase 2 com cooldown > 0 nao usa especial", () => {
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 2 }));
    expect(a.kind).not.toBe("summon");
    expect(a.kind).not.toBe("aoe");
  });

  it("fase 2 foge quando cooldown > 0 e player esta proximo", () => {
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 1 }));
    expect(a.kind).toBe("move");
  });

  it("pos do summon vem de nearbyFree", () => {
    const pos = { x: 3, y: 7 };
    const a = decideLich(lichCtx({
      phase: 2,
      player: { x: 5, y: 11 },
      specialCooldown: 0,
      nearbyFree: () => pos,
    }));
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
  phase: 1,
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

  it("fase 2 usa charge quando especial pronto e player esta distante", () => {
    const a = decideDragon(dragonCtx({ phase: 2 }));
    expect(a).toEqual({ kind: "charge", target: { x: 5, y: 9 } });
  });

  it("fase 2 usa tail_sweep quando player esta adjacente e cooldown 0", () => {
    const a = decideDragon(dragonCtx({ phase: 2, self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "tail_sweep", target: { x: 5, y: 9 } });
  });

  it("fase 1 usa melee quando player adjacente mesmo com cooldown 0 (sem tail_sweep)", () => {
    const a = decideDragon(dragonCtx({ phase: 1, self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "attack", target: { x: 5, y: 9 } });
  });
});

describe("decideLich - bone_barrier e hex", () => {
  it("fase 1 usa bone_barrier quando nearbyFree e null e player longe", () => {
    const a = decideLich(lichCtx({
      phase: 1,
      player: { x: 5, y: 11 },
      specialCooldown: 0,
      nearbyFree: () => null,
    }));
    expect(a).toEqual({ kind: "bone_barrier" });
  });

  it("fase 1 usa summon quando nearbyFree retorna tile e player longe", () => {
    const pos = { x: 6, y: 5 };
    const a = decideLich(lichCtx({
      phase: 1,
      player: { x: 5, y: 11 },
      specialCooldown: 0,
      nearbyFree: () => pos,
    }));
    expect(a).toEqual({ kind: "summon", pos });
  });

  it("fase 2 usa hex quando player esta muito perto (dist <= 3)", () => {
    const a = decideLich(lichCtx({
      phase: 2,
      self: { x: 5, y: 5 },
      player: { x: 5, y: 7 },
      specialCooldown: 0,
      nearbyFree: () => null,
    }));
    expect(a).toEqual({ kind: "hex" });
  });

  it("fase 2 usa curse quando player esta a dist 4-5 (nao hex)", () => {
    const a = decideLich(lichCtx({
      phase: 2,
      self: { x: 5, y: 5 },
      player: { x: 7, y: 7 },
      specialCooldown: 0,
    }));
    expect(a).toEqual({ kind: "curse", radius: 5 });
  });
});

describe("decideGhost", () => {
  it("ataca quando adjacente", () => {
    const a = decideGhost(ctx({ self: { x: 2, y: 2 }, player: { x: 3, y: 2 } }));
    expect(a).toEqual({ kind: "attack", target: { x: 3, y: 2 } });
  });

  it("move em diagonal quando player esta na diagonal", () => {
    const a = decideGhost(ctx({ self: { x: 0, y: 0 }, player: { x: 3, y: 3 } }));
    expect(a).toEqual({ kind: "move", dx: 1, dy: 1 });
  });

  it("move direto mesmo com parede no caminho", () => {
    const walls = new Set(["1,0", "2,0", "3,0"]);
    // sem BFS — ignora paredes, vai reto
    const a = decideGhost(
      ctx({
        self: { x: 0, y: 0 },
        player: { x: 3, y: 0 },
        isWalkable: (x, y) => !walls.has(`${x},${y}`),
      }),
    );
    expect(a).toEqual({ kind: "move", dx: 1, dy: 0 });
  });

  it("move verticalmente quando player esta acima", () => {
    const a = decideGhost(ctx({ self: { x: 3, y: 5 }, player: { x: 3, y: 0 } }));
    expect(a).toEqual({ kind: "move", dx: 0, dy: -1 });
  });
});

describe("decideReaper", () => {
  it("ataca quando adjacente", () => {
    const a = decideReaper(ctx({ self: { x: 2, y: 2 }, player: { x: 3, y: 2 } }));
    expect(a).toEqual({ kind: "attack", target: { x: 3, y: 2 } });
  });

  it("usa scythe quando player esta na diagonal dentro do sightRange", () => {
    const a = decideReaper(ctx({ self: { x: 0, y: 0 }, player: { x: 3, y: 3 } }));
    expect(a).toEqual({ kind: "scythe", target: { x: 3, y: 3 } });
  });

  it("nao usa scythe quando player esta fora do sightRange", () => {
    const a = decideReaper(ctx({ self: { x: 0, y: 0 }, player: { x: 10, y: 10 }, sightRange: 8 }));
    expect(a.kind).not.toBe("scythe");
  });

  it("move via BFS quando player nao esta na diagonal", () => {
    const a = decideReaper(ctx({ self: { x: 0, y: 0 }, player: { x: 5, y: 0 } }));
    expect(a.kind).toBe("move");
  });

  it("usa scythe em todas as 4 diagonais", () => {
    const cases: [Vec2, Vec2][] = [
      [{ x: 3, y: 3 }, { x: 6, y: 6 }],
      [{ x: 3, y: 3 }, { x: 0, y: 0 }],
      [{ x: 3, y: 3 }, { x: 6, y: 0 }],
      [{ x: 3, y: 3 }, { x: 0, y: 6 }],
    ];
    for (const [self, player] of cases) {
      const a = decideReaper(ctx({ self, player }));
      expect(a.kind).toBe("scythe");
    }
  });
});

const necCtx = (over: Partial<NecromancerAIContext>): NecromancerAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 10,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  specialCooldown: 0,
  nearbyCorpse: () => null,
  ...over,
});

describe("decideNecromancer", () => {
  it("revive quando cooldown 0 e corpse disponivel", () => {
    const corpse = { x: 4, y: 5, kind: "goblin" as const };
    const a = decideNecromancer(necCtx({ nearbyCorpse: () => corpse }));
    expect(a.kind).toBe("revive");
  });

  it("retorna revive com enemyKind correto", () => {
    const corpse = { x: 3, y: 5, kind: "archer" as const };
    const a = decideNecromancer(necCtx({ nearbyCorpse: () => corpse }));
    expect(a).toEqual({ kind: "revive", pos: { x: 3, y: 5 }, enemyKind: "archer" });
  });

  it("nao revive quando cooldown > 0", () => {
    const corpse = { x: 4, y: 5, kind: "goblin" as const };
    const a = decideNecromancer(necCtx({ specialCooldown: 2, nearbyCorpse: () => corpse }));
    expect(a.kind).not.toBe("revive");
  });

  it("nao revive quando sem corpse", () => {
    const a = decideNecromancer(necCtx({ nearbyCorpse: () => null }));
    expect(a.kind).not.toBe("revive");
  });

  it("move em direcao ao player quando sem corpse", () => {
    const a = decideNecromancer(necCtx({ nearbyCorpse: () => null }));
    expect(a.kind).toBe("move");
    if (a.kind === "move") expect(a.dy).toBe(1);
  });
});

const gkCtx = (over: Partial<GoblinKingAIContext>): GoblinKingAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 10,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  phase: 1,
  specialCooldown: 0,
  nearbyFree: () => ({ x: 6, y: 5 }),
  ...over,
});

describe("decideGoblinKing", () => {
  it("fase 1 convoca goblin quando cooldown 0", () => {
    const a = decideGoblinKing(gkCtx({}));
    expect(a).toEqual({ kind: "summon", pos: { x: 6, y: 5 }, enemyKind: "goblin" });
  });

  it("nao convoca quando cooldown > 0", () => {
    const a = decideGoblinKing(gkCtx({ specialCooldown: 2 }));
    expect(a.kind).not.toBe("summon");
  });

  it("fase 2 usa rush quando cooldown 0 e player a distancia 2-5", () => {
    const a = decideGoblinKing(gkCtx({ phase: 2, self: { x: 5, y: 5 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "rush", target: { x: 5, y: 9 } });
  });

  it("fase 2 convoca quando player esta muito perto (dist <= 1)", () => {
    const a = decideGoblinKing(gkCtx({ phase: 2, self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a.kind).toBe("summon");
  });

  it("fase 1 nao usa rush", () => {
    const a = decideGoblinKing(gkCtx({ phase: 1 }));
    expect(a.kind).not.toBe("rush");
  });

  it("move em direcao ao player quando cooldown > 0", () => {
    const a = decideGoblinKing(gkCtx({ specialCooldown: 1 }));
    expect(a.kind).toBe("move");
  });
});

const okCtx = (over: Partial<OrcKingAIContext>): OrcKingAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 8,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  phase: 1,
  specialCooldown: 0,
  ...over,
});

describe("decideOrcKing", () => {
  it("usa aoe quando cooldown 0 e player perto (dist <= 4)", () => {
    const a = decideOrcKing(okCtx({}));
    expect(a).toEqual({ kind: "aoe", radius: 2 });
  });

  it("nao usa aoe quando cooldown > 0", () => {
    const a = decideOrcKing(okCtx({ specialCooldown: 2 }));
    expect(a.kind).not.toBe("aoe");
  });

  it("usa aoe em melee quando adjacente e cooldown 0", () => {
    const a = decideOrcKing(okCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "aoe", radius: 2 });
  });

  it("melee quando adjacente e cooldown > 0", () => {
    const a = decideOrcKing(okCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 }, specialCooldown: 1 }));
    expect(a).toEqual({ kind: "attack", target: { x: 5, y: 9 } });
  });

  it("fase 2 usa charge quando player esta longe (dist > 3) e cooldown 0", () => {
    const a = decideOrcKing(okCtx({ phase: 2, self: { x: 5, y: 0 }, player: { x: 5, y: 6 } }));
    expect(a).toEqual({ kind: "charge", target: { x: 5, y: 6 } });
  });

  it("fase 1 nao usa charge", () => {
    const a = decideOrcKing(okCtx({ phase: 1, self: { x: 5, y: 0 }, player: { x: 5, y: 6 } }));
    expect(a.kind).not.toBe("charge");
  });
});

const tkCtx = (over: Partial<TrollKingAIContext>): TrollKingAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 6,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  phase: 1,
  specialCooldown: 0,
  ...over,
});

describe("decideTrollKing", () => {
  it("melee quando adjacente na fase 1", () => {
    const a = decideTrollKing(tkCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "attack", target: { x: 5, y: 9 } });
  });

  it("fase 2 usa radial quando adjacente e cooldown 0", () => {
    const a = decideTrollKing(tkCtx({ phase: 2, self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "radial" });
  });

  it("fase 2 melee quando adjacente e cooldown > 0", () => {
    const a = decideTrollKing(tkCtx({ phase: 2, self: { x: 5, y: 8 }, player: { x: 5, y: 9 }, specialCooldown: 2 }));
    expect(a).toEqual({ kind: "attack", target: { x: 5, y: 9 } });
  });

  it("move em direcao ao player quando nao adjacente", () => {
    const a = decideTrollKing(tkCtx({}));
    expect(a.kind).toBe("move");
  });
});

const ghostKingCtx = (over: Partial<GhostKingAIContext>): GhostKingAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 8 },
  sightRange: 12,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  phase: 1,
  specialCooldown: 0,
  ...over,
});

describe("decideGhostKing", () => {
  it("usa haunt quando cooldown 0 e player a dist <= 4", () => {
    const a = decideGhostKing(ghostKingCtx({}));
    expect(a).toEqual({ kind: "haunt", radius: 2 });
  });

  it("nao usa haunt quando cooldown > 0", () => {
    const a = decideGhostKing(ghostKingCtx({ specialCooldown: 2 }));
    expect(a.kind).not.toBe("haunt");
  });

  it("nao usa haunt quando player muito longe (dist > 4)", () => {
    const a = decideGhostKing(ghostKingCtx({ player: { x: 5, y: 15 } }));
    expect(a.kind).not.toBe("haunt");
  });

  it("move diagonalmente em direcao ao player (atravessa paredes)", () => {
    const walls = new Set(["5,6", "5,7", "5,8"]);
    const a = decideGhostKing(ghostKingCtx({
      specialCooldown: 1,
      player: { x: 8, y: 8 },
      isWalkable: (x, y) => !walls.has(`${x},${y}`),
    }));
    expect(a.kind).toBe("move");
    if (a.kind === "move") {
      expect(a.dx).toBe(1);
      expect(a.dy).toBe(1);
    }
  });
});
