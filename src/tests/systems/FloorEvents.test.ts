import { describe, expect, it } from "vitest";
import { rollFloorEvents, BLESSING_LABELS, CURSE_LABELS, type BlessingKind, type CurseKind } from "../../systems/FloorEvents";
import { mulberry32 } from "../../utils/rng";

describe("rollFloorEvents", () => {
  it("returns all fields", () => {
    const rng = mulberry32(12345);
    const ev = rollFloorEvents(rng, 3);
    expect(typeof ev.hasAltarRoom).toBe("boolean");
    expect(typeof ev.hasFleetingMerchant).toBe("boolean");
    expect(typeof ev.hasBloodPortal).toBe("boolean");
    expect(ev.blessing === null || typeof ev.blessing === "string").toBe(true);
    expect(ev.curse    === null || typeof ev.curse    === "string").toBe(true);
  });

  it("no altar on depth 1", () => {
    for (let s = 0; s < 100; s++) {
      const ev = rollFloorEvents(mulberry32(s), 1);
      expect(ev.hasAltarRoom).toBe(false);
    }
  });

  it("no blood portal on boss floor", () => {
    for (let s = 0; s < 100; s++) {
      const ev = rollFloorEvents(mulberry32(s), 5);
      expect(ev.hasBloodPortal).toBe(false);
    }
  });

  it("no blood portal when no previous boss exists", () => {
    for (let s = 0; s < 100; s++) {
      const ev = rollFloorEvents(mulberry32(s), 3);
      // depth 3 — prevBossDepth = 0, so no blood portal
      expect(ev.hasBloodPortal).toBe(false);
    }
  });

  it("blood portal possible after first boss floor", () => {
    let seen = false;
    for (let s = 0; s < 500; s++) {
      const ev = rollFloorEvents(mulberry32(s), 7);
      if (ev.hasBloodPortal) { seen = true; break; }
    }
    expect(seen).toBe(true);
  });

  it("blessing and curse are valid kinds or null", () => {
    const blessings = new Set<string>(["speed", "shield", "arcane"]);
    const curses    = new Set<string>(["darkness", "blood", "confusion"]);
    for (let s = 0; s < 200; s++) {
      const ev = rollFloorEvents(mulberry32(s), 4);
      if (ev.blessing !== null) expect(blessings.has(ev.blessing)).toBe(true);
      if (ev.curse    !== null) expect(curses.has(ev.curse)).toBe(true);
    }
  });

  it("is deterministic for same seed+depth", () => {
    const ev1 = rollFloorEvents(mulberry32(9999), 12);
    const ev2 = rollFloorEvents(mulberry32(9999), 12);
    expect(ev1).toEqual(ev2);
  });

  it("differs for different seeds", () => {
    let differs = false;
    for (let s = 0; s < 50; s++) {
      const a = rollFloorEvents(mulberry32(s), 8);
      const b = rollFloorEvents(mulberry32(s + 1000), 8);
      if (JSON.stringify(a) !== JSON.stringify(b)) { differs = true; break; }
    }
    expect(differs).toBe(true);
  });
});

describe("BLESSING_LABELS", () => {
  it("has label for every BlessingKind", () => {
    const kinds: BlessingKind[] = ["speed", "shield", "arcane"];
    for (const k of kinds) expect(typeof BLESSING_LABELS[k]).toBe("string");
  });
});

describe("CURSE_LABELS", () => {
  it("has label for every CurseKind", () => {
    const kinds: CurseKind[] = ["darkness", "blood", "confusion"];
    for (const k of kinds) expect(typeof CURSE_LABELS[k]).toBe("string");
  });
});
