// Cena Phaser — cobertura por playtest manual.
// Tipos verificados via tsc; nenhum unit test aplicável aqui.
import * as Phaser from "phaser";
import { FONT_FAMILY, PULSE_DURATION } from "../config/ui";
import { TEXT_COLOR } from "../config/colors";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import { ACHIEVEMENT_DEFS, loadAchievements, unlockedCount } from "../systems/AchievementSystem";

const COLS = 2;
const START_Y = 70;
const CELL_H = 26;

export class AchievementsScene extends Phaser.Scene {
  constructor() {
    super({ key: "AchievementsScene" });
  }

  create(): void {
    const data = loadAchievements();
    const cx = GAME_WIDTH / 2;
    const count = unlockedCount(data);

    this.add.text(cx, 16, "CONQUISTAS", {
      fontSize: "26px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.GOLD,
    }).setOrigin(0.5);

    this.add.text(cx, 48, `${count} / ${ACHIEVEMENT_DEFS.length} desbloqueadas`, {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.MID_GRAY,
    }).setOrigin(0.5);

    const cellW = (GAME_WIDTH - 60) / COLS;

    ACHIEVEMENT_DEFS.forEach((def, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x = 30 + col * cellW;
      const y = START_Y + row * CELL_H * 2;
      const unlocked = data.unlocked[def.id] ?? false;

      this.add.text(x, y, (unlocked ? "★ " : "☐ ") + def.label, {
        fontSize: "13px", fontFamily: FONT_FAMILY,
        color: unlocked ? TEXT_COLOR.GOLD : TEXT_COLOR.DIM,
      }).setOrigin(0, 0);

      this.add.text(x + 14, y + 14, def.desc, {
        fontSize: "11px", fontFamily: FONT_FAMILY,
        color: unlocked ? TEXT_COLOR.LIGHT_GRAY : "#333333",
      }).setOrigin(0, 0);
    });

    const back = this.add.text(cx, GAME_HEIGHT - 16, "[Esc] / [Enter] / [A]  Voltar", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5, 1);
    this.tweens.add({
      targets: back, alpha: 0.3,
      duration: PULSE_DURATION, ease: "Linear", yoyo: true, repeat: -1,
    });

    const kb = this.input.keyboard!;
    const goBack = (): void => { this.scene.start("TitleScene"); };
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).once("down", goBack);
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).once("down",   goBack);
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.A).once("down",     goBack);
  }
}
