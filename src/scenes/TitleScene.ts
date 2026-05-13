import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY, PULSE_DURATION } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import { hasSave, loadRun } from "../systems/SaveSystem";

export class TitleScene extends Phaser.Scene {
  constructor() {
    super({ key: "TitleScene" });
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const title = this.add.text(cx, cy - 120, "ROGUELIKE", {
      fontSize: "52px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.BLUE,
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({ targets: title, alpha: 1, y: cy - 90, duration: 800, ease: "Back.easeOut" });

    const subtitle = this.add.text(cx, cy - 20, "Pressione  [Enter]  para jogar", {
      fontSize: "20px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.MID_GRAY,
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({ targets: subtitle, alpha: 1, delay: 500, duration: 600, ease: "Sine.easeIn",
      onComplete: () => {
        this.tweens.add({ targets: subtitle, alpha: 0.3, duration: PULSE_DURATION, ease: "Linear", yoyo: true, repeat: -1 });
      },
    });

    const urlSeed = new URLSearchParams(window.location.search).get("seed");
    const seedLabel = urlSeed ? `Seed: ${urlSeed}` : "Seed: aleatória";
    this.add.text(cx, cy + 38, seedLabel, {
      fontSize: "14px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5);

    const menuItems = [
      { text: "[H]  High Scores", color: TEXT_COLOR.GOLD,   key: Phaser.Input.Keyboard.KeyCodes.H, scene: "HighScoresScene"    },
      { text: "[U]  Melhorias",   color: TEXT_COLOR.GOLD,   key: Phaser.Input.Keyboard.KeyCodes.U, scene: "UpgradeShopScene"   },
      { text: "[A]  Conquistas",  color: TEXT_COLOR.GOLD,   key: Phaser.Input.Keyboard.KeyCodes.A, scene: "AchievementsScene"  },
      { text: "[O]  Opções",      color: TEXT_COLOR.GREEN,  key: Phaser.Input.Keyboard.KeyCodes.O, scene: "OptionsScene"       },
      { text: "[C]  Créditos",    color: TEXT_COLOR.PURPLE, key: Phaser.Input.Keyboard.KeyCodes.C, scene: "CreditsScene"       },
    ];
    menuItems.forEach(({ text, color, key, scene }, i) => {
      const t = this.add.text(cx, cy + 55 + i * 26, text, {
        fontSize: "15px", fontFamily: FONT_FAMILY, color,
      }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 0.85, delay: 900 + i * 100, duration: 400 });
      this.input.keyboard!.addKey(key).once("down", () => this.scene.start(scene));
    });

    const kb = this.input.keyboard!;
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).once("down", () => {
      const seed = urlSeed ? Number(urlSeed) : undefined;
      this.scene.start("ClassSelectScene", { seed });
    });

    if (hasSave()) {
      const save = loadRun()!;
      const saveText = `[R]  Retomar  (Andar ${save.depth})`;
      const continueT = this.add.text(cx, cy + 55 + menuItems.length * 26 + 10, saveText, {
        fontSize: "15px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.BLUE,
      }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: continueT, alpha: 0.95, delay: 900 + menuItems.length * 100, duration: 400 });
      kb.addKey(Phaser.Input.Keyboard.KeyCodes.R).once("down", () => {
        this.scene.start("ClassSelectScene", { continuing: true });
      });
    }
  }
}
