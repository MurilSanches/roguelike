import type { Vec2 } from "../utils/math";
import type { Rng } from "../utils/rng";

export type NpcKind =
  // Medieval
  | "merchant" | "blacksmith" | "priestess" | "elder" | "witch"
  | "stranger" | "barkeep" | "shady_guy" | "captain" | "dwarf"
  | "jester" | "king" | "gypsy" | "beggar" | "minstrel"
  | "guard" | "fairy" | "barmaid"
  // Elemental
  | "fire_knight" | "water_priestess" | "wind_hashashin"
  | "crystal_mauler" | "leaf_ranger" | "ground_monk" | "metal_bladekeeper";

export interface NPC {
  readonly gridPos: Vec2;
  kind: NpcKind;
  interacted: boolean;
}

export const NPC_DISPLAY_NAME: Record<NpcKind, string> = {
  merchant:          "Mercador",
  blacksmith:        "Ferreiro",
  priestess:         "Sacerdotisa",
  elder:             "Anciao",
  witch:             "Bruxa",
  stranger:          "Estranho",
  barkeep:           "Taberneiro",
  shady_guy:         "Figura Sombria",
  captain:           "Capitao",
  dwarf:             "Anao",
  jester:            "Bobo da Corte",
  king:              "Rei",
  gypsy:             "Cigana",
  beggar:            "Mendigo",
  minstrel:          "Menestrel",
  guard:             "Guarda",
  fairy:             "Fada",
  barmaid:           "Garconete",
  fire_knight:       "Cavaleiro do Fogo",
  water_priestess:   "Sacerdotisa das Aguas",
  wind_hashashin:    "Assassino do Vento",
  crystal_mauler:    "Golpeador de Cristal",
  leaf_ranger:       "Guardiao das Folhas",
  ground_monk:       "Monge da Terra",
  metal_bladekeeper: "Guardiao da Lamina",
};

export const NPC_COLOR: Record<NpcKind, number> = {
  merchant:          0xffd700,
  blacksmith:        0xcc6600,
  priestess:         0xffaaff,
  elder:             0xaaaaff,
  witch:             0x9933cc,
  stranger:          0x888888,
  barkeep:           0xcc8844,
  shady_guy:         0x443355,
  captain:           0x3366cc,
  dwarf:             0x996633,
  jester:            0xff44aa,
  king:              0xffdd00,
  gypsy:             0xff6699,
  beggar:            0x776655,
  minstrel:          0x44ccaa,
  guard:             0x4488cc,
  fairy:             0xaaffee,
  barmaid:           0xff9966,
  fire_knight:       0xff4400,
  water_priestess:   0x44aaff,
  wind_hashashin:    0x88ddcc,
  crystal_mauler:    0x88aaff,
  leaf_ranger:       0x44cc44,
  ground_monk:       0xaa8844,
  metal_bladekeeper: 0x88aacc,
};

export const makeNpc = (x: number, y: number, kind: NpcKind): NPC => ({
  gridPos: { x, y },
  kind,
  interacted: false,
});

// NPC pools by depth tier — merchant excluded (uses prop system)
export const NPC_POOL_EARLY: NpcKind[] = [
  "elder", "witch", "barkeep", "beggar", "barmaid", "guard", "stranger",
];
export const NPC_POOL_MID: NpcKind[] = [
  "blacksmith", "priestess", "captain", "dwarf", "jester", "gypsy", "minstrel",
];
export const NPC_POOL_LATE: NpcKind[] = [
  "shady_guy", "fairy", "king",
];
export const NPC_POOL_ELEMENTAL: NpcKind[] = [
  "fire_knight", "water_priestess", "wind_hashashin",
  "crystal_mauler", "leaf_ranger", "ground_monk", "metal_bladekeeper",
];

export const pickNpcKind = (depth: number, rng: Rng, used: Set<NpcKind>): NpcKind => {
  const pool: NpcKind[] = [...NPC_POOL_EARLY];
  if (depth >= 4) pool.push(...NPC_POOL_MID);
  if (depth >= 10) pool.push(...NPC_POOL_LATE);
  if (depth >= 8) pool.push(...NPC_POOL_ELEMENTAL);

  const available = pool.filter(k => !used.has(k));
  if (available.length === 0) return rng.pick(pool);
  return rng.pick(available);
};
