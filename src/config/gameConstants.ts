import { COLOR } from "./colors";
import type { EnemyKind } from "../entities/Enemy";

// ── world ─────────────────────────────────────────────────────────
export const WORLD_W = 60;
export const WORLD_H = 36;

// ── combat ────────────────────────────────────────────────────────
export const ATTACK_TELEGRAPH_S = 0.6;
export const BUFF_ATK            = 3;
export const BUFF_SECONDS        = 10;
export const FURY_SECONDS        = 5;
export const TANK_DEF            = 2;
export const TANK_SECONDS        = 5;
export const SHIELD_TEMP_HP      = 8;
export const AGILITY_TURNS       = 3;
export const BOW_RANGE           = 6;
export const GAME_OVER_DELAY     = 800;
export const ROLL_DISTANCE       = 2;
export const ROLL_COOLDOWN_TURNS  = 3;
export const TORCH_LIGHT_RADIUS  = 3;
export const ENEMY_CRIT_CHANCE   = 0.10;
export const ENEMY_CRIT_BONUS_MULT = 0.5;

// ── camera ────────────────────────────────────────────────────────
export const BOSS_ZOOM_IN    = 2.5;
export const ZOOM_TRANS_MS   = 1400;
export const SHAKE_MS        = 160;
export const SHAKE_BOSS_MS   = 280;
export const SHAKE_INT       = 0.004;
export const SHAKE_BOSS_INT  = 0.009;

// ── projectiles ───────────────────────────────────────────────────
export const PROJ_SPEED_TILES = 10;
export const PROJ_MIN_S       = 0.12;
export const PROJ_SIZE_PX     = 6;

// ── arrows / specials ─────────────────────────────────────────────
export const ARROW_PICKUP_COUNT = 3;
export const ARROW_POISON_TURNS = 4;
export const ARROW_POISON_DMG   = 2;
export const ARROW_FIRE_SPLASH  = 3;

// ── dragon ────────────────────────────────────────────────────────
export const DRAGON_PHASE2_INVULN_S         = 2.0;
export const DRAGON_FIRE_SECONDS            = 10;
export const DRAGON_FIRE_TICK_S             = 1;
export const DRAGON_FIRE_DAMAGE             = 2;
export const DRAGON_AGGRO_COOLDOWN_S        = 0.6;
export const DRAGON_CHARGE_TELEGRAPH_S      = 0.75;
export const DRAGON_TAIL_TELEGRAPH_S        = 0.65;
export const DRAGON_ARENA_WAVE_TELEGRAPH_S  = 0.85;
export const DRAGON_ARENA_WAVE_GAP_S        = 0.65;

// ── lich ──────────────────────────────────────────────────────────
export const BONE_WALL_TTL_S         = 4.0;
export const LICH_HEX_TURNS          = 2;
export const LICH_SPREAD_RANGE       = 6;
export const LICH_SPREAD_TELEGRAPH_S = 0.8;
export const LICH_CURSE_SLOW_TURNS   = 3;
export const LICH_CURSE_SLOW_MULT    = 1.5;

// ── AI ────────────────────────────────────────────────────────────
export const AI_NOISE_DIST   = 4;
export const AI_NOISE_CHANCE = 0.2;

// ── enemy lookup maps ─────────────────────────────────────────────
export const ENEMY_COOLDOWN_S: Record<EnemyKind, number> = {
  goblin:          0.55,
  orc:             0.80,
  troll:           1.00,
  skeleton:        0.65,
  lich:            0.90,
  dragon:          1.10,
  archer:          0.60,
  ghost:           0.50,
  skeleton_triple: 0.75,
  skeleton_reaper: 0.70,
  necromancer:     0.85,
  goblin_king:     0.50,
  orc_king:        0.75,
  troll_king:      0.90,
  ghost_king:      0.55,
  long:            0.70,
  fenghuang:       0.55,
  qilin:           0.75,
  pixiu:           0.65,
  nine_tail_fox:   0.50,
  nian:            0.80,
  nine_head_bird:  0.70,
  sun_wukong:      0.50,
  jiangshi:        0.55,
  kun:             0.85,
};

export const ENEMY_SCALE_MAP: Record<EnemyKind, number> = {
  goblin:          1.00,
  orc:             1.15,
  troll:           1.30,
  skeleton:        1.00,
  lich:            1.25,
  dragon:          1.50,
  archer:          0.90,
  ghost:           1.05,
  skeleton_triple: 1.00,
  skeleton_reaper: 1.20,
  necromancer:     1.10,
  goblin_king:     1.20,
  orc_king:        1.40,
  troll_king:      1.60,
  ghost_king:      1.30,
  long:            1.10,
  fenghuang:       1.05,
  qilin:           1.20,
  pixiu:           1.00,
  nine_tail_fox:   0.95,
  nian:            1.35,
  nine_head_bird:  1.15,
  sun_wukong:      1.50,
  jiangshi:        1.40,
  kun:             1.60,
};

export const ENEMY_PARTICLE_COLOR: Record<EnemyKind, number> = {
  goblin:          COLOR.GOBLIN_BORDER,
  orc:             COLOR.ORC_BORDER,
  troll:           COLOR.TROLL_BORDER,
  skeleton:        COLOR.SKELETON_BORDER,
  lich:            COLOR.LICH_BORDER,
  dragon:          COLOR.DRAGON_BORDER,
  archer:          COLOR.ARCHER_BORDER,
  ghost:           COLOR.GHOST_BORDER,
  skeleton_triple: COLOR.SKELETON_TRIPLE_BORDER,
  skeleton_reaper: COLOR.SKELETON_REAPER_BORDER,
  necromancer:     COLOR.NECROMANCER_BORDER,
  goblin_king:     COLOR.GOBLIN_KING_BORDER,
  orc_king:        COLOR.ORC_KING_BORDER,
  troll_king:      COLOR.TROLL_KING_BORDER,
  ghost_king:      COLOR.GHOST_KING_BORDER,
  long:            0xcc6600,
  fenghuang:       0xff9900,
  qilin:           0xaaccff,
  pixiu:           0xddbb00,
  nine_tail_fox:   0xffaa44,
  nian:            0x4466cc,
  nine_head_bird:  0xcc3344,
  sun_wukong:      0xffcc00,
  jiangshi:        0x8866bb,
  kun:             0x2277bb,
};

export const ENEMY_LABEL: Record<EnemyKind, string> = {
  goblin:          "goblin",
  orc:             "orc",
  troll:           "troll",
  skeleton:        "esqueleto",
  lich:            "lich",
  dragon:          "dragão",
  archer:          "arqueiro",
  ghost:           "fantasma",
  skeleton_triple: "esqueleto triplo",
  skeleton_reaper: "ceifador",
  necromancer:     "necromante",
  goblin_king:     "Rei Goblin",
  orc_king:        "Rei Orc",
  troll_king:      "Rei Troll",
  ghost_king:      "Rei Fantasma",
  long:            "Lóng",
  fenghuang:       "Fenghuang",
  qilin:           "Qilin",
  pixiu:           "Pixiu",
  nine_tail_fox:   "Raposa das Nove Caudas",
  nian:            "Nian",
  nine_head_bird:  "Ave de Nove Cabeças",
  sun_wukong:      "Sun Wukong",
  jiangshi:        "Jiangshi",
  kun:             "Kun",
};
