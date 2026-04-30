/**
 * Central sprite registry. To swap any sprite, change its entry here — nothing
 * else in the codebase needs touching. Each key matches a TEX.* constant.
 *
 * SpriteDef variants:
 *   strip  — animation strip PNG (16×16 frames, scaled 2× to 32×32 at runtime)
 *   icon   — single frame from RPG Maker IconSet (32×32, 16 icons per row)
 *   tile   — programmatic filled rectangle with optional border + ASCII label
 *   circle — programmatic filled circle with border + ASCII label
 */

// ── Undead animation strips ────────────────────────────────────────────────
import boundCadaverUrl    from "../icons/basic asset pack/basic asset pack/Basic Undead Animations/Bound Cadaver/BoundCadaver.png?url";
import brittleArcherUrl   from "../icons/basic asset pack/basic asset pack/Basic Undead Animations/Brittle Archer/BrittleArcher.png?url";
import decrepitBonesUrl   from "../icons/basic asset pack/basic asset pack/Basic Undead Animations/Decrepit Bones/DecrepitBones.png?url";
import ghastlyEyeUrl      from "../icons/basic asset pack/basic asset pack/Basic Undead Animations/Ghastly Eye/GhastlyEye.png?url";
import graveRevenantUrl   from "../icons/basic asset pack/basic asset pack/Basic Undead Animations/Grave Revenant/GraveRevenant.png?url";
import mutilatedStumblerUrl from "../icons/basic asset pack/basic asset pack/Basic Undead Animations/Mutilated Stumbler/MutilatedStumbler.png?url";

// ── Demon animation strips ─────────────────────────────────────────────────
import depravedBlackguardUrl from "../icons/basic asset pack (1)/basic asset pack/Basic Demon Animations/Depraved Blackguard/DepravedBlackguard.png?url";
import antleredRascalUrl    from "../icons/basic asset pack (1)/basic asset pack/Basic Demon Animations/antlered rascal/AntleredRascal.png?url";
import grinningGremlinUrl   from "../icons/basic asset pack (1)/basic asset pack/Basic Demon Animations/grinning gremlin/GrinningGremlin.png?url";
import foulGougerUrl        from "../icons/basic asset pack (1)/basic asset pack/Basic Demon Animations/foul gouger/FoulGouger.png?url";
import warpSkullUrl         from "../icons/basic asset pack (1)/basic asset pack/Basic Demon Animations/warp skull/WarpSkull.png?url";
import clawedAbominationUrl from "../icons/basic asset pack (1)/basic asset pack/Basic Demon Animations/clawed abomination/ClawedAbomination.png?url";
import pitBalorUrl          from "../icons/basic asset pack (1)/basic asset pack/Basic Demon Animations/pit balor/PitBalor.png?url";
import floatingEyeUrl       from "../icons/basic asset pack (1)/basic asset pack/Basic Demon Animations/floating eye/FloatingEye.png?url";

// ── Boss undead strips ─────────────────────────────────────────────────────
import carcassFeederUrl     from "../icons/basic asset pack/basic asset pack/Basic Undead Animations/Carcass Feeder/CarcassFeeder.png?url";

// ── Icon sheet ─────────────────────────────────────────────────────────────
import iconsetUrl from "../icons/RPG Maker MV and MZ/IconSet.png?url";
export const ICONSET_URL = iconsetUrl;

// ── Types ──────────────────────────────────────────────────────────────────

/** Animation strip (64×16, 4 frames × 16×16). Frame 0 = idle. */
export type StripDef = {
  readonly type: "strip";
  readonly url: string;
  readonly frame?: number;
};

/**
 * Single frame from the RPG Maker IconSet (512×4384, 32×32 per icon).
 * index = row * 16 + col
 */
export type IconDef = {
  readonly type: "icon";
  readonly index: number;
};

/** Filled square tile with optional 1-px border and ASCII label. */
export type TileDef = {
  readonly type: "tile";
  readonly fill: number;
  readonly border?: number;
  readonly label?: string;
};

/** Filled circle with border and ASCII label. */
export type CircleDef = {
  readonly type: "circle";
  readonly fill: number;
  readonly border: number;
  readonly label: string;
};

export type SpriteDef = StripDef | IconDef | TileDef | CircleDef;

// ── Registry ───────────────────────────────────────────────────────────────

import { COLOR } from "./colors";
import { TEX } from "./texKeys";

/**
 * Maps every TEX.* key (except TEX.PARTICLE) to its sprite definition.
 * Change an entry here to swap any sprite at any time.
 */
export const SPRITE_REGISTRY: Readonly<Record<string, SpriteDef>> = {

  // ── Tiles (programmatic) ────────────────────────────────────────────────
  [TEX.WALL]:  { type: "tile", fill: COLOR.TILE_WALL_FILL,  border: COLOR.TILE_WALL_BORDER },
  [TEX.FLOOR]: { type: "tile", fill: COLOR.TILE_FLOOR_FILL, border: COLOR.TILE_FLOOR_BORDER },
  [TEX.EXIT]:  { type: "tile", fill: COLOR.TILE_EXIT_FILL,  border: COLOR.LICH_BORDER, label: ">" },

  // ── Player (no hero sprite available yet) ────────────────────────────────
  [TEX.PLAYER]: { type: "tile", fill: COLOR.PLAYER_FILL, border: COLOR.PLAYER_BORDER, label: "@" },

  // ── Enemies — undead sprites ─────────────────────────────────────────────
  [TEX.SKELETON]:        { type: "strip", url: decrepitBonesUrl },    // Decrepit Bones
  [TEX.ARCHER]:          { type: "strip", url: brittleArcherUrl },    // Brittle Archer
  [TEX.GHOST]:           { type: "strip", url: ghastlyEyeUrl },      // Ghastly Eye
  [TEX.SKELETON_TRIPLE]: { type: "strip", url: boundCadaverUrl },    // Bound Cadaver
  [TEX.SKELETON_REAPER]: { type: "strip", url: graveRevenantUrl },   // Grave Revenant
  [TEX.LICH]:            { type: "strip", url: warpSkullUrl },          // Warp Skull (boss)
  [TEX.NECROMANCER]:     { type: "strip", url: mutilatedStumblerUrl }, // Mutilated Stumbler

  // ── Enemies — demon sprites ──────────────────────────────────────────────
  [TEX.GOBLIN]:  { type: "strip", url: grinningGremlinUrl },    // Grinning Gremlin
  [TEX.ORC]:     { type: "strip", url: foulGougerUrl },         // Foul Gouger
  [TEX.TROLL]:   { type: "strip", url: antleredRascalUrl },     // Antlered Rascal
  [TEX.DRAGON]:  { type: "strip", url: depravedBlackguardUrl }, // Depraved Blackguard (boss)

  // ── Items — RPG Maker IconSet (index = row*16 + col) ────────────────────
  [TEX.POTION]:       { type: "icon", index: 0   }, // brown potion bottle
  [TEX.HELMET]:       { type: "icon", index: 3   }, // silver helmet
  [TEX.CHAIN]:        { type: "icon", index: 4   }, // silver chest armor
  [TEX.LEATHER]:      { type: "icon", index: 7   }, // orange leather piece
  [TEX.SWORD]:        { type: "icon", index: 153 }, // sword
  [TEX.ARTIFACT_ATK]: { type: "icon", index: 160 }, // blue gem
  [TEX.ARTIFACT_DEF]: { type: "icon", index: 161 }, // green gem
  [TEX.ARTIFACT_HP]:  { type: "icon", index: 162 }, // red gem

  // ── Items — programmatic (icon indices TBD) ──────────────────────────────
  [TEX.BOW]:           { type: "circle", fill: COLOR.BOW_FILL,           border: COLOR.BOW_BORDER,           label: ")" },
  [TEX.DAGGER]:        { type: "circle", fill: COLOR.DAGGER_FILL,         border: COLOR.DAGGER_BORDER,         label: "-" },
  [TEX.BOOTS]:         { type: "circle", fill: COLOR.BOOTS_FILL,          border: COLOR.BOOTS_BORDER,          label: "b" },
  [TEX.POTION_FURY]:   { type: "circle", fill: COLOR.POTION_FURY_FILL,    border: COLOR.POTION_FURY_BORDER,    label: "!" },
  [TEX.POTION_TANK]:   { type: "circle", fill: COLOR.POTION_TANK_FILL,    border: COLOR.POTION_TANK_BORDER,    label: "!" },
  [TEX.POTION_SHIELD]: { type: "circle", fill: COLOR.POTION_SHIELD_FILL,  border: COLOR.POTION_SHIELD_BORDER,  label: "!" },
  [TEX.POTION_AGILITY]:{ type: "circle", fill: COLOR.POTION_AGILITY_FILL, border: COLOR.POTION_AGILITY_BORDER, label: "!" },
  [TEX.ARROW_FIRE]:    { type: "circle", fill: COLOR.ARROW_FIRE_FILL,     border: COLOR.ARROW_FIRE_BORDER,     label: ">" },
  [TEX.ARROW_POISON]:  { type: "circle", fill: COLOR.ARROW_POISON_FILL,   border: COLOR.ARROW_POISON_BORDER,   label: ">" },

  // ── Bosses — new ─────────────────────────────────────────────────────────
  [TEX.GOBLIN_KING]: { type: "strip", url: clawedAbominationUrl }, // Clawed Abomination
  [TEX.ORC_KING]:    { type: "strip", url: pitBalorUrl },          // Pit Balor
  [TEX.TROLL_KING]:  { type: "strip", url: carcassFeederUrl },     // Carcass Feeder
  [TEX.GHOST_KING]:  { type: "strip", url: floatingEyeUrl },       // Floating Eye

  // ── China mythology enemies (programmatic) ──────────────────────────────
  [TEX.LONG]:           { type: "tile",   fill: 0xaa2211, border: 0xcc6600, label: "L" },
  [TEX.FENGHUANG]:      { type: "tile",   fill: 0xcc5500, border: 0xff9900, label: "F" },
  [TEX.QILIN]:          { type: "tile",   fill: 0x6688aa, border: 0xaaccff, label: "Q" },
  [TEX.PIXIU]:          { type: "tile",   fill: 0xaa8800, border: 0xddbb00, label: "P" },
  [TEX.NINE_TAIL_FOX]:  { type: "tile",   fill: 0xcc7700, border: 0xffaa44, label: "9" },
  [TEX.NIAN]:           { type: "tile",   fill: 0x113388, border: 0x4466cc, label: "N" },
  [TEX.NINE_HEAD_BIRD]: { type: "tile",   fill: 0x991122, border: 0xcc3344, label: "8" },
  [TEX.SUN_WUKONG]:     { type: "circle", fill: 0xcc8800, border: 0xffcc00, label: "W" },
  [TEX.JIANGSHI]:       { type: "circle", fill: 0x553388, border: 0x8866bb, label: "J" },
  [TEX.KUN]:            { type: "circle", fill: 0x114477, border: 0x2277bb, label: "K" },

  // ── Props (programmatic) ─────────────────────────────────────────────────
  [TEX.BOX]:           { type: "tile", fill: COLOR.BOX_FILL,           border: COLOR.BOX_BORDER,           label: "#" },
  [TEX.TRAP]:          { type: "tile", fill: COLOR.TRAP_FILL,          border: COLOR.TRAP_BORDER,          label: "^" },
  [TEX.TORCH]:         { type: "tile", fill: COLOR.TORCH_FILL,         border: COLOR.TORCH_BORDER,         label: "i" },
  [TEX.FOUNTAIN]:      { type: "tile", fill: COLOR.FOUNTAIN_FILL,      border: COLOR.FOUNTAIN_BORDER,      label: "~" },
  [TEX.MERCHANT]:      { type: "tile", fill: COLOR.MERCHANT_FILL,      border: COLOR.MERCHANT_BORDER,      label: "$" },
  [TEX.MERCHANT_TENT]: { type: "tile", fill: COLOR.MERCHANT_TENT_FILL, border: COLOR.MERCHANT_TENT_BORDER, label: "+" },
  [TEX.BONE_WALL]:     { type: "tile", fill: COLOR.BONE_WALL_FILL,     border: COLOR.BONE_WALL_BORDER,     label: "x" },
};
