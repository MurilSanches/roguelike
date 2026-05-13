// Cena Phaser — cobertura por playtest manual.
// Tipos verificados via tsc; nenhum unit test aplicável aqui.
import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY, PULSE_DURATION } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import type { PlayerProgress } from "../entities/PlayerProgress";
import { HighScoreManager } from "../ui/HighScoreManager";
import { calcEndlessScore, CLASS_SCORE_MULT, ENDLESS_START_DEPTH } from "../systems/EndlessScaling";

export interface VictoryData {
  progress: PlayerProgress;
  seed: number;
}

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super({ key: "VictoryScene" });
  }

  create(data: VictoryData): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const { progress, seed } = data;

    const mgr = new HighScoreManager(window.localStorage);
    mgr.submit({
      depth: progress.depth,
      kills: progress.kills,
      turns: progress.turns,
      level: progress.level,
      seed,
    });

    this.add.text(cx, cy - 160, "VOCÊ VENCEU!", {
      fontSize: "46px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.GOLD,
    }).setOrigin(0.5);

    const classLabel = progress.classId !== undefined ? progress.classId : "sem classe";
    const scoreMult = progress.classId !== undefined ? CLASS_SCORE_MULT[progress.classId] : 1.0;
    const score = calcEndlessScore(progress.depth, progress.kills, progress.classId);

    const stats = [
      `Ciclo completo concluído! (${ENDLESS_START_DEPTH} andares)`,
      `Classe: ${classLabel}  ×${scoreMult.toFixed(1)}`,
      `Score final: ${score.toLocaleString("pt-BR")}`,
      `Andar: ${progress.depth}  |  Nível: ${progress.level}`,
      `Inimigos mortos: ${progress.kills}  |  Turnos: ${progress.turns}`,
    ];
    stats.forEach((line, i) => {
      const color = i === 2 ? TEXT_COLOR.GOLD : TEXT_COLOR.LIGHT_GRAY;
      this.add.text(cx, cy - 80 + i * 28, line, {
        fontSize: i === 0 ? "15px" : "17px",
        fontFamily: FONT_FAMILY,
        color,
      }).setOrigin(0.5);
    });

    this.add.text(cx, cy + 65, "Modo Endless: inimigos ficam mais fortes a cada 5 andares.", {
      fontSize: "13px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.DIM,
    }).setOrigin(0.5);

    const buttons = [
      { label: "[C]  Continuar no Modo Endless", key: Phaser.Input.Keyboard.KeyCodes.C, endless: true },
      { label: "[Enter]  Nova partida",           key: Phaser.Input.Keyboard.KeyCodes.ENTER, endless: false },
    ];

    buttons.forEach(({ label, key, endless }, i) => {
      const color = i === 0 ? TEXT_COLOR.GOLD : TEXT_COLOR.BLUE;
      const t = this.add.text(cx, cy + 108 + i * 36, label, {
        fontSize: "18px",
        fontFamily: FONT_FAMILY,
        color,
      }).setOrigin(0.5);
      if (i === 0) this.tweens.add({ targets: t, alpha: 0.3, duration: PULSE_DURATION, ease: "Linear", yoyo: true, repeat: -1 });

      this.input.keyboard!.addKey(key).once("down", () => {
        if (endless) {
          const p: PlayerProgress = { ...progress, endless: true };
          this.scene.start("GameScene", { seed, depth: ENDLESS_START_DEPTH + 1, progress: p });
        } else {
          this.scene.start("TitleScene");
        }
      });
    });
  }
}
