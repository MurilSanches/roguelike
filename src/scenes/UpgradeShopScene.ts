import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import { TEX } from "../config/texKeys";
import {
  availableKills,
  buyUnlock,
  buyUpgrade,
  canBuyUnlock,
  canBuyUpgrade,
  loadMeta,
  saveMeta,
  UNLOCK_COST,
  UNLOCK_EFFECT,
  UNLOCK_LABEL,
  UNLOCK_ORDER,
  upgradeCost,
  UPGRADE_EFFECT,
  UPGRADE_LABEL,
  UPGRADE_MAX,
  UPGRADE_ORDER,
  type MetaData,
  type UnlockId,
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

const UNLOCK_ICON_TEX: Record<UnlockId, string> = {
  unlock_parry:         TEX.CHAIN,
  unlock_kite_range:    TEX.BOW,
  unlock_combo_cap:     TEX.ARTIFACT_ATK,
  unlock_shadow_turns:  TEX.DAGGER,
  unlock_relic_shop:    TEX.RELIC_BLOOD_AMULET,
  unlock_portal_early:  TEX.ARTIFACT_DEF,
};

type SlotKind = { type: "upgrade"; id: UpgradeId } | { type: "unlock"; id: UnlockId };

const ALL_SLOTS: SlotKind[] = [
  ...UPGRADE_ORDER.map((id): SlotKind => ({ type: "upgrade", id })),
  ...UNLOCK_ORDER.map((id): SlotKind => ({ type: "unlock", id })),
];

const UPGRADE_COUNT = UPGRADE_ORDER.length;
const UNLOCK_COUNT  = UNLOCK_ORDER.length;
const TOTAL         = UPGRADE_COUNT + UNLOCK_COUNT;

const LINE_H     = 34;
const START_Y    = 108;
const SECTION2_Y = START_Y + UPGRADE_COUNT * LINE_H + 22;

export class UpgradeShopScene extends Phaser.Scene {
  private meta!: MetaData;
  private selectedIdx = 0;
  private upgradeRows: Phaser.GameObjects.Text[] = [];
  private unlockRows:  Phaser.GameObjects.Text[] = [];
  private iconGOs: Phaser.GameObjects.Image[] = [];
  private unlockIconGOs: Phaser.GameObjects.Image[] = [];
  private killsText!:  Phaser.GameObjects.Text;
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

    // --- Atributos header ---
    this.add.text(8, START_Y - 14, "── Atributos ──", {
      fontSize: "11px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0, 0.5);

    UPGRADE_ORDER.forEach((id, i) => {
      const rowY = START_Y + i * LINE_H;
      const icon = this.add.image(20, rowY + LINE_H / 2, UPGRADE_ICON_TEX[id])
        .setDisplaySize(22, 22)
        .setOrigin(0.5, 0.5);
      this.iconGOs.push(icon);
      const t = this.add.text(44, rowY, "", {
        fontSize: "14px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.MID_GRAY,
        wordWrap: { width: GAME_WIDTH - 56 },
      }).setOrigin(0, 0);
      this.upgradeRows.push(t);
    });

    // --- Mecânicas header ---
    this.add.text(8, SECTION2_Y - 14, "── Mecânicas ──", {
      fontSize: "11px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0, 0.5);

    UNLOCK_ORDER.forEach((id, i) => {
      const rowY = SECTION2_Y + i * LINE_H;
      const icon = this.add.image(20, rowY + LINE_H / 2, UNLOCK_ICON_TEX[id])
        .setDisplaySize(22, 22)
        .setOrigin(0.5, 0.5);
      this.unlockIconGOs.push(icon);
      const t = this.add.text(44, rowY, "", {
        fontSize: "14px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.MID_GRAY,
        wordWrap: { width: GAME_WIDTH - 56 },
      }).setOrigin(0, 0);
      this.unlockRows.push(t);
    });

    this.detailText = this.add.text(cx, GAME_HEIGHT - 22, "", {
      fontSize: "12px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5);

    this.refresh();

    const kb = this.input.keyboard!;
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP).on("down", () => {
      this.selectedIdx = (this.selectedIdx - 1 + TOTAL) % TOTAL;
      this.refresh();
    });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN).on("down", () => {
      this.selectedIdx = (this.selectedIdx + 1) % TOTAL;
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
      const isSelected = this.selectedIdx === i;

      const prefix = isSelected ? "▶ " : "  ";
      const stars  = "★".repeat(level) + "☆".repeat(max - level);
      const costStr = maxed ? "MÁXIMO" : `${cost} kills`;

      let color: string = TEXT_COLOR.MID_GRAY;
      if (maxed)                          color = TEXT_COLOR.DARK_GRAY;
      else if (isSelected && affordable)  color = TEXT_COLOR.GOLD;
      else if (isSelected)                color = TEXT_COLOR.RED;

      this.upgradeRows[i]!.setText(`${prefix}${UPGRADE_LABEL[id]}  [${stars}]  — ${costStr}`);
      this.upgradeRows[i]!.setColor(color);
    });

    UNLOCK_ORDER.forEach((id: UnlockId, i) => {
      const unlocked   = this.meta.unlocks[id];
      const affordable = canBuyUnlock(this.meta, id);
      const isSelected = this.selectedIdx === UPGRADE_COUNT + i;

      const prefix   = isSelected ? "▶ " : "  ";
      const statusStr = unlocked ? "✓ DESBLOQUEADO" : `${UNLOCK_COST[id]} kills`;

      let color: string = TEXT_COLOR.MID_GRAY;
      if (unlocked)                        color = TEXT_COLOR.DARK_GRAY;
      else if (isSelected && affordable)   color = TEXT_COLOR.GOLD;
      else if (isSelected)                 color = TEXT_COLOR.RED;

      this.unlockRows[i]!.setText(`${prefix}${UNLOCK_LABEL[id]}  — ${statusStr}`);
      this.unlockRows[i]!.setColor(color);
    });

    const slot = ALL_SLOTS[this.selectedIdx]!;
    const detail = slot.type === "upgrade"
      ? UPGRADE_EFFECT[slot.id]
      : UNLOCK_EFFECT[slot.id];
    this.detailText.setText(detail);
  }

  private tryBuy(): void {
    const slot = ALL_SLOTS[this.selectedIdx]!;
    let bought = false;
    if (slot.type === "upgrade") {
      bought = buyUpgrade(this.meta, slot.id);
    } else {
      bought = buyUnlock(this.meta, slot.id);
    }
    if (bought) {
      saveMeta(this.meta);
      this.refresh();
    }
  }
}
