import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../utils/math";
import {
  decideGoblin, decideLich, decideDragon, decideGhost, decideReaper, decideNecromancer,
  decideGoblinKing, decideOrcKing, decideTrollKing, decideGhostKing,
  decideGoblinBehavior, decideOrc, decideTroll, decideSkeleton, decideArcher, decideGhostBehavior,
  type AIContext, type LichAIContext, type DragonAIContext, type NecromancerAIContext,
  type GoblinKingAIContext, type OrcKingAIContext, type TrollKingAIContext, type GhostKingAIContext,
  type GoblinAIContext, type OrcAIContext, type TrollAIContext,
  type SkeletonAIContext, type ArcherAIContext, type GhostBehaviorAIContext,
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
  phylacterySpawned: false,
  nearbyFree: () => ({ x: 6, y: 5 }),
  teleportTarget: () => null,
  ...over,
});

describe("decideLich", () => {
  it("fase 1 invoca quando especial esta pronto", () => {
    const a = decideLich(lichCtx({
      phase: 1,
      player: { x: 5, y: 12 },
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

  it("fase 2 com cooldown 0 e tile livre e player distante retorna death_coil", () => {
    const pos = { x: 6, y: 5 };
    const a = decideLich(lichCtx({
      phase: 2,
      player: { x: 5, y: 12 },
      specialCooldown: 0,
      nearbyFree: () => pos,
    }));
    expect(a).toEqual({ kind: "death_coil", t1: { x: 5, y: 12 }, t2: pos });
  });

  it("fase 2 usa soul_rip quando player esta perto", () => {
    const a = decideLich(lichCtx({ phase: 2, specialCooldown: 0, player: { x: 7, y: 7 } }));
    expect(a).toEqual({ kind: "soul_rip", target: { x: 7, y: 7 } });
  });

  it("fase 2 com cooldown 0 sem tile livre e player distante retorna curse", () => {
    const a = decideLich(lichCtx({
      phase: 2,
      player: { x: 5, y: 12 },
      specialCooldown: 0,
      nearbyFree: () => null,
    }));
    expect(a).toEqual({ kind: "curse", radius: 5 });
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

  it("t2 do death_coil vem de nearbyFree", () => {
    const pos = { x: 3, y: 7 };
    const a = decideLich(lichCtx({
      phase: 2,
      player: { x: 5, y: 12 },
      specialCooldown: 0,
      nearbyFree: () => pos,
    }));
    if (a.kind !== "death_coil") throw new Error("expected death_coil");
    expect(a.t2).toEqual(pos);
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

  it("usa claw_rake quando adjacente e cooldown 0", () => {
    const a = decideDragon(dragonCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "claw_rake", dir: { x: 0, y: 1 } });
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

  it("fase 1 usa claw_rake quando player adjacente e cooldown 0 (sem tail_sweep)", () => {
    const a = decideDragon(dragonCtx({ phase: 1, self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "claw_rake", dir: { x: 0, y: 1 } });
  });
});

describe("decideLich - bone_barrier e hex", () => {
  it("fase 1 usa bone_barrier quando nearbyFree e null e player longe", () => {
    const a = decideLich(lichCtx({
      phase: 1,
      player: { x: 5, y: 12 },
      specialCooldown: 0,
      nearbyFree: () => null,
    }));
    expect(a).toEqual({ kind: "bone_barrier" });
  });

  it("fase 1 usa summon quando nearbyFree retorna tile e player longe", () => {
    const pos = { x: 6, y: 5 };
    const a = decideLich(lichCtx({
      phase: 1,
      player: { x: 5, y: 12 },
      specialCooldown: 0,
      nearbyFree: () => pos,
    }));
    expect(a).toEqual({ kind: "summon", pos });
  });

  it("fase 2 usa soul_rip quando player esta muito perto (dist <= 3)", () => {
    const a = decideLich(lichCtx({
      phase: 2,
      self: { x: 5, y: 5 },
      player: { x: 5, y: 7 },
      specialCooldown: 0,
      nearbyFree: () => null,
    }));
    expect(a).toEqual({ kind: "soul_rip", target: { x: 5, y: 7 } });
  });

  it("fase 2 usa soul_rip quando player esta a dist 4-5", () => {
    const a = decideLich(lichCtx({
      phase: 2,
      self: { x: 5, y: 5 },
      player: { x: 7, y: 7 },
      specialCooldown: 0,
    }));
    expect(a).toEqual({ kind: "soul_rip", target: { x: 7, y: 7 } });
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

  it("curse_hex quando sem corpse e player dentro do alcance", () => {
    const a = decideNecromancer(necCtx({ nearbyCorpse: () => null }));
    expect(a.kind).toBe("curse_hex");
  });

  it("move quando sem corpse e player fora do alcance de hex", () => {
    const a = decideNecromancer(necCtx({ nearbyCorpse: () => null, player: { x: 5, y: 15 } }));
    expect(a.kind).toBe("move");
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
  frenzyTurns: 0,
  nearbyFree: () => ({ x: 6, y: 5 }),
  ...over,
});

describe("decideGoblinKing", () => {
  it("fase 1 convoca goblin quando cooldown 0", () => {
    const a = decideGoblinKing(gkCtx({ player: { x: 5, y: 12 } }));
    expect(a).toEqual({ kind: "summon", pos: { x: 6, y: 5 }, enemyKind: "goblin" });
  });

  it("nao convoca quando cooldown > 0", () => {
    const a = decideGoblinKing(gkCtx({ specialCooldown: 2 }));
    expect(a.kind).not.toBe("summon");
  });

  it("fase 2 usa double_strike quando cooldown 0 e player a distancia 2-5", () => {
    const a = decideGoblinKing(gkCtx({ phase: 2, self: { x: 5, y: 5 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "double_strike", target: { x: 5, y: 9 } });
  });

  it("fase 2 usa mine_field quando player adjacente e cooldown 0", () => {
    const a = decideGoblinKing(gkCtx({ phase: 2, self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a.kind).toBe("mine_field");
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
  hp: 120,
  maxHp: 120,
  adrenRushUsed: false,
  callToArmsUsed: false,
  ...over,
});

describe("decideOrcKing", () => {
  it("usa hurl_boulder quando cooldown 0 e player perto mas nao adjacente", () => {
    const a = decideOrcKing(okCtx({}));
    expect(a).toEqual({ kind: "hurl_boulder", target: { x: 5, y: 9 } });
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
  it("radial quando adjacente na fase 1 e cooldown 0", () => {
    const a = decideTrollKing(tkCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "radial" });
  });

  it("fase 2 usa earthquake quando adjacente e cooldown 0", () => {
    const a = decideTrollKing(tkCtx({ phase: 2, self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "earthquake" });
  });

  it("fase 2 melee quando adjacente e cooldown > 0", () => {
    const a = decideTrollKing(tkCtx({ phase: 2, self: { x: 5, y: 8 }, player: { x: 5, y: 9 }, specialCooldown: 2 }));
    expect(a).toEqual({ kind: "attack", target: { x: 5, y: 9 } });
  });

  it("tree_smash quando nao adjacente (dist <= 4) e cooldown 0", () => {
    const a = decideTrollKing(tkCtx({}));
    expect(a).toEqual({ kind: "tree_smash", dir: { x: 0, y: 1 } });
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
  wraithCharged: false,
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

// ── fase 2: behavioral uniqueness ────────────────────────────────────────────

const goblinBCtx = (over: Partial<GoblinAIContext>): GoblinAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 8,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  specialCooldown: 0,
  ...over,
});

describe("decideGoblinBehavior", () => {
  it("dash_attack quando dist 2-3 e cooldown 0 e LOS livre", () => {
    const a = decideGoblinBehavior(goblinBCtx({ self: { x: 5, y: 7 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "dash_attack", target: { x: 5, y: 9 } });
  });

  it("nao dash quando cooldown > 0", () => {
    const a = decideGoblinBehavior(goblinBCtx({ self: { x: 5, y: 7 }, player: { x: 5, y: 9 }, specialCooldown: 3 }));
    expect(a.kind).not.toBe("dash_attack");
  });

  it("nao dash quando dist > 3", () => {
    const a = decideGoblinBehavior(goblinBCtx({ self: { x: 5, y: 5 }, player: { x: 5, y: 9 } }));
    expect(a.kind).not.toBe("dash_attack");
  });

  it("nao dash quando dist 1 (adjacente — ataque normal)", () => {
    const a = decideGoblinBehavior(goblinBCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a.kind).toBe("attack");
  });

  it("move quando nao pode usar dash e player distante", () => {
    const a = decideGoblinBehavior(goblinBCtx({ specialCooldown: 1 }));
    expect(a.kind).toBe("move");
  });
});

const orcCtx = (over: Partial<OrcAIContext>): OrcAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 6,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  specialCooldown: 0,
  ...over,
});

describe("decideOrc", () => {
  it("knockback_slam quando adjacente e cooldown 0", () => {
    const a = decideOrc(orcCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "knockback_slam", target: { x: 5, y: 9 } });
  });

  it("ataque normal quando adjacente e cooldown > 0", () => {
    const a = decideOrc(orcCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 }, specialCooldown: 2 }));
    expect(a).toEqual({ kind: "attack", target: { x: 5, y: 9 } });
  });

  it("move em direcao ao player quando nao adjacente", () => {
    const a = decideOrc(orcCtx({}));
    expect(a.kind).toBe("move");
  });
});

const trollCtx = (over: Partial<TrollAIContext>): TrollAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 5,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  specialCooldown: 0,
  hp: 30,
  maxHp: 30,
  ...over,
});

describe("decideTroll", () => {
  it("ground_stomp quando HP < 50% e cooldown 0", () => {
    const a = decideTroll(trollCtx({ hp: 14, maxHp: 30 }));
    expect(a).toEqual({ kind: "ground_stomp" });
  });

  it("nao stomp quando HP >= 50%", () => {
    const a = decideTroll(trollCtx({ hp: 15, maxHp: 30 }));
    expect(a.kind).not.toBe("ground_stomp");
  });

  it("nao stomp quando cooldown > 0 mesmo com HP baixo", () => {
    const a = decideTroll(trollCtx({ hp: 10, maxHp: 30, specialCooldown: 2 }));
    expect(a.kind).not.toBe("ground_stomp");
  });

  it("move em direcao ao player normalmente quando HP alto", () => {
    const a = decideTroll(trollCtx({}));
    expect(a.kind).toBe("move");
  });
});

const skelCtx = (over: Partial<SkeletonAIContext>): SkeletonAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 10,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  specialCooldown: 0,
  ...over,
});

describe("decideSkeleton", () => {
  it("bone_spear quando dist 3-5 e cooldown 0 e LOS livre", () => {
    const a = decideSkeleton(skelCtx({ self: { x: 5, y: 6 }, player: { x: 5, y: 9 } }));
    expect(a.kind).toBe("bone_spear");
    if (a.kind === "bone_spear") {
      expect(a.dir).toEqual({ x: 0, y: 1 });
    }
  });

  it("nao bone_spear quando cooldown > 0", () => {
    const a = decideSkeleton(skelCtx({ self: { x: 5, y: 6 }, player: { x: 5, y: 9 }, specialCooldown: 3 }));
    expect(a.kind).not.toBe("bone_spear");
  });

  it("recua quando player adjacente (move para tile mais distante)", () => {
    const a = decideSkeleton(skelCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a.kind).toBe("move");
    if (a.kind === "move") {
      const newDist = Math.abs(5 + a.dx - 5) + Math.abs(8 + a.dy - 9);
      expect(newDist).toBeGreaterThan(1);
    }
  });

  it("ataca quando adjacente e sem saida para recuar", () => {
    const walls = new Set(["5,7", "4,8", "6,8"]);
    const a = decideSkeleton(skelCtx({
      self: { x: 5, y: 8 },
      player: { x: 5, y: 9 },
      isWalkable: (x, y) => !walls.has(`${x},${y}`),
    }));
    expect(a.kind).toBe("attack");
  });
});

const archCtx = (over: Partial<ArcherAIContext>): ArcherAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 9 },
  sightRange: 10,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  specialCooldown: 0,
  ...over,
});

describe("decideArcher", () => {
  it("suppression quando dist 3-5 e cooldown 0 e LOS livre", () => {
    const a = decideArcher(archCtx({ self: { x: 5, y: 6 }, player: { x: 5, y: 9 } }));
    expect(a).toEqual({ kind: "suppression", target: { x: 5, y: 9 } });
  });

  it("nao suppression quando cooldown > 0", () => {
    const a = decideArcher(archCtx({ self: { x: 5, y: 6 }, player: { x: 5, y: 9 }, specialCooldown: 3 }));
    expect(a.kind).not.toBe("suppression");
  });

  it("recua quando dist <= 2 (move para tile mais distante)", () => {
    const a = decideArcher(archCtx({ self: { x: 5, y: 8 }, player: { x: 5, y: 9 } }));
    expect(a.kind).toBe("move");
    if (a.kind === "move") {
      const newDist = Math.abs(5 + a.dx - 5) + Math.abs(8 + a.dy - 9);
      expect(newDist).toBeGreaterThan(1);
    }
  });

  it("nao suppression quando dist > 5", () => {
    const a = decideArcher(archCtx({ self: { x: 5, y: 0 }, player: { x: 5, y: 9 } }));
    expect(a.kind).not.toBe("suppression");
  });
});

const ghostBCtx = (over: Partial<GhostBehaviorAIContext>): GhostBehaviorAIContext => ({
  self: { x: 5, y: 5 },
  player: { x: 5, y: 7 },
  sightRange: 9,
  isWalkable: () => true,
  isBlockedByActor: () => false,
  specialCooldown: 0,
  ...over,
});

describe("decideGhostBehavior", () => {
  it("wail quando dist <= 3 e cooldown 0", () => {
    const a = decideGhostBehavior(ghostBCtx({}));
    expect(a).toEqual({ kind: "wail", radius: 2 });
  });

  it("nao wail quando cooldown > 0", () => {
    const a = decideGhostBehavior(ghostBCtx({ specialCooldown: 4 }));
    expect(a.kind).not.toBe("wail");
  });

  it("nao wail quando player longe (dist > 3)", () => {
    const a = decideGhostBehavior(ghostBCtx({ player: { x: 5, y: 12 } }));
    expect(a.kind).not.toBe("wail");
  });

  it("move em diagonal quando sem wail (atravessa paredes)", () => {
    const walls = new Set(["5,6", "5,7"]);
    const a = decideGhostBehavior(ghostBCtx({
      specialCooldown: 1,
      player: { x: 8, y: 8 },
      isWalkable: (x, y) => !walls.has(`${x},${y}`),
    }));
    expect(a.kind).toBe("move");
  });
});
