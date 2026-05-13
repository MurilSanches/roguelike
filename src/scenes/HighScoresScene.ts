import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY, PULSE_DURATION } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import { HighScoreManager } from "../ui/HighScoreManager";
import { EndlessHighScoreManager } from "../ui/EndlessHighScore";
import type { ClassId } from "../entities/PlayerClass";

const CLASS_LABELS: Record<ClassId, string> = {
  guerreiro: "Guerreiro",
  arqueiro: "Arqueiro",
  mago: "Mago",
  samurai: "Samurai",
  bardo: "Bardo",
  bandoleiro: "Bandoleiro",
};

const CLASS_IDS: (ClassId | undefined)[] = [
  undefined,
  "guerreiro", "arqueiro", "mago", "samurai", "bardo", "bandoleiro",
];

export class HighScoresScene extends Phaser.Scene {
  private tab: "normal" | "endless" = "normal";
  private endlessClassIdx = 0;

  constructor() {
    super({ key: "HighScoresScene" });
  }

  create(): void {
    this.tab = "normal";
    this.endlessClassIdx = 0;
    this.drawScene();
  }

  private drawScene(): void {
    this.children.removeAll(true);

    const cx = GAME_WIDTH / 2;

    // Tabs
    const tabs: Array<{ label: string; key: number; value: "normal" | "endless" }> = [
      { label: "[1] Normal",  key: Phaser.Input.Keyboard.KeyCodes.ONE,   value: "normal" },
      { label: "[2] Endless", key: Phaser.Input.Keyboard.KeyCodes.TWO,   value: "endless" },
    ];
    tabs.forEach(({ label, key, value }, i) => {
      const active = this.tab === value;
      this.add.text(cx - 90 + i * 180, 48, label, {
        fontSize: "18px",
        fontFamily: FONT_FAMILY,
        color: active ? TEXT_COLOR.GOLD : TEXT_COLOR.DIM,
      }).setOrigin(0.5);
      this.input.keyboard!.addKey(key).once("down", () => {
        this.tab = value;
        this.drawScene();
      });
    });

    if (this.tab === "normal") {
      this.drawNormal(cx);
    } else {
      this.drawEndless(cx);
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

  private drawNormal(cx: number): void {
    const mgr = new HighScoreManager(window.localStorage);
    const scores = mgr.load();

    this.add.text(cx, 16, "HIGH SCORES", {
      fontSize: "28px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.GOLD,
    }).setOrigin(0.5);

    if (scores.length === 0) {
      this.add.text(cx, GAME_HEIGHT / 2, "Nenhum score registrado ainda.", {
        fontSize: "18px",
        fontFamily: FONT_FAMILY,
        color: "#666666",
      }).setOrigin(0.5);
      return;
    }

    const colX = [80, 220, 330, 430, 530, 660];
    const headers = ["#", "Andar", "Mortes", "Nível", "Turnos", "Data"];
    const colors  = [TEXT_COLOR.MID_GRAY, TEXT_COLOR.GOLD, TEXT_COLOR.RED, TEXT_COLOR.BLUE, TEXT_COLOR.LIGHT_GRAY, TEXT_COLOR.DIM];

    headers.forEach((h, i) => {
      this.add.text(colX[i]!, 80, h, { fontSize: "14px", fontFamily: FONT_FAMILY, color: colors[i]! }).setOrigin(0, 0);
    });
    this.add.rectangle(cx, 98, GAME_WIDTH - 80, 1, 0x444444).setOrigin(0.5, 0);

    scores.forEach((s, idx) => {
      const y = 108 + idx * 38;
      const rowColor = idx === 0 ? TEXT_COLOR.RANK_GOLD : idx < 3 ? TEXT_COLOR.RANK_SILVER : TEXT_COLOR.DIM;
      const cols = [`${idx + 1}`, `${s.depth}`, `${s.kills}`, `${s.level}`, `${s.turns}`, s.date];
      cols.forEach((val, ci) => {
        this.add.text(colX[ci]!, y, val, {
          fontSize: "16px", fontFamily: FONT_FAMILY, color: ci === 0 ? colors[ci]! : rowColor,
        }).setOrigin(0, 0);
      });
    });
  }

  private drawEndless(cx: number): void {
    this.add.text(cx, 16, "ENDLESS — RANKING", {
      fontSize: "28px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.GOLD,
    }).setOrigin(0.5);

    // Class filter tabs
    const classLabels = ["Todas", ...Object.values(CLASS_LABELS)];
    const tabW = Math.floor((GAME_WIDTH - 40) / classLabels.length);
    classLabels.forEach((label, i) => {
      const active = i === this.endlessClassIdx;
      this.add.text(20 + i * tabW + tabW / 2, 72, label, {
        fontSize: "12px",
        fontFamily: FONT_FAMILY,
        color: active ? TEXT_COLOR.GOLD : TEXT_COLOR.DIM,
      }).setOrigin(0.5);
    });

    // arrow keys to switch class
    this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT).once("down", () => {
      this.endlessClassIdx = (this.endlessClassIdx - 1 + CLASS_IDS.length) % CLASS_IDS.length;
      this.drawScene();
    });
    this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT).once("down", () => {
      this.endlessClassIdx = (this.endlessClassIdx + 1) % CLASS_IDS.length;
      this.drawScene();
    });

    const selectedClass = CLASS_IDS[this.endlessClassIdx];
    const mgr = new EndlessHighScoreManager(window.localStorage);
    const scores = selectedClass !== undefined ? mgr.load(selectedClass) : mgr.loadAll();

    if (scores.length === 0) {
      this.add.text(cx, GAME_HEIGHT / 2, "Nenhum score endless ainda.", {
        fontSize: "18px",
        fontFamily: FONT_FAMILY,
        color: "#666666",
      }).setOrigin(0.5);
      this.add.text(cx, GAME_HEIGHT / 2 + 30, "← → para filtrar por classe", {
        fontSize: "13px",
        fontFamily: FONT_FAMILY,
        color: TEXT_COLOR.DIM,
      }).setOrigin(0.5);
      return;
    }

    const colX = [60, 180, 310, 440, 570, 700];
    const headers = ["#", "Score", "Andar", "Mortes", "Classe", "Data"];
    const colors  = [TEXT_COLOR.MID_GRAY, TEXT_COLOR.GOLD, TEXT_COLOR.DEPTH, TEXT_COLOR.RED, TEXT_COLOR.GREEN, TEXT_COLOR.DIM];

    headers.forEach((h, i) => {
      this.add.text(colX[i]!, 90, h, { fontSize: "13px", fontFamily: FONT_FAMILY, color: colors[i]! }).setOrigin(0, 0);
    });
    this.add.rectangle(cx, 107, GAME_WIDTH - 40, 1, 0x444444).setOrigin(0.5, 0);

    scores.forEach((s, idx) => {
      const y = 116 + idx * 36;
      const rowColor = idx === 0 ? TEXT_COLOR.RANK_GOLD : idx < 3 ? TEXT_COLOR.RANK_SILVER : TEXT_COLOR.DIM;
      const classLabel = s.classId !== undefined ? (CLASS_LABELS[s.classId] ?? s.classId) : "—";
      const cols = [
        `${idx + 1}`,
        s.score.toLocaleString("pt-BR"),
        `${s.depth}`,
        `${s.kills}`,
        classLabel,
        s.date,
      ];
      cols.forEach((val, ci) => {
        this.add.text(colX[ci]!, y, val, {
          fontSize: "15px", fontFamily: FONT_FAMILY, color: ci === 0 ? colors[ci]! : rowColor,
        }).setOrigin(0, 0);
      });
    });

    this.add.text(cx, GAME_HEIGHT - 58, "← → filtrar por classe", {
      fontSize: "12px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.DIM,
    }).setOrigin(0.5);
  }

  private goBack(): void {
    this.scene.start("TitleScene");
  }
}
