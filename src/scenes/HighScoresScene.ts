import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY, PULSE_DURATION } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import { HighScoreManager } from "../ui/HighScoreManager";

export class HighScoresScene extends Phaser.Scene {
  constructor() {
    super({ key: "HighScoresScene" });
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const mgr = new HighScoreManager(window.localStorage);
    const scores = mgr.load();

    this.add.text(cx, 40, "HIGH SCORES", {
      fontSize: "36px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.GOLD,
    }).setOrigin(0.5);

    if (scores.length === 0) {
      this.add.text(cx, GAME_HEIGHT / 2, "Nenhum score registrado ainda.", {
        fontSize: "18px",
        fontFamily: FONT_FAMILY,
        color: "#666666",
      }).setOrigin(0.5);
    } else {
      const colX = [80, 220, 330, 430, 530, 660];
      const headers = ["#", "Andar", "Mortes", "Nível", "Turnos", "Data"];
      const colors  = [TEXT_COLOR.MID_GRAY, TEXT_COLOR.GOLD, TEXT_COLOR.RED, TEXT_COLOR.BLUE, TEXT_COLOR.LIGHT_GRAY, TEXT_COLOR.DIM];

      headers.forEach((h, i) => {
        this.add.text(colX[i]!, 90, h, {
          fontSize: "14px",
          fontFamily: FONT_FAMILY,
          color: colors[i]!,
        }).setOrigin(0, 0);
      });

      this.add.rectangle(cx, 108, GAME_WIDTH - 80, 1, 0x444444).setOrigin(0.5, 0);

      scores.forEach((s, idx) => {
        const y = 118 + idx * 40;
        const rowColor = idx === 0 ? TEXT_COLOR.RANK_GOLD : idx < 3 ? TEXT_COLOR.RANK_SILVER : TEXT_COLOR.DIM;
        const cols = [`${idx + 1}`, `${s.depth}`, `${s.kills}`, `${s.level}`, `${s.turns}`, s.date];
        cols.forEach((val, ci) => {
          this.add.text(colX[ci]!, y, val, {
            fontSize: "16px",
            fontFamily: FONT_FAMILY,
            color: ci === 0 ? colors[ci]! : rowColor,
          }).setOrigin(0, 0);
        });
      });
    }

    const back = this.add.text(cx, GAME_HEIGHT - 36, "[Enter] ou [Esc]  Voltar", {
      fontSize: "14px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5);

    this.tweens.add({ targets: back, alpha: 0.3, duration: PULSE_DURATION, ease: "Linear", yoyo: true, repeat: -1 });

    const kb = this.input.keyboard!;
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).once("down", () => this.goBack());
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).once("down",   () => this.goBack());
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.H).once("down",     () => this.goBack());
  }

  private goBack(): void {
    this.scene.start("TitleScene");
  }
}
