import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { FONT_FAMILY } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";

const OVERLAY_ALPHA    = 0.82;
const OVERLAY_DEPTH    = 210;
const TEXT_DEPTH       = 211;
const FOUNTAIN_W       = 400;
const FOUNTAIN_H       = 160;
const SHOP_W           = 400;
const SHOP_H           = 200;
const INVENTORY_W      = 380;
const INVENTORY_H      = 280;

export interface OverlayLine {
  text: string;
  color: string;
  dy: number;
}

export class OverlayManager {
  private gfx!: Phaser.GameObjects.Graphics;
  private texts: Phaser.GameObjects.Text[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  build(): void {
    if (this.gfx) this.gfx.destroy();
    this.gfx = this.scene.add.graphics().setDepth(OVERLAY_DEPTH).setScrollFactor(0);
  }

  showLines(lines: OverlayLine[]): void {
    this.clearLines();
    for (const line of lines) {
      this.texts.push(
        this.scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + line.dy, line.text, {
          fontSize: "13px", fontFamily: FONT_FAMILY, color: line.color,
        }).setOrigin(0.5).setScrollFactor(0).setDepth(TEXT_DEPTH),
      );
    }
  }

  clearLines(): void {
    for (const t of this.texts) t.destroy();
    this.texts = [];
  }

  drawFountain(): void {
    const x = GAME_WIDTH / 2 - FOUNTAIN_W / 2;
    const y = GAME_HEIGHT / 2 - FOUNTAIN_H / 2;
    this.gfx.clear();
    this.gfx.fillStyle(0x000000, OVERLAY_ALPHA);
    this.gfx.fillRect(x, y, FOUNTAIN_W, FOUNTAIN_H);
    this.gfx.lineStyle(2, COLOR.FOUNTAIN_BORDER, 1);
    this.gfx.strokeRect(x, y, FOUNTAIN_W, FOUNTAIN_H);
  }

  drawShop(): void {
    const x = GAME_WIDTH / 2 - SHOP_W / 2;
    const y = GAME_HEIGHT / 2 - SHOP_H / 2;
    this.gfx.clear();
    this.gfx.fillStyle(0x000000, OVERLAY_ALPHA);
    this.gfx.fillRect(x, y, SHOP_W, SHOP_H);
    this.gfx.lineStyle(2, COLOR.MERCHANT_BORDER, 1);
    this.gfx.strokeRect(x, y, SHOP_W, SHOP_H);
  }

  drawInventory(): void {
    const x = GAME_WIDTH / 2 - INVENTORY_W / 2;
    const y = GAME_HEIGHT / 2 - INVENTORY_H / 2;
    this.gfx.clear();
    this.gfx.fillStyle(0x000000, OVERLAY_ALPHA);
    this.gfx.fillRect(x, y, INVENTORY_W, INVENTORY_H);
    this.gfx.lineStyle(2, COLOR.PLAYER_BORDER, 1);
    this.gfx.strokeRect(x, y, INVENTORY_W, INVENTORY_H);
  }

  close(): void {
    this.gfx.clear();
    this.clearLines();
  }
}
