import type { Rng } from "../utils/rng";

export type BlessingKind = "speed" | "shield" | "arcane";
export type CurseKind    = "darkness" | "blood" | "confusion";

export const BLESSING_LABELS: Record<BlessingKind, string> = {
  speed:  "Bênção da Velocidade",
  shield: "Bênção do Escudo",
  arcane: "Bênção Arcana",
};

export const CURSE_LABELS: Record<CurseKind, string> = {
  darkness:  "Trevas",
  blood:     "Maldição de Sangue",
  confusion: "Confusão",
};

export interface FloorEvents {
  blessing:            BlessingKind | null;
  curse:               CurseKind    | null;
  hasAltarRoom:        boolean;
  hasFleetingMerchant: boolean;
  hasBloodPortal:      boolean;
}

const BLESSINGS: BlessingKind[] = ["speed", "shield", "arcane"];
const CURSES:    CurseKind[]    = ["darkness", "blood", "confusion"];

export const rollFloorEvents = (rng: Rng, depth: number): FloorEvents => {
  const prevBossDepth = Math.floor((depth - 1) / 5) * 5;
  return {
    blessing:            rng.next() < 0.35 ? rng.pick(BLESSINGS) : null,
    curse:               rng.next() < 0.35 ? rng.pick(CURSES)    : null,
    hasAltarRoom:        depth >= 2 && rng.next() < 0.30,
    hasFleetingMerchant: rng.next() < 0.25,
    hasBloodPortal:      depth % 5 !== 0 && prevBossDepth > 0 && rng.next() < 0.20,
  };
};
