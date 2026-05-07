import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import { TEX } from "../config/texKeys";
import {
  availableKills,
  buyUpgrade,
  canBuyUpgrade,
  loadMeta,
  saveMeta,
  upgradeCost,
  UPGRADE_EFFECT,
  UPGRADE_LABEL,
  UPGRADE_MAX,
  UPGRADE_ORDER,
  type MetaData,
  type UpgradeId,
} from "../systems/MetaProgress";

const UPGRADE_ICON_TEX: Record<UpgradeId, string> = {
  hp:         TEX.ARTIFACT_HP,
  atk:        TEX.SWORD,
  def:        TEX.CHAIN,
  xp_mult:    TEX.ARTIFACT_ATK,
  gold_mult:  TEX.UPGRADE_GOLD,
  enemy_slow: TEX.UPGRADE_TIME,
};

export class UpgradeShopScene extends Phaser.Scene {
  private meta!: MetaData;
  private selectedIdx = 0;
  private rows: Phaser.GameObjects.Text[] = [];
  private iconGOs: Phaser.GameObjects.Image[] = [];
  private killsText!: Phaser.GameObjects.Text;
  private detailText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: "UpgradeShopScene" });
  }

  init(): void {
    this.selectedIdx = 0;
    this.meta = loadMeta();
  }

  create(): void {
    const cx = GAME_WIDTH / 2;

    this.add.text(cx, 28, "Melhorias Permanentes", {
      fontSize: "26px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.GOLD,
    }).setOrigin(0.5);

    this.killsText = this.add.text(cx, 58, "", {
      fontSize: "14px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.MID_GRAY,
    }).setOrigin(0.5);

    this.add.text(cx, 78, "[↑↓] navegar   [Enter] comprar   [Esc] voltar", {
      fontSize: "11px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5);

    const startY = 105;
    const lineH = 42;

    UPGRADE_ORDER.forEach((id, i) => {
      const rowY = startY + i * lineH;
      const icon = this.add.image(20, rowY + lineH / 2, UPGRADE_ICON_TEX[id])
        .setDisplaySize(24, 24)
        .setOrigin(0.5, 0.5);
      this.iconGOs.push(icon);

      const t = this.add.text(46, rowY, "", {
        fontSize: "15px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.MID_GRAY,
        wordWrap: { width: GAME_WIDTH - 76 },
      }).setOrigin(0, 0);
      this.rows.push(t);
    });

    this.detailText = this.add.text(cx, GAME_HEIGHT - 28, "", {
      fontSize: "12px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5);

    this.refresh();

    const kb = this.input.keyboard!;
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP).on("down", () => {
      this.selectedIdx = (this.selectedIdx - 1 + UPGRADE_ORDER.length) % UPGRADE_ORDER.length;
      this.refresh();
    });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN).on("down", () => {
      this.selectedIdx = (this.selectedIdx + 1) % UPGRADE_ORDER.length;
      this.refresh();
    });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).on("down", () => {
      this.tryBuy();
    });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).on("down", () => {
      this.scene.start("TitleScene");
    });
  }

  private refresh(): void {
    const available = availableKills(this.meta);
    this.killsText.setText(`Kills disponíveis: ${available}`);

    UPGRADE_ORDER.forEach((id: UpgradeId, i) => {
      const level = this.meta.upgrades[id];
      const max   = UPGRADE_MAX[id];
      const cost  = upgradeCost(this.meta, id);
      const affordable = canBuyUpgrade(this.meta, id);
      const maxed  = level >= max;
      const isSelected = i === this.selectedIdx;

      const prefix = isSelected ? "▶ " : "  ";
      const stars  = "★".repeat(level) + "☆".repeat(max - level);
      const costStr = maxed ? "MÁXIMO" : `${cost} kills`;
      const label  = UPGRADE_LABEL[id];

      let color: string = TEXT_COLOR.MID_GRAY;
      if (maxed)                          color = TEXT_COLOR.DARK_GRAY;
      else if (isSelected && affordable)  color = TEXT_COLOR.GOLD;
      else if (isSelected)                color = TEXT_COLOR.RED;

      this.rows[i]!.setText(`${prefix}${label}  [${stars}]  — ${costStr}`);
      this.rows[i]!.setColor(color);
    });

    const id: UpgradeId = UPGRADE_ORDER[this.selectedIdx]!;
    this.detailText.setText(UPGRADE_EFFECT[id]);
  }

  private tryBuy(): void {
    const id: UpgradeId = UPGRADE_ORDER[this.selectedIdx]!;
    if (buyUpgrade(this.meta, id)) {
      saveMeta(this.meta);
      this.refresh();
    }
  }
}
