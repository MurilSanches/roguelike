import { COLOR } from "./colors";
import type { EliteModifier, EnemyKind } from "../entities/Enemy";

// ── world ─────────────────────────────────────────────────────────
export const WORLD_W = 80;
export const WORLD_H = 50;

// ── combat ────────────────────────────────────────────────────────
export const ATTACK_TELEGRAPH_S = 0.75;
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
export const PLAYER_CRIT_BONUS_MULT = 1.0;

// ── camera ────────────────────────────────────────────────────────
export const BOSS_ZOOM_IN      = 2.5;
export const ZOOM_TRANS_MS     = 1400;
export const SHAKE_MS          = 160;
export const SHAKE_BOSS_MS     = 280;
export const SHAKE_INT         = 0.0048;
export const SHAKE_BOSS_INT    = 0.0108;
export const MELEE_HIT_TINT_MS = 150;
export const KILL_ZOOM_SCALE   = 1.05;
export const KILL_ZOOM_MS      = 200;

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

// ── boss phase 2/3 cooldowns ──────────────────────────────────────
export const LICH_PHASE2_COOLDOWN_S         = 0.55;
export const LICH_PHASE3_COOLDOWN_S         = 0.45;
export const GOBLIN_KING_PHASE2_COOLDOWN_S  = 0.40;
export const GOBLIN_KING_PHASE3_COOLDOWN_S  = 0.30;
export const TROLL_KING_PHASE2_COOLDOWN_S   = 0.70;
export const TROLL_KING_PHASE3_COOLDOWN_S   = 0.65;
export const GHOST_KING_PHASE2_COOLDOWN_S   = 0.45;
export const GHOST_KING_PHASE3_COOLDOWN_S   = 0.35;
export const SUN_WUKONG_PHASE2_COOLDOWN_S   = 0.40;
export const SUN_WUKONG_PHASE3_COOLDOWN_S   = 0.35;
export const JIANGSHI_PHASE2_COOLDOWN_S     = 0.40;
export const JIANGSHI_PHASE3_COOLDOWN_S     = 0.30;
export const KUN_PHASE2_COOLDOWN_S          = 0.65;
export const KUN_PHASE3_COOLDOWN_S          = 0.55;
export const ORC_KING_PHASE2_COOLDOWN_S     = 0.60;
export const ORC_KING_PHASE3_COOLDOWN_S     = 0.50;
export const DRAGON_PHASE3_COOLDOWN_S       = 0.80;

// ── boss HP phase thresholds ──────────────────────────────────────
export const BOSS_PHASE2_HP = 0.60;
export const BOSS_PHASE3_HP = 0.30;
export const DRAGON_PHASE2_HP = 0.66;
export const DRAGON_PHASE3_HP = 0.33;

// ── boss special cooldowns (turns) ────────────────────────────────
// goblin king
export const GK_ROCK_THROW_CD    = 3;
export const GK_WAR_CRY_CD       = 5;
export const GK_DOUBLE_STRIKE_CD = 3;
export const GK_MINE_FIELD_CD    = 4;
export const GK_FRENZY_CD        = 6;
export const GK_SACRIFICE_CD     = 4;
// ghost king
export const GHOST_SOUL_DRAIN_CD   = 3;
export const GHOST_POLTERGEIST_CD  = 4;
export const GHOST_WAIL_AOE_CD     = 4;
export const GHOST_SPIRIT_SPLIT_CD = 5;
export const GHOST_WRAITHFORM_CD   = 7;
export const GHOST_BANSHEE_CD      = 5;
// sun wukong
export const SW_STAFF_SPIN_CD   = 4;
export const SW_CLOUD_STEP_CD   = 4;
export const SW_STAFF_EXTEND_CD = 3;
export const SW_CLONE_72_CD     = 6;
export const SW_HAVOC_CD        = 5;
export const SW_GOLDEN_SLAM_CD  = 7;
// orc king
export const OK_BOULDER_CD      = 3;
export const OK_BATTLE_CRY_CD   = 5;
export const OK_SUMMON_ORCS_CD  = 5;
export const OK_CLEAVE_CD       = 3;
export const OK_SHATTER_CD      = 4;
export const OK_RAMPAGE_CD      = 5;
// lich
export const LICH_FROST_NOVA_CD  = 3;
export const LICH_SOUL_RIP_CD    = 3;
export const LICH_NECRO_SURGE_CD = 5;
export const LICH_DEATH_COIL_CD  = 4;
export const LICH_TRIPLE_CD      = 6;
export const LICH_PRISON_CD      = 5;
// jiangshi
export const JI_QI_DRAIN_CD       = 2;
export const JI_HOP_COMBO_CD      = 4;
export const JI_BLOOD_MISSILE_CD  = 3;
export const JI_SUMMON_CD         = 5;
export const JI_CURSE_DEF_CD      = 5;
export const JI_BLOOD_NOVA_CD     = 4;
export const JI_STIFFNESS_CD      = 5;
// troll king
export const TK_TREE_SMASH_CD     = 3;
export const TK_EARTHQUAKE_CD     = 6;
export const TK_BOULDER_ROLL_CD   = 4;
export const TK_WAR_CRY_CD        = 5;
export const TK_EARTH_SPIKE_CD    = 5;
export const TK_GIANT_STOMP_CD    = 4;
// dragon
export const DR_WING_GUST_CD   = 4;
export const DR_CLAW_RAKE_CD   = 3;
export const DR_INFERNO_CD     = 6;
export const DR_ROAR_CD        = 5;
export const DR_MULTI_CD       = 5;
export const DR_METEOR_CD      = 6;
// kun
export const KN_TIDAL_PRESSURE_CD  = 3;
export const KN_WHIRLPOOL_CD       = 4;
export const KN_DEEP_CURRENT_CD    = 3;
export const KN_TSUNAMI_CD         = 5;
export const KN_VOID_WAVE_CD       = 4;
export const KN_ABYSSAL_PULL_CD    = 4;
export const KN_TIDAL_APOCALYPSE_CD = 6;

// ── AI ────────────────────────────────────────────────────────────
export const AI_NOISE_DIST   = 4;
export const AI_NOISE_CHANCE = 0.2;

// ── elite enemies ─────────────────────────────────────────────────
export const ELITE_CHANCE            = 0.12;
export const ELITE_REGEN_INTERVAL_S  = 3;

// ── economy ───────────────────────────────────────────────────────
export const MAX_POTIONS = 5;
export const ELITE_EXPLOSION_DMG     = 3;

export const ELITE_MODIFIER_LABEL: Record<EliteModifier, string> = {
  veloz:       "Veloz",
  blindado:    "Blindado",
  explosivo:   "Explosivo",
  regenerador: "Regenerador",
  espinhoso:   "Espinhoso",
};

// ── enemy lookup maps ─────────────────────────────────────────────
export const ENEMY_RECOVERY_S: Record<EnemyKind, number> = {
  goblin:          0.35,
  orc:             0.55,
  troll:           0.80,
  skeleton:        0.45,
  archer:          0.40,
  ghost:           0.30,
  skeleton_triple: 0.55,
  skeleton_reaper: 0.65,
  necromancer:     0.50,
  goblin_king:     0.25,
  orc_king:        0.35,
  troll_king:      0.50,
  ghost_king:      0.25,
  lich:            0.30,
  dragon:          0.40,
  long:            0.45,
  fenghuang:       0.35,
  qilin:           0.55,
  pixiu:           0.50,
  nine_tail_fox:   0.30,
  nian:            0.60,
  nine_head_bird:  0.45,
  sun_wukong:      0.25,
  jiangshi:        0.30,
  kun:             0.50,
};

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
  goblin:          1.30,
  orc:             1.50,
  troll:           1.69,
  skeleton:        1.30,
  lich:            1.63,
  dragon:          1.95,
  archer:          1.17,
  ghost:           1.37,
  skeleton_triple: 1.30,
  skeleton_reaper: 1.56,
  necromancer:     1.43,
  goblin_king:     1.56,
  orc_king:        1.82,
  troll_king:      2.08,
  ghost_king:      1.69,
  long:            1.43,
  fenghuang:       1.37,
  qilin:           1.56,
  pixiu:           1.30,
  nine_tail_fox:   1.24,
  nian:            1.76,
  nine_head_bird:  1.50,
  sun_wukong:      1.95,
  jiangshi:        1.82,
  kun:             2.08,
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

// ── class abilities ───────────────────────────────────────────────
export const BERSERKER_ATK      = 4;
export const BERSERKER_DEF_COST = 2;
export const BERSERKER_DURATION = 3.0;
export const FIREBALL_DMG       = 6;
export const BLINK_DIST         = 3;
export const IADO_RANGE         = 3;
export const BARDO_HEAL_AMT     = 5;
export const TAUNT_RADIUS       = 3;
export const TAUNT_DURATION     = 2.0;
export const SMOKE_DURATION     = 3.0;
export const ARROW_TRAP_DMG     = 6;
export const MULTI_SHOT_HIT_MULT = 1.0; // Tiro Múltiplo damage multiplier (normal damage)

// ── Fase 3 — Class Identity ───────────────────────────────────────────────
export const BLOCK_ABSORB_RATIO    = 0.60;
export const BLOCK_REFLECT_DMG     = 1;
export const IAIJUTSU_DAMAGE_MULT  = 2.0;
export const CADENCE_RHYTHM_TURNS  = 3;
export const CADENCE_ATK_BONUS     = 3;
export const COMBO_MAX_STACK       = 4;
export const COMBO_BONUS_PER_STACK = 0.25;
export const SHADOW_STAND_TURNS    = 2;

/** [skill1CdSecs, skill2CdSecs] per class */
export const ABILITY_CD: Record<string, readonly [number, number]> = {
  guerreiro:  [4,  15],
  arqueiro:   [5,   8],
  mago:       [5,  10],
  samurai:    [4,   8],
  bardo:      [12, 20],
  bandoleiro: [8,   5],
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
