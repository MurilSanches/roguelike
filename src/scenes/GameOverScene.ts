import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY, PULSE_DURATION } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import type { PlayerProgress } from "../entities/PlayerProgress";
import { HighScoreManager } from "../ui/HighScoreManager";

export interface GameOverData {
  progress: PlayerProgress;
  seed: number;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: "GameOverScene" });
  }

  create(data: GameOverData): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const { progress, seed } = data;

    const mgr = new HighScoreManager(window.localStorage);
    const { rank } = mgr.submit({
      depth: progress.depth,
      kills: progress.kills,
      turns: progress.turns,
      level: progress.level,
      seed,
    });

    this.add.text(cx, cy - 130, "VOCÊ MORREU", {
      fontSize: "42px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.RED,
    }).setOrigin(0.5);

    const rankLabel = rank > 0 && rank <= 10
      ? `#${rank} no ranking!`
      : "Fora do top 10";
    const rankColor = rank === 1 ? TEXT_COLOR.RANK_GOLD : rank <= 3 ? TEXT_COLOR.RANK_SILVER : TEXT_COLOR.DIM;
    this.add.text(cx, cy - 72, rankLabel, {
      fontSize: "22px",
      fontFamily: FONT_FAMILY,
      color: rankColor,
    }).setOrigin(0.5);

    const stats = [
      `Andar alcançado: ${progress.depth}`,
      `Nível: ${progress.level}`,
      `Inimigos mortos: ${progress.kills}`,
      `Turnos jogados: ${progress.turns}`,
      `Seed: ${seed}`,
    ];
    stats.forEach((line, i) => {
      this.add.text(cx, cy - 20 + i * 26, line, {
        fontSize: "17px",
        fontFamily: FONT_FAMILY,
        color: TEXT_COLOR.LIGHT_GRAY,
      }).setOrigin(0.5);
    });

    const buttons = [
      { label: "[Enter]  Jogar novamente", key: Phaser.Input.Keyboard.KeyCodes.ENTER, target: "TitleScene" },
      { label: "[H]  High Scores",         key: Phaser.Input.Keyboard.KeyCodes.H,     target: "HighScoresScene" },
    ];
    buttons.forEach(({ label, key, target }, i) => {
      const t = this.add.text(cx, cy + 128 + i * 30, label, {
        fontSize: "17px",
        fontFamily: FONT_FAMILY,
        color: i === 0 ? TEXT_COLOR.BLUE : TEXT_COLOR.GOLD,
      }).setOrigin(0.5);
      if (i === 0) this.tweens.add({ targets: t, alpha: 0.3, duration: PULSE_DURATION, ease: "Linear", yoyo: true, repeat: -1 });
      this.input.keyboard!.addKey(key).once("down", () => {
        const extra = target === "HighScoresScene" ? { from: "GameOverScene" } : {};
        this.scene.start(target, extra);
      });
    });
  }
}
