import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY, PULSE_DURATION } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";

export class CreditsScene extends Phaser.Scene {
  constructor() { super({ key: "CreditsScene" }); }

  create(): void {
    const cx = GAME_WIDTH / 2;

    this.add.text(cx, 50, "CRÉDITOS", {
      fontSize: "36px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.BLUE,
    }).setOrigin(0.5);

    const sections: Array<{ title: string; lines: string[]; color: string }> = [
      {
        title: "Engine & Linguagem",
        lines: ["Phaser 3.90  ·  TypeScript  ·  Vite"],
        color: TEXT_COLOR.PURPLE,
      },
      {
        title: "Testes",
        lines: ["Vitest  ·  186 testes de lógica pura"],
        color: TEXT_COLOR.BLUE,
      },
      {
        title: "Geração Procedural",
        lines: ["Dungeon: BFS + quartos aleatórios", "RNG: Mulberry32 (seeded, reproduzível)"],
        color: TEXT_COLOR.GREEN,
      },
      {
        title: "Áudio",
        lines: ["Web Audio API — síntese procedural", "Sem arquivos de som externos"],
        color: TEXT_COLOR.GOLD,
      },
      {
        title: "Sistema de Combate",
        lines: ["Turn-based · Melee + Ranged + Boss AI", "Loot drops · XP · Level-up"],
        color: TEXT_COLOR.BOSS,
      },
    ];

    let y = 130;
    for (const { title, lines, color } of sections) {
      this.add.text(cx, y, title, {
        fontSize: "15px", fontFamily: FONT_FAMILY, color,
      }).setOrigin(0.5);
      y += 22;
      for (const line of lines) {
        this.add.text(cx, y, line, {
          fontSize: "14px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DIM,
        }).setOrigin(0.5);
        y += 20;
      }
      y += 14;
    }

    const back = this.add.text(cx, GAME_HEIGHT - 36, "[Enter] ou [Esc]  Voltar", {
      fontSize: "14px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5);
    this.tweens.add({ targets: back, alpha: 0.3, duration: PULSE_DURATION, ease: "Linear", yoyo: true, repeat: -1 });

    const kb = this.input.keyboard!;
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).once("down", () => this.scene.start("TitleScene"));
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).once("down",   () => this.scene.start("TitleScene"));
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.C).once("down",     () => this.scene.start("TitleScene"));
  }
}
