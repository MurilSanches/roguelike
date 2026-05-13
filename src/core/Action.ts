import type { Vec2 } from "../utils/math";
import type { EnemyKind } from "../entities/Enemy";

export type Action =
  | { kind: "wait" }
  | { kind: "move"; dx: number; dy: number }
  | { kind: "attack"; target: Vec2 }
  | { kind: "summon"; pos: Vec2; enemyKind?: EnemyKind }
  | { kind: "aoe"; radius: number }
  | { kind: "spread" }
  | { kind: "curse"; radius: number }
  | { kind: "breath"; target: Vec2 }
  | { kind: "charge"; target: Vec2 }
  | { kind: "teleport"; pos: Vec2 }
  | { kind: "tail_sweep"; target: Vec2 }
  | { kind: "bone_barrier" }
  | { kind: "hex" }
  | { kind: "scythe"; target: Vec2 }
  | { kind: "revive"; pos: Vec2; enemyKind: EnemyKind }
  | { kind: "rush"; target: Vec2 }
  | { kind: "radial" }
  | { kind: "haunt"; radius: number }
  | { kind: "eight_dir" }                      // nine_head_bird: 8-dir telegraphed
  | { kind: "spawn_clones" }                   // nine_tail_fox: summon 2 fake clones
  | { kind: "charge_dark"; target: Vec2 }      // nian: charge 3 tiles when dark
  | { kind: "jump_attack"; target: Vec2 }      // jiangshi: leap 3 tiles
  | { kind: "wave"; dir: Vec2 }                // kun: line wave attack
  | { kind: "transform" }                      // sun_wukong: copy player stats 3 turns
  // ── fase 2: behavioral uniqueness ────────────────────────────────────────
  | { kind: "dash_attack"; target: Vec2 }      // goblin: dash 2 tiles + attack
  | { kind: "knockback_slam"; target: Vec2 }   // orc: adjacent hit + pushes player back
  | { kind: "ground_stomp" }                   // troll: 8-neighbor aoe when hp<50%
  | { kind: "bone_spear"; dir: Vec2 }          // skeleton: 3-tile line in dir
  | { kind: "wail"; radius: number }           // ghost: slow in radius
  | { kind: "suppression"; target: Vec2 }      // archer: ranged + 2-turn slow
  | { kind: "curse_hex" }                      // necromancer: invert controls
  // ── fase 2B: boss overhaul ────────────────────────────────────────────────
  // goblin king
  | { kind: "rock_throw"; target: Vec2 }
  | { kind: "war_cry" }
  | { kind: "double_strike"; target: Vec2 }
  | { kind: "mine_field" }
  | { kind: "frenzy" }
  | { kind: "sacrifice" }
  // ghost king
  | { kind: "soul_drain"; target: Vec2 }
  | { kind: "poltergeist"; dir: Vec2 }
  | { kind: "wail_aoe"; radius: number }
  | { kind: "spirit_split" }
  | { kind: "possession" }
  | { kind: "wraithform" }
  | { kind: "banshee_shriek"; radius: number }
  // sun wukong
  | { kind: "staff_spin" }
  | { kind: "cloud_step" }
  | { kind: "staff_extend"; dir: Vec2 }
  | { kind: "clone_72" }
  | { kind: "havoc" }
  | { kind: "golden_staff_slam"; radius: number }
  // orc king
  | { kind: "hurl_boulder"; target: Vec2 }
  | { kind: "battle_cry" }
  | { kind: "summon_orcs" }
  | { kind: "cleave_arc"; dir: Vec2 }
  | { kind: "ground_shatter" }
  | { kind: "adrenaline_rush" }
  | { kind: "rampage" }
  | { kind: "call_to_arms" }
  // lich
  | { kind: "frost_nova"; radius: number }
  | { kind: "soul_rip"; target: Vec2 }
  | { kind: "necro_surge" }
  | { kind: "death_coil"; t1: Vec2; t2: Vec2 }
  | { kind: "triple_cast" }
  | { kind: "bone_prison" }
  | { kind: "phylactery_spawn" }
  // jiangshi
  | { kind: "qi_drain" }
  | { kind: "hop_combo"; target: Vec2 }
  | { kind: "blood_missile"; target: Vec2 }
  | { kind: "summon_jiangshi_action" }
  | { kind: "curse_defense" }
  | { kind: "blood_nova"; radius: number }
  | { kind: "stiffness_field" }
  // troll king
  | { kind: "tree_smash"; dir: Vec2 }
  | { kind: "earthquake" }
  | { kind: "boulder_roll"; dir: Vec2 }
  | { kind: "war_cry_troll" }
  | { kind: "earth_spike_floor" }
  | { kind: "giant_stomp" }
  // dragon
  | { kind: "wing_gust" }
  | { kind: "claw_rake"; dir: Vec2 }
  | { kind: "inferno"; radius: number }
  | { kind: "dragon_roar" }
  | { kind: "multi_breath" }
  | { kind: "meteor_rain" }
  // kun
  | { kind: "tidal_pressure"; radius: number }
  | { kind: "whirlpool" }
  | { kind: "deep_current"; dir: Vec2 }
  | { kind: "sea_surge" }
  | { kind: "summon_sea" }
  | { kind: "crushing_depth" }
  | { kind: "tsunami"; dir: Vec2 }
  | { kind: "void_wave"; dir: Vec2 }
  | { kind: "abyssal_pull" }
  | { kind: "tidal_apocalypse" }
  // ── fase 24: bioma nórdico — inimigos ────────────────────────────────────
  | { kind: "shield_bash"; target: Vec2 }        // viking: knockback + stun
  | { kind: "frenzy_strike"; target: Vec2 }      // viking: double hit when below 40% hp
  | { kind: "spear_throw"; target: Vec2 }        // valkyrie: ranged 2-tile
  | { kind: "ice_slam"; radius: number }          // ice_jotun: aoe melee
  | { kind: "pack_howl" }                        // fenrir_wolf: atk buff nearby wolves
  // ── fase 24: bioma nórdico — bosses ──────────────────────────────────────
  // midgard_serpente
  | { kind: "serpent_wave"; dir: Vec2 }
  | { kind: "serpent_coil" }
  | { kind: "poison_border" }
  | { kind: "venom_storm"; radius: number }
  | { kind: "serpent_tail"; target: Vec2 }
  // thor
  | { kind: "hammer_throw"; target: Vec2 }
  | { kind: "lightning_strike"; target: Vec2 }
  | { kind: "chain_lightning"; target: Vec2 }
  | { kind: "summon_valkyries" }
  | { kind: "storm_form" }
  | { kind: "mjolnir_spin"; radius: number }
  // loki
  | { kind: "spawn_loki_clones" }
  | { kind: "loki_swap" }
  | { kind: "control_hex" }
  | { kind: "illusion_attack"; target: Vec2 }
  | { kind: "chaos_field"; radius: number }
  | { kind: "true_form" }
  // ── fase 27: shadow-exclusive actions ─────────────────────────────────────
  | { kind: "shadow_teleport" }              // Lich Shadow: instant blink, no telegraph
  | { kind: "double_breath"; target: Vec2 }; // Dragon Shadow: two consecutive breaths

export const ACTION_WAIT: Action = { kind: "wait" };
