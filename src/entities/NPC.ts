export type { NpcKind } from "./NPCConfig";
export { NPC_DISPLAY_NAME, NPC_COLOR, NPC_POOL_EARLY, NPC_POOL_MID, NPC_POOL_LATE, NPC_POOL_ELEMENTAL } from "./NPCConfig";

import type { NpcKind } from "./NPCConfig";
import { NPC_POOL_EARLY, NPC_POOL_MID, NPC_POOL_LATE, NPC_POOL_ELEMENTAL } from "./NPCConfig";
import type { Vec2 } from "../utils/math";
import type { Rng } from "../utils/rng";

export interface NPC {
  readonly gridPos: Vec2;
  kind: NpcKind;
  interacted: boolean;
}

export const makeNpc = (x: number, y: number, kind: NpcKind): NPC => ({
  gridPos: { x, y },
  kind,
  interacted: false,
});

export const pickNpcKind = (depth: number, rng: Rng, used: Set<NpcKind>): NpcKind => {
  const pool: NpcKind[] = [...NPC_POOL_EARLY];
  if (depth >= 4) pool.push(...NPC_POOL_MID);
  if (depth >= 10) pool.push(...NPC_POOL_LATE);
  if (depth >= 8) pool.push(...NPC_POOL_ELEMENTAL);

  const available = pool.filter(k => !used.has(k));
  if (available.length === 0) return rng.pick(pool);
  return rng.pick(available);
};
