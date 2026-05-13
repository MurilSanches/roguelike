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
import boundCadaverUrl       from "../assets/sprites/undead/BoundCadaver.png?url";
import brittleArcherUrl      from "../assets/sprites/undead/BrittleArcher.png?url";
import decrepitBonesUrl      from "../assets/sprites/undead/DecrepitBones.png?url";
import ghastlyEyeUrl         from "../assets/sprites/undead/GhastlyEye.png?url";
import graveRevenantUrl      from "../assets/sprites/undead/GraveRevenant.png?url";
import mutilatedStumblerUrl  from "../assets/sprites/undead/MutilatedStumbler.png?url";
import carcassFeederUrl      from "../assets/sprites/undead/CarcassFeeder.png?url";

// ── Demon animation strips ─────────────────────────────────────────────────
import depravedBlackguardUrl from "../assets/sprites/demon/DepravedBlackguard.png?url";
import antleredRascalUrl     from "../assets/sprites/demon/AntleredRascal.png?url";
import grinningGremlinUrl    from "../assets/sprites/demon/GrinningGremlin.png?url";
import foulGougerUrl         from "../assets/sprites/demon/FoulGouger.png?url";
import warpSkullUrl          from "../assets/sprites/demon/WarpSkull.png?url";
import clawedAbominationUrl  from "../assets/sprites/demon/ClawedAbomination.png?url";
import pitBalorUrl           from "../assets/sprites/demon/PitBalor.png?url";
import floatingEyeUrl        from "../assets/sprites/demon/FloatingEye.png?url";

// ── Character sprites ──────────────────────────────────────────────────────
import knightIdleUrl      from "../assets/sprites/characters/KnightIdle.png?url";
import soldierIdleUrl     from "../assets/sprites/characters/SoldierIdle.png?url";
import wizardIdleUrl      from "../assets/sprites/characters/WizardIdle.png?url";
import martialHeroIdleUrl from "../assets/sprites/characters/MartialHeroIdle.png?url";
import ninjaIdleUrl       from "../assets/sprites/characters/NinjaIdle.png?url";
import priestessIdleUrl   from "../assets/sprites/characters/PriestessIdle.png?url";

// ── NPC sprites ────────────────────────────────────────────────────────────
import npcMerchantUrl        from "../assets/sprites/npcs/npc_merchant.png?url";
import npcBlacksmithUrl      from "../assets/sprites/npcs/npc_blacksmith.png?url";
import npcPriestessUrl       from "../assets/sprites/npcs/npc_priestess.png?url";
import npcElderUrl           from "../assets/sprites/npcs/npc_elder.png?url";
import npcWitchUrl           from "../assets/sprites/npcs/npc_witch.png?url";
import npcStrangerUrl        from "../assets/sprites/npcs/npc_stranger.png?url";
import npcBarkeepUrl         from "../assets/sprites/npcs/npc_barkeep.png?url";
import npcShadyUrl           from "../assets/sprites/npcs/npc_shady.png?url";
import npcCaptainUrl         from "../assets/sprites/npcs/npc_captain.png?url";
import npcDwarfUrl           from "../assets/sprites/npcs/npc_dwarf.png?url";
import npcJesterUrl          from "../assets/sprites/npcs/npc_jester.png?url";
import npcKingUrl            from "../assets/sprites/npcs/npc_king.png?url";
import npcGypsyUrl           from "../assets/sprites/npcs/npc_gypsy.png?url";
import npcBeggarUrl          from "../assets/sprites/npcs/npc_beggar.png?url";
import npcMinstrelUrl        from "../assets/sprites/npcs/npc_minstrel.png?url";
import npcGuardUrl           from "../assets/sprites/npcs/npc_guard.png?url";
import npcFairyUrl           from "../assets/sprites/npcs/npc_fairy.png?url";
import npcBarmaidUrl         from "../assets/sprites/npcs/npc_barmaid.png?url";
import npcFireKnightUrl      from "../assets/sprites/npcs/npc_fire_knight.png?url";
import npcWaterPriestessUrl  from "../assets/sprites/npcs/npc_water_priestess.png?url";
import npcWindHashashinUrl   from "../assets/sprites/npcs/npc_wind_hashashin.png?url";
import npcCrystalMaulerUrl   from "../assets/sprites/npcs/npc_crystal_mauler.png?url";
import npcLeafRangerUrl      from "../assets/sprites/npcs/npc_leaf_ranger.png?url";
import npcGroundMonkUrl      from "../assets/sprites/npcs/npc_ground_monk.png?url";
import npcMetalBladekeeperUrl from "../assets/sprites/npcs/npc_metal_bladekeeper.png?url";

// ── Nordic mythology sprites ───────────────────────────────────────────────
import veteranSwordsmanUrl  from "../assets/sprites/nordic/VeteranSwordsman.png?url";
import resoluteAngelUrl     from "../assets/sprites/nordic/ResoluteAngel.png?url";
import iceGolemUrl          from "../assets/sprites/nordic/IceGolem.png?url";
import dismemberedCrawlerUrl from "../assets/sprites/nordic/DismemberedCrawler.png?url";
import goblinWolfRiderUrl   from "../assets/sprites/nordic/GoblinWolfRider.png?url";
import adultGreenDragonUrl  from "../assets/sprites/nordic/AdultGreenDragon.png?url";
import divinePlanetarUrl    from "../assets/sprites/nordic/DivinePlanetar.png?url";
import vileWitchUrl         from "../assets/sprites/nordic/VileWitch.png?url";

// ── China mythology sprites ────────────────────────────────────────────────
import longUrl          from "../assets/sprites/china/Long.png?url";
import fenghuangUrl     from "../assets/sprites/china/Fenghuang.png?url";
import qilinUrl         from "../assets/sprites/china/Qilin.png?url";
import pixiuUrl         from "../assets/sprites/china/Pixiu.png?url";
import nineTailFoxUrl   from "../assets/sprites/china/NineTailFox.png?url";
import nianUrl          from "../assets/sprites/china/Nian.png?url";
import nineHeadBirdUrl  from "../assets/sprites/china/NineHeadBird.png?url";
import sunWukongUrl     from "../assets/sprites/china/SunWukong.png?url";
import jiangshiUrl      from "../assets/sprites/china/Jiangshi.png?url";
import kunUrl           from "../assets/sprites/china/Kun.png?url";

// ── Icon sheet ─────────────────────────────────────────────────────────────
import iconsetUrl from "../assets/ui/IconSet.png?url";
export const ICONSET_URL = iconsetUrl;

// ── Character sprite URLs (used by ClassSelectScene) ──────────────────────
export const CLASS_SPRITE_URLS: Record<string, { url: string; frameW: number; frameH: number }> = {
  guerreiro:   { url: knightIdleUrl,      frameW: 64,  frameH: 64  },
  arqueiro:    { url: soldierIdleUrl,     frameW: 100, frameH: 100 },
  mago:        { url: wizardIdleUrl,      frameW: 250, frameH: 250 },
  samurai:     { url: martialHeroIdleUrl, frameW: 200, frameH: 200 },
  bardo:       { url: priestessIdleUrl,   frameW: 128, frameH: 128 },
  bandoleiro:  { url: ninjaIdleUrl,       frameW: 128, frameH: 128 },
};

// ── Types ──────────────────────────────────────────────────────────────────

/** Animation strip. Default frame size 16×16; set frameW/frameH for larger sprites. */
export type StripDef = {
  readonly type: "strip";
  readonly url: string;
  readonly frame?: number;
  readonly frameW?: number;
  readonly frameH?: number;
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

/** Single PNG image, loaded as-is and scaled to TILE_SIZE. */
export type SingleDef = {
  readonly type: "single";
  readonly url: string;
};

export type SpriteDef = StripDef | IconDef | TileDef | CircleDef | SingleDef;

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
  [TEX.DOOR]:  { type: "tile", fill: 0x21170d, border: COLOR.MERCHANT_BORDER, label: "+" },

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

  // ── Items — RPG Maker IconSet (remaining) ───────────────────────────────
  [TEX.BOW]:            { type: "icon", index: 338 }, // orange bow + arrow
  [TEX.DAGGER]:         { type: "icon", index: 88  }, // teal dagger
  [TEX.BOOTS]:          { type: "icon", index: 1053 }, // purple boot
  [TEX.POTION_FURY]:    { type: "icon", index: 149 }, // orange can (strength)
  [TEX.POTION_TANK]:    { type: "icon", index: 145 }, // red can (toughness)
  [TEX.POTION_SHIELD]:  { type: "icon", index: 151 }, // blue can (protection)
  [TEX.POTION_AGILITY]: { type: "icon", index: 144 }, // blue flask (speed)
  [TEX.ARROW_FIRE]:     { type: "icon", index: 1001 }, // fire arrow
  [TEX.ARROW_POISON]:   { type: "icon", index: 776  }, // green arrow

  // ── Bosses — new ─────────────────────────────────────────────────────────
  [TEX.GOBLIN_KING]: { type: "strip", url: clawedAbominationUrl }, // Clawed Abomination
  [TEX.ORC_KING]:    { type: "strip", url: pitBalorUrl },          // Pit Balor
  [TEX.TROLL_KING]:  { type: "strip", url: carcassFeederUrl },     // Carcass Feeder
  [TEX.GHOST_KING]:  { type: "strip", url: floatingEyeUrl },       // Floating Eye

  // ── China mythology enemies ──────────────────────────────────────────────
  [TEX.LONG]:           { type: "strip", url: longUrl,         frameW: 64, frameH: 64 },
  [TEX.FENGHUANG]:      { type: "strip", url: fenghuangUrl,    frameW: 64, frameH: 64 },
  [TEX.QILIN]:          { type: "strip", url: qilinUrl,        frameW: 64, frameH: 64 },
  [TEX.PIXIU]:          { type: "strip", url: pixiuUrl,        frameW: 64, frameH: 64 },
  [TEX.NINE_TAIL_FOX]:  { type: "strip", url: nineTailFoxUrl,  frameW: 64, frameH: 64 },
  [TEX.NIAN]:           { type: "strip", url: nianUrl,         frameW: 64, frameH: 64 },
  [TEX.NINE_HEAD_BIRD]: { type: "strip", url: nineHeadBirdUrl, frameW: 64, frameH: 64 },
  [TEX.SUN_WUKONG]:     { type: "strip", url: sunWukongUrl,    frameW: 64, frameH: 64 },
  [TEX.JIANGSHI]:       { type: "strip", url: jiangshiUrl,     frameW: 64, frameH: 64 },
  [TEX.KUN]:            { type: "strip", url: kunUrl,          frameW: 64, frameH: 64 },

  // ── Upgrade shop icons ───────────────────────────────────────────────
  [TEX.UPGRADE_GOLD]: { type: "icon", index: 1126 }, // gold crown
  [TEX.UPGRADE_TIME]: { type: "icon", index: 832  }, // crescent moon (time)

  // ── Relics (circle tiles — visually distinct from square items) ──────
  [TEX.RELIC_BLOOD_AMULET]:        { type: "circle", fill: 0x880022, border: 0xff4466, label: "S" },
  [TEX.RELIC_WIND_RING]:           { type: "circle", fill: 0x004455, border: 0x00ddff, label: "V" },
  [TEX.RELIC_THORN_SHIELD]:        { type: "circle", fill: 0x224422, border: 0x66cc44, label: "E" },
  [TEX.RELIC_PREDATOR_EYE]:        { type: "circle", fill: 0x553300, border: 0xffcc00, label: "O" },
  [TEX.RELIC_LEAD_SOLE]:           { type: "circle", fill: 0x333344, border: 0x8888bb, label: "C" },
  [TEX.RELIC_ASSASSIN_CLOAK]:      { type: "circle", fill: 0x220033, border: 0xaa44dd, label: "A" },
  [TEX.RELIC_STONE_HEART]:         { type: "circle", fill: 0x333333, border: 0x888888, label: "P" },
  [TEX.RELIC_RESURRECTION_AMULET]: { type: "circle", fill: 0x664400, border: 0xffcc00, label: "R" },

  // ── NPCs (single PNG) ────────────────────────────────────────────────────
  [TEX.NPC_MERCHANT]:          { type: "single", url: npcMerchantUrl },
  [TEX.NPC_BLACKSMITH]:        { type: "single", url: npcBlacksmithUrl },
  [TEX.NPC_PRIESTESS]:         { type: "single", url: npcPriestessUrl },
  [TEX.NPC_ELDER]:             { type: "single", url: npcElderUrl },
  [TEX.NPC_WITCH]:             { type: "single", url: npcWitchUrl },
  [TEX.NPC_STRANGER]:          { type: "single", url: npcStrangerUrl },
  [TEX.NPC_BARKEEP]:           { type: "single", url: npcBarkeepUrl },
  [TEX.NPC_SHADY]:             { type: "single", url: npcShadyUrl },
  [TEX.NPC_CAPTAIN]:           { type: "single", url: npcCaptainUrl },
  [TEX.NPC_DWARF]:             { type: "single", url: npcDwarfUrl },
  [TEX.NPC_JESTER]:            { type: "single", url: npcJesterUrl },
  [TEX.NPC_KING]:              { type: "single", url: npcKingUrl },
  [TEX.NPC_GYPSY]:             { type: "single", url: npcGypsyUrl },
  [TEX.NPC_BEGGAR]:            { type: "single", url: npcBeggarUrl },
  [TEX.NPC_MINSTREL]:          { type: "single", url: npcMinstrelUrl },
  [TEX.NPC_GUARD]:             { type: "single", url: npcGuardUrl },
  [TEX.NPC_FAIRY]:             { type: "single", url: npcFairyUrl },
  [TEX.NPC_BARMAID]:           { type: "single", url: npcBarmaidUrl },
  [TEX.NPC_FIRE_KNIGHT]:       { type: "single", url: npcFireKnightUrl },
  [TEX.NPC_WATER_PRIESTESS]:   { type: "single", url: npcWaterPriestessUrl },
  [TEX.NPC_WIND_HASHASHIN]:    { type: "single", url: npcWindHashashinUrl },
  [TEX.NPC_CRYSTAL_MAULER]:    { type: "single", url: npcCrystalMaulerUrl },
  [TEX.NPC_LEAF_RANGER]:       { type: "single", url: npcLeafRangerUrl },
  [TEX.NPC_GROUND_MONK]:       { type: "single", url: npcGroundMonkUrl },
  [TEX.NPC_METAL_BLADEKEEPER]: { type: "single", url: npcMetalBladekeeperUrl },

  // ── Quest items (icon placeholders) ──────────────────────────────────────
  [TEX.QUEST_CROWN]:      { type: "icon", index: 1126 },
  [TEX.QUEST_SOUL_BLADE]: { type: "icon", index: 153  },
  [TEX.QUEST_TOME]:       { type: "icon", index: 832  },
  [TEX.QUEST_WARD_RUNE]:  { type: "icon", index: 160  },
  [TEX.QUEST_COMPASS]:    { type: "icon", index: 162  },

  // ── Portal + Forge (programmatic) ────────────────────────────────────────
  [TEX.PORTAL]: { type: "tile", fill: 0x330066, border: 0xcc44ff, label: "O" },
  [TEX.FORGE]:  { type: "tile", fill: 0x442200, border: 0xff8800, label: "F" },

  // ── Props (programmatic) ─────────────────────────────────────────────────
  [TEX.BOX]:           { type: "tile", fill: COLOR.BOX_FILL,           border: COLOR.BOX_BORDER,           label: "#" },
  [TEX.TRAP]:          { type: "tile", fill: COLOR.TRAP_FILL,          border: COLOR.TRAP_BORDER,          label: "^" },
  [TEX.TORCH]:         { type: "tile", fill: COLOR.TORCH_FILL,         border: COLOR.TORCH_BORDER,         label: "i" },
  [TEX.FOUNTAIN]:      { type: "tile", fill: COLOR.FOUNTAIN_FILL,      border: COLOR.FOUNTAIN_BORDER,      label: "~" },
  [TEX.MERCHANT]:      { type: "tile", fill: COLOR.MERCHANT_FILL,      border: COLOR.MERCHANT_BORDER,      label: "$" },
  [TEX.MERCHANT_TENT]: { type: "tile", fill: COLOR.MERCHANT_TENT_FILL, border: COLOR.MERCHANT_TENT_BORDER, label: "+" },
  [TEX.BONE_WALL]:     { type: "tile", fill: COLOR.BONE_WALL_FILL,     border: COLOR.BONE_WALL_BORDER,     label: "x" },

  // ── Fase 26 props (programmatic) ─────────────────────────────────────────
  [TEX.CURSED_ALTAR]:      { type: "tile",   fill: 0x330011, border: 0xff2200, label: "A" },
  [TEX.BLOOD_PORTAL_PROP]: { type: "circle", fill: 0x550000, border: 0xff4400, label: "P" },
  [TEX.FLEEING_MERCHANT]:  { type: "tile",   fill: 0x443300, border: 0xffcc00, label: "?" },

  // ── Phase 30: Companions (programmatic) ──────────────────────────────────
  [TEX.CAPTIVE_ALLY]:     { type: "circle", fill: 0x224422, border: 0x44ff44, label: "&" },
  [TEX.COMPANION_SQUIRE]: { type: "circle", fill: 0x1a3a1a, border: 0x55ee55, label: "S" },
  [TEX.COMPANION_HEALER]: { type: "circle", fill: 0x003344, border: 0x44ccff, label: "C" },
  [TEX.COMPANION_ARCHER]: { type: "circle", fill: 0x3a3a00, border: 0xeeee22, label: "A" },

  // ── Nordic enemies ───────────────────────────────────────────────────────
  [TEX.VIKING]:           { type: "strip", url: veteranSwordsmanUrl },   // Veteran Swordsman
  [TEX.VALKYRIE]:         { type: "strip", url: resoluteAngelUrl },      // Resolute Angel
  [TEX.ICE_JOTUN]:        { type: "strip", url: iceGolemUrl },           // Ice Golem
  [TEX.UNDEAD_BERSERKER]: { type: "strip", url: dismemberedCrawlerUrl }, // Dismembered Crawler
  [TEX.FENRIR_WOLF]:      { type: "strip", url: goblinWolfRiderUrl },    // Goblin Wolf Rider
  [TEX.MIDGARD_SERPENTE]: { type: "strip", url: adultGreenDragonUrl },   // Adult Green Dragon
  [TEX.THOR]:             { type: "strip", url: divinePlanetarUrl },     // Divine Planetar
  [TEX.LOKI]:             { type: "strip", url: vileWitchUrl },          // Vile Witch
};
