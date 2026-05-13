import { describe, expect, it } from "vitest";
import {
  endlessScalingTier,
  applyEndlessScaling,
  endlessBossCooldown,
  calcEndlessScore,
  ENDLESS_START_DEPTH,
  ENDLESS_MIN_COOLDOWN,
  CLASS_SCORE_MULT,
} from "../../systems/EndlessScaling";
import { Enemy, GOBLIN_CONFIG, ORC_CONFIG } from "../../entities/Enemy";

const mkEnemy = (cfg = GOBLIN_CONFIG) => new Enemy(0, 0, cfg);

// ── endlessScalingTier ───────────────────────────────────────────────────────

describe("endlessScalingTier", () => {
  it("retorna 0 para depth <= ENDLESS_START_DEPTH", () => {
    expect(endlessScalingTier(1)).toBe(0);
    expect(endlessScalingTier(60)).toBe(0);
  });

  it("tier 1 para depths 61-65", () => {
    expect(endlessScalingTier(61)).toBe(1);
    expect(endlessScalingTier(65)).toBe(1);
  });

  it("tier 2 para depths 66-70", () => {
    expect(endlessScalingTier(66)).toBe(2);
    expect(endlessScalingTier(70)).toBe(2);
  });

  it("tier 10 para depth 110", () => {
    expect(endlessScalingTier(110)).toBe(10);
  });
});

// ── applyEndlessScaling ──────────────────────────────────────────────────────

describe("applyEndlessScaling", () => {
  it("não muda inimigos no modo normal (depth <= 60)", () => {
    const e = mkEnemy();
    const baseHp  = e.stats.hp;
    const baseAtk = e.stats.attack;
    applyEndlessScaling([e], 60);
    expect(e.stats.hp).toBe(baseHp);
    expect(e.stats.attack).toBe(baseAtk);
  });

  it("tier 1: hp x1.3, atk +2", () => {
    const e = mkEnemy(); // hp=10, atk=2
    applyEndlessScaling([e], 61);
    expect(e.stats.maxHp).toBe(13);
    expect(e.stats.hp).toBe(13);
    expect(e.stats.attack).toBe(4);
  });

  it("tier 2: hp x1.3^2, atk +4", () => {
    const e = mkEnemy(); // hp=10, atk=2
    applyEndlessScaling([e], 66);
    expect(e.stats.maxHp).toBe(Math.round(10 * 1.3 * 1.3));
    expect(e.stats.attack).toBe(6);
  });

  it("aplica em múltiplos inimigos", () => {
    const enemies = [mkEnemy(GOBLIN_CONFIG), mkEnemy(ORC_CONFIG)];
    applyEndlessScaling(enemies, 61);
    expect(enemies[0]!.stats.attack).toBe(4);   // 2+2
    expect(enemies[1]!.stats.attack).toBe(6);   // 4+2
  });
});

// ── endlessBossCooldown ──────────────────────────────────────────────────────

describe("endlessBossCooldown", () => {
  it("retorna base fora do endless", () => {
    expect(endlessBossCooldown(1.0, 60)).toBeCloseTo(1.0);
  });

  it("reduz 0.1 por tier", () => {
    expect(endlessBossCooldown(1.0, 61)).toBeCloseTo(0.9);
    expect(endlessBossCooldown(1.0, 66)).toBeCloseTo(0.8);
  });

  it("não cai abaixo do mínimo", () => {
    expect(endlessBossCooldown(0.4, 200)).toBe(ENDLESS_MIN_COOLDOWN);
  });
});

// ── calcEndlessScore ─────────────────────────────────────────────────────────

describe("calcEndlessScore", () => {
  it("kills=0 retorna floorBonus (não zera)", () => {
    expect(calcEndlessScore(100, 0, undefined)).toBe(1000);
  });

  it("score base sem classe", () => {
    // floorBonus(100) + 100*50*1.0 = 1000 + 5000 = 6000
    expect(calcEndlessScore(100, 50, undefined)).toBe(6000);
  });

  it("guerreiro mult 1.0", () => {
    expect(calcEndlessScore(100, 50, "guerreiro")).toBe(6000);
  });

  it("mago mult 1.5", () => {
    // 1000 + 100*50*1.5 = 8500
    expect(calcEndlessScore(100, 50, "mago")).toBe(8500);
  });

  it("bandoleiro mult 1.4", () => {
    // 1000 + 100*50*1.4 = 8000
    expect(calcEndlessScore(100, 50, "bandoleiro")).toBe(8000);
  });

  it("todos os multiplicadores definidos são > 0", () => {
    const classIds = Object.keys(CLASS_SCORE_MULT) as Array<keyof typeof CLASS_SCORE_MULT>;
    for (const id of classIds) {
      expect(CLASS_SCORE_MULT[id]).toBeGreaterThan(0);
    }
  });
});

// ── ENDLESS_START_DEPTH sanity ────────────────────────────────────────────────

describe("ENDLESS_START_DEPTH", () => {
  it("é 60 (fim do primeiro ciclo completo)", () => {
    expect(ENDLESS_START_DEPTH).toBe(60);
  });
});
