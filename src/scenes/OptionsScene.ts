import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY, PULSE_DURATION } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";

const STORAGE_KEY = "roguelike_vol";
const LEVELS = [0, 0.25, 0.5, 0.75, 1.0];
const LABELS = ["0%", "25%", "50%", "75%", "100%"];

export const loadVolume = (): number => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return 0.75;
    const v = parseFloat(raw);
    return isNaN(v) ? 0.75 : Math.max(0, Math.min(1, v));
  } catch {
    return 0.75;
  }
};

const saveVolume = (v: number): void => {
  try { localStorage.setItem(STORAGE_KEY, String(v)); } catch { /* ignore */ }
};

export class OptionsScene extends Phaser.Scene {
  constructor() { super({ key: "OptionsScene" }); }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add.text(cx, cy - 130, "OPÇÕES", {
      fontSize: "38px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.BLUE,
    }).setOrigin(0.5);

    let volIdx = LEVELS.indexOf(loadVolume());
    if (volIdx < 0) volIdx = 3; // default 75%

    const volRow = this.add.text(cx, cy, "", {
      fontSize: "22px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.LIGHT_GRAY,
    }).setOrigin(0.5);

    const refresh = () => {
      volRow.setText(`Volume:    [◄]  ${LABELS[volIdx]!}  [►]`);
    };
    refresh();

    this.add.text(cx, cy - 48, "Som", {
      fontSize: "14px", fontFamily: FONT_FAMILY, color: "#666666",
    }).setOrigin(0.5);

    this.add.text(cx, cy + 56, "Use  ←  →  para ajustar", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.VERY_DARK,
    }).setOrigin(0.5);

    const hint = this.add.text(cx, cy + 150, "[Enter] ou [Esc]  Salvar e voltar", {
      fontSize: "15px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: PULSE_DURATION, ease: "Linear", yoyo: true, repeat: -1 });

    const kb = this.input.keyboard!;
    const left  = kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    const right = kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);

    this.input.keyboard!.on("keydown", (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft"  && volIdx > 0)              { volIdx--; refresh(); }
      if (e.code === "ArrowRight" && volIdx < LEVELS.length - 1) { volIdx++; refresh(); }
    });

    const done = () => {
      saveVolume(LEVELS[volIdx]!);
      left.destroy();
      right.destroy();
      this.scene.start("TitleScene");
    };
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).once("down", done);
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).once("down",   done);
  }
}
