import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { FONT_FAMILY } from "../config/ui";
import { TILE_SIZE } from "../config/phaserConfig";

export const TEX = {
  WALL:     "tile_wall",
  FLOOR:    "tile_floor",
  EXIT:     "tile_exit",
  PLAYER:   "entity_player",
  GOBLIN:   "entity_goblin",
  ORC:      "entity_orc",
  TROLL:    "entity_troll",
  SKELETON: "entity_skeleton",
  POTION:   "item_potion",
  BOW:      "item_bow",
  DAGGER:   "item_dagger",
  SWORD:    "item_sword",
  LEATHER:  "item_leather",
  CHAIN:    "item_chain",
  LICH:         "entity_lich",
  DRAGON:       "entity_dragon",
  POTION_FURY:  "item_potion_fury",
  POTION_TANK:  "item_potion_tank",
  PARTICLE:     "particle_dot",
  BOX:      "prop_box",
  TRAP:     "prop_trap",
  TORCH:    "prop_torch",
  FOUNTAIN: "prop_fountain",
  MERCHANT: "prop_merchant",
} as const;

const makeTile = (
  scene: Phaser.Scene,
  key: string,
  fill: number,
  border?: number,
  label?: string,
): void => {
  const rt = scene.add.renderTexture(0, 0, TILE_SIZE, TILE_SIZE);

  const g = scene.add.graphics();
  g.fillStyle(fill);
  g.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  if (border !== undefined) {
    g.lineStyle(1, border, 0.4);
    g.strokeRect(0.5, 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
  }
  rt.draw(g, 0, 0);
  g.destroy();

  if (label) {
    const text = scene.add.text(TILE_SIZE / 2, TILE_SIZE / 2, label, {
      fontSize: `${Math.floor(TILE_SIZE * 0.6)}px`,
      fontFamily: FONT_FAMILY,
      color: "#ffffff",
    }).setOrigin(0.5, 0.5);
    rt.draw(text, TILE_SIZE / 2, TILE_SIZE / 2);
    text.destroy();
  }

  rt.saveTexture(key);
  rt.destroy();
};

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  create(): void {
    makeTile(this, TEX.WALL,     COLOR.TILE_WALL_FILL,  COLOR.TILE_WALL_BORDER);
    makeTile(this, TEX.FLOOR,    COLOR.TILE_FLOOR_FILL, COLOR.TILE_FLOOR_BORDER);
    makeTile(this, TEX.EXIT,     COLOR.TILE_EXIT_FILL,  COLOR.LICH_BORDER, ">");
    makeTile(this, TEX.PLAYER,   COLOR.PLAYER_FILL,     COLOR.PLAYER_BORDER,  "@");
    makeTile(this, TEX.GOBLIN,   COLOR.GOBLIN_FILL,     COLOR.GOBLIN_BORDER,  "g");
    makeTile(this, TEX.ORC,      COLOR.ORC_FILL,        COLOR.ORC_BORDER,     "o");
    makeTile(this, TEX.TROLL,    COLOR.TROLL_FILL,      COLOR.TROLL_BORDER,   "T");
    makeTile(this, TEX.SKELETON, COLOR.SKELETON_FILL,   COLOR.SKELETON_BORDER,"s");
    makeTile(this, TEX.POTION,   COLOR.POTION_FILL,     COLOR.POTION_BORDER,  "!");
    makeTile(this, TEX.BOW,      COLOR.BOW_FILL,        COLOR.BOW_BORDER,     ")");
    makeTile(this, TEX.DAGGER,   COLOR.DAGGER_FILL,     COLOR.DAGGER_BORDER,  "-");
    makeTile(this, TEX.SWORD,    COLOR.SWORD_FILL,      COLOR.SWORD_BORDER,   "/");
    makeTile(this, TEX.LEATHER,  COLOR.LEATHER_FILL,    COLOR.LEATHER_BORDER, "]");
    makeTile(this, TEX.CHAIN,    COLOR.CHAIN_FILL,      COLOR.CHAIN_BORDER,   "[");
    makeTile(this, TEX.LICH,         COLOR.LICH_FILL,          COLOR.LICH_BORDER,        "L");
    makeTile(this, TEX.DRAGON,       COLOR.DRAGON_FILL,        COLOR.DRAGON_BORDER,      "D");
    makeTile(this, TEX.POTION_FURY,  COLOR.POTION_FURY_FILL,   COLOR.POTION_FURY_BORDER, "!");
    makeTile(this, TEX.POTION_TANK,  COLOR.POTION_TANK_FILL,   COLOR.POTION_TANK_BORDER, "!");
    makeTile(this, TEX.BOX,      COLOR.BOX_FILL,        COLOR.BOX_BORDER,     "#");
    makeTile(this, TEX.TRAP,     COLOR.TRAP_FILL,       COLOR.TRAP_BORDER,    "^");
    makeTile(this, TEX.TORCH,    COLOR.TORCH_FILL,      COLOR.TORCH_BORDER,   "i");
    makeTile(this, TEX.FOUNTAIN, COLOR.FOUNTAIN_FILL,   COLOR.FOUNTAIN_BORDER, "~");
    makeTile(this, TEX.MERCHANT, COLOR.MERCHANT_FILL,   COLOR.MERCHANT_BORDER, "$");

    const pg = this.make.graphics({ x: 0, y: 0, add: false });
    pg.fillStyle(0xffffff, 1);
    pg.fillRect(0, 0, 6, 6);
    pg.generateTexture(TEX.PARTICLE, 6, 6);
    pg.destroy();

    this.scene.start("TitleScene");
  }
}
