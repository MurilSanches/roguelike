import { describe, expect, it } from "vitest";
import {
  addXp,
  createProgress,
  xpToNext,
} from "../../entities/PlayerProgress";

describe("PlayerProgress", () => {
  it("createProgress retorna level 1 com valores iniciais", () => {
    const p = createProgress();
    expect(p.level).toBe(1);
    expect(p.xp).toBe(0);
    expect(p.kills).toBe(0);
    expect(p.depth).toBe(1);
  });

  it("xpToNext cresce a cada nivel", () => {
    expect(xpToNext(1)).toBe(15);
    expect(xpToNext(2)).toBeGreaterThan(xpToNext(1));
    expect(xpToNext(3)).toBeGreaterThan(xpToNext(2));
  });

  it("addXp sem level up retorna leveled=false", () => {
    const p = createProgress();
    const r = addXp(p, 5);
    expect(r.leveled).toBe(false);
    expect(p.xp).toBe(5);
    expect(p.level).toBe(1);
  });

  it("addXp exatamente no threshold faz level up", () => {
    const p = createProgress();
    const r = addXp(p, p.xpToNext);
    expect(r.leveled).toBe(true);
    expect(p.level).toBe(2);
    expect(r.hpGain).toBe(7);
    expect(r.atkGain).toBe(1);
  });

  it("xp restante apos level up e preservado", () => {
    const p = createProgress();
    const needed = p.xpToNext;
    addXp(p, needed + 3);
    expect(p.xp).toBe(3);
    expect(p.level).toBe(2);
  });

  it("xpToNext atualiza para o proximo nivel apos level up", () => {
    const p = createProgress();
    const oldThreshold = p.xpToNext;
    addXp(p, oldThreshold);
    expect(p.xpToNext).toBe(xpToNext(2));
    expect(p.xpToNext).toBeGreaterThan(oldThreshold);
  });
});
