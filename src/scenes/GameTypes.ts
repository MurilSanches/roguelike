import * as Phaser from "phaser";
import type { Enemy } from "../entities/Enemy";

export interface PendingAttack {
  attacker: Enemy;
  targetTiles: ReadonlyArray<{ x: number; y: number }>;
  elapsed: number;
  /** Atraso inicial em segundos. Criador deve inicializar elapsed = -(startDelay ?? 0). */
  startDelay?: number;
  duration: number;
  isRanged: boolean;
  kind?: "breath" | "spread" | "curse" | "charge" | "dragon_fire" | "tail_sweep" | "scythe" | "rush" | "radial" | "haunt" | "eight_dir" | "wave"
      | "dash_attack" | "knockback_slam" | "ground_stomp" | "bone_spear" | "wail" | "suppression"
      // fase 2B
      | "rock_throw" | "soul_drain" | "wail_aoe" | "banshee_shriek"
      | "staff_spin" | "staff_extend" | "clone_72" | "golden_staff_slam"
      | "hurl_boulder" | "cleave_arc" | "ground_shatter" | "rampage"
      | "frost_nova" | "soul_rip" | "death_coil" | "triple_cast_aoe"
      | "qi_drain" | "hop_combo" | "blood_missile" | "blood_nova"
      | "tree_smash" | "boulder_roll" | "earth_spike_floor" | "giant_stomp"
      | "wing_gust" | "claw_rake" | "inferno" | "multi_breath" | "meteor_rain"
      | "tidal_pressure" | "deep_current" | "sea_surge" | "tsunami" | "void_wave" | "tidal_apocalypse"
      // nordic
      | "shield_bash" | "frenzy_strike" | "spear_throw" | "ice_slam"
      | "serpent_wave" | "serpent_tail" | "serpent_coil" | "venom_storm"
      | "hammer_throw" | "lightning_strike" | "chain_lightning" | "mjolnir_spin"
      | "illusion_attack" | "chaos_field";
  healAttackerFlat?: number;
}

export interface Projectile {
  attacker: Enemy;
  targetTile: { x: number; y: number };
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  elapsed: number;
  duration: number;
  go: Phaser.GameObjects.Rectangle;
}

export interface BurningTile {
  x: number;
  y: number;
  remaining: number;
  tick: number;
  go: Phaser.GameObjects.Rectangle;
}
