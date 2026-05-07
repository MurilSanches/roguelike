import * as Phaser from "phaser";
import { FONT_FAMILY } from "../config/ui";
import { TILE_SIZE } from "../config/phaserConfig";
import { TEX } from "../config/texKeys";
import { SPRITE_REGISTRY, ICONSET_URL, CLASS_SPRITE_URLS } from "../config/spriteRegistry";
import { FLOOR_THEMES } from "../config/floorTheme";

// Re-export TEX so existing callers don't break during gradual migration
export { TEX } from "../config/texKeys";

// ── Programmatic tile helpers ──────────────────────────────────────────────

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

  if (label !== undefined) {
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

const makeCircleTile = (
  scene: Phaser.Scene,
  key: string,
  fill: number,
  border: number,
  label: string,
): void => {
  const rt = scene.add.renderTexture(0, 0, TILE_SIZE, TILE_SIZE);
  const g = scene.add.graphics();
  const c = TILE_SIZE / 2;
  g.fillStyle(fill);
  g.fillCircle(c, c, TILE_SIZE * 0.38);
  g.lineStyle(2, border, 0.9);
  g.strokeCircle(c, c, TILE_SIZE * 0.40);
  rt.draw(g, 0, 0);
  g.destroy();

  const text = scene.add.text(c, c, label, {
    fontSize: `${Math.floor(TILE_SIZE * 0.52)}px`,
    fontFamily: FONT_FAMILY,
    color: "#ffffff",
  }).setOrigin(0.5, 0.5);
  rt.draw(text, c, c);
  text.destroy();

  rt.saveTexture(key);
  rt.destroy();
};

// ── Sprite-based tile helpers ──────────────────────────────────────────────

/** Bakes frame 0 of a 16×16 animation strip into a 32×32 named texture. */
const makeSpriteTex = (
  scene: Phaser.Scene,
  texKey: string,
  loaderKey: string,
  frame = 0,
): void => {
  const rt = scene.add.renderTexture(0, 0, TILE_SIZE, TILE_SIZE);
  // Origin (0,0) + position (0,0) + setDisplaySize → fills RT from top-left
  const img = scene.add.image(0, 0, loaderKey, frame)
    .setOrigin(0, 0)
    .setDisplaySize(TILE_SIZE, TILE_SIZE);
  rt.draw(img, 0, 0);
  img.destroy();
  rt.saveTexture(texKey);
  rt.destroy();
};

/** Bakes one 32×32 frame from the RPG Maker IconSet into a named texture. */
const makeIconTex = (
  scene: Phaser.Scene,
  texKey: string,
  iconIndex: number,
): void => {
  const rt = scene.add.renderTexture(0, 0, TILE_SIZE, TILE_SIZE);
  const img = scene.add.image(0, 0, "_iconset_", iconIndex)
    .setOrigin(0, 0);
  rt.draw(img, 0, 0);
  img.destroy();
  rt.saveTexture(texKey);
  rt.destroy();
};

// ── Scene ──────────────────────────────────────────────────────────────────

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  preload(): void {
    // Load iconset once (32×32 icons, 16 per row)
    this.load.spritesheet("_iconset_", ICONSET_URL, {
      frameWidth: 32,
      frameHeight: 32,
    });

    // Load each animation strip with "_strip_" prefix to avoid key collision
    // with the final texture saved by saveTexture(texKey)
    for (const [texKey, def] of Object.entries(SPRITE_REGISTRY)) {
      if (def.type === "strip") {
        this.load.spritesheet(`_strip_${texKey}`, def.url, {
          frameWidth:  def.frameW ?? 16,
          frameHeight: def.frameH ?? 16,
        });
      } else if (def.type === "single") {
        this.load.image(`_single_${texKey}`, def.url);
      }
    }

    // Load class character sprites (used in ClassSelectScene and GameScene)
    for (const [id, def] of Object.entries(CLASS_SPRITE_URLS)) {
      this.load.spritesheet(`_class_${id}`, def.url, {
        frameWidth:  def.frameW,
        frameHeight: def.frameH,
      });
    }

    // Load themed tilesets (16×16 tiles, scaled to TILE_SIZE at bake time)
    for (const theme of Object.values(FLOOR_THEMES)) {
      if (theme.tilesheet) {
        this.load.spritesheet(`_ts_${theme.id}`, theme.tilesheet.url, {
          frameWidth:  16,
          frameHeight: 16,
        });
      }
    }
  }

  create(): void {
    for (const [texKey, def] of Object.entries(SPRITE_REGISTRY)) {
      switch (def.type) {
        case "strip":
          makeSpriteTex(this, texKey, `_strip_${texKey}`, def.frame ?? 0);
          break;
        case "icon":
          makeIconTex(this, texKey, def.index);
          break;
        case "tile":
          makeTile(this, texKey, def.fill, def.border, def.label);
          break;
        case "circle":
          makeCircleTile(this, texKey, def.fill, def.border, def.label);
          break;
        case "single": {
          const rt = this.add.renderTexture(0, 0, TILE_SIZE, TILE_SIZE);
          const img = this.add.image(0, 0, `_single_${texKey}`)
            .setOrigin(0, 0)
            .setDisplaySize(TILE_SIZE, TILE_SIZE);
          rt.draw(img, 0, 0);
          img.destroy();
          rt.saveTexture(texKey);
          rt.destroy();
          break;
        }
      }
    }

    // Themed tile textures — sprite tile if tilesheet exists, else programmatic
    for (const theme of Object.values(FLOOR_THEMES)) {
      if (theme.tilesheet) {
        const loaderKey = `_ts_${theme.id}`;
        makeSpriteTex(this, `tile_wall_${theme.id}`,  loaderKey, theme.tilesheet.wallFrame);
        makeSpriteTex(this, `tile_floor_${theme.id}`, loaderKey, theme.tilesheet.floorFrame);
      } else {
        makeTile(this, `tile_wall_${theme.id}`,  theme.wallFill,  theme.wallBorder);
        makeTile(this, `tile_floor_${theme.id}`, theme.floorFill, theme.floorBorder);
      }
    }

    // Particle dot — procedural, not in registry (uses generateTexture, not RT)
    const pg = this.make.graphics({ x: 0, y: 0 });
    pg.fillStyle(0xffffff, 1);
    pg.fillRect(0, 0, 6, 6);
    pg.generateTexture(TEX.PARTICLE, 6, 6);
    pg.destroy();

    this.scene.start("TitleScene");
  }
}
