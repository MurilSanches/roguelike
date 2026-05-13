import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { FONT_FAMILY } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import type { TooltipLine } from "../ui/InventoryTooltip";

const OVERLAY_ALPHA    = 0.82;
const OVERLAY_DEPTH    = 210;
const TEXT_DEPTH       = 211;
const FOUNTAIN_W       = 400;
const FOUNTAIN_H       = 160;
const SHOP_W           = 400;
const SHOP_H           = 200;
export const INVENTORY_W = 380;
export const INVENTORY_H = 340;
const TOOLTIP_DEPTH    = 212;
const TOOLTIP_W        = 192;
const TOOLTIP_PAD      = 6;

export interface OverlayLine {
  text: string;
  color: string;
  dy: number;
}

export class OverlayManager {
  private gfx!: Phaser.GameObjects.Graphics;
  private texts: Phaser.GameObjects.Text[] = [];
  private tooltipGfx!: Phaser.GameObjects.Graphics;
  private tooltipTexts: Phaser.GameObjects.Text[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  build(): void {
    if (this.gfx) this.gfx.destroy();
    this.gfx = this.scene.add.graphics().setDepth(OVERLAY_DEPTH).setScrollFactor(0);
    if (this.tooltipGfx) this.tooltipGfx.destroy();
    this.tooltipGfx = this.scene.add.graphics().setDepth(TOOLTIP_DEPTH).setScrollFactor(0);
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

  drawForge(): void {
    const w = 420; const h = 220;
    const x = GAME_WIDTH / 2 - w / 2;
    const y = GAME_HEIGHT / 2 - h / 2;
    this.gfx.clear();
    this.gfx.fillStyle(0x000000, OVERLAY_ALPHA);
    this.gfx.fillRect(x, y, w, h);
    this.gfx.lineStyle(2, 0xff8800, 1);
    this.gfx.strokeRect(x, y, w, h);
  }

  drawNpcDialog(color: number): void {
    const w = 380; const h = 220;
    const x = GAME_WIDTH / 2 - w / 2;
    const y = GAME_HEIGHT / 2 - h / 2;
    this.gfx.clear();
    this.gfx.fillStyle(0x000000, OVERLAY_ALPHA);
    this.gfx.fillRect(x, y, w, h);
    this.gfx.lineStyle(2, color, 1);
    this.gfx.strokeRect(x, y, w, h);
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

  showTooltip(anchorY: number, lines: TooltipLine[]): void {
    this.hideTooltip();
    const lineH    = 16;
    const h        = TOOLTIP_PAD * 2 + lines.length * lineH;
    const x        = GAME_WIDTH / 2 + INVENTORY_W / 2 + 8;
    const y        = Math.min(anchorY - h / 2, GAME_HEIGHT - h - 4);
    this.tooltipGfx.fillStyle(0x000000, 0.88);
    this.tooltipGfx.fillRect(x, y, TOOLTIP_W, h);
    this.tooltipGfx.lineStyle(1, 0x4ea1ff, 1);
    this.tooltipGfx.strokeRect(x, y, TOOLTIP_W, h);
    lines.forEach((ln, i) => {
      this.tooltipTexts.push(
        this.scene.add.text(x + TOOLTIP_PAD, y + TOOLTIP_PAD + i * lineH, ln.text, {
          fontSize: "12px", fontFamily: FONT_FAMILY, color: ln.color,
        }).setOrigin(0, 0).setScrollFactor(0).setDepth(TOOLTIP_DEPTH + 1),
      );
    });
  }

  hideTooltip(): void {
    this.tooltipGfx.clear();
    for (const t of this.tooltipTexts) t.destroy();
    this.tooltipTexts = [];
  }

  close(): void {
    this.gfx.clear();
    this.clearLines();
    this.hideTooltip();
  }

  destroy(): void {
    this.close();
    this.gfx?.destroy();
    this.tooltipGfx?.destroy();
  }
}
