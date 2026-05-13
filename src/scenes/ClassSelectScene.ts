import * as Phaser from "phaser";
import { TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY } from "../config/ui";
import { GAME_WIDTH } from "../config/phaserConfig";
import { CLASS_DEFS, CLASS_ORDER, type ClassId } from "../entities/PlayerClass";
import { createProgress } from "../entities/PlayerProgress";
import { applyMetaToProgress, loadMeta } from "../systems/MetaProgress";
import { loadRun } from "../systems/SaveSystem";
import { TEX } from "../config/texKeys";

const CLASS_ICON_TEX: Record<ClassId, string> = {
  guerreiro:  TEX.SWORD,
  arqueiro:   TEX.BOW,
  mago:       TEX.ARTIFACT_ATK,
  samurai:    TEX.SWORD,
  bardo:      TEX.DAGGER,
  bandoleiro: TEX.ARROW_POISON,
};

export interface ClassSelectData {
  seed?: number;
  continuing?: boolean;
}

export class ClassSelectScene extends Phaser.Scene {
  private selectedIdx = 0;
  private cards: Phaser.GameObjects.Text[] = [];
  private classIcons: Phaser.GameObjects.Image[] = [];
  private detailName!: Phaser.GameObjects.Text;
  private detailDesc!: Phaser.GameObjects.Text;
  private detailStats!: Phaser.GameObjects.Text;
  private portrait!: Phaser.GameObjects.Image;
  private seedVal: number | undefined;
  private continuing = false;

  constructor() {
    super({ key: "ClassSelectScene" });
  }

  init(data: ClassSelectData): void {
    this.selectedIdx = 0;
    this.seedVal = data.seed;
    this.continuing = data.continuing ?? false;
  }

  create(): void {
    if (this.continuing) {
      const save = loadRun();
      if (save) {
        this.scene.start("GameScene", {
          seed: save.seed,
          depth: save.depth,
          progress: save.progress,
          floorPlan: save.floorPlan,
        });
      } else {
        this.scene.start("TitleScene");
      }
      return;
    }

    const cx = GAME_WIDTH / 2;

    this.add.text(cx, 32, "Escolha sua Classe", {
      fontSize: "28px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.BLUE,
    }).setOrigin(0.5);

    this.add.text(cx, 60, "[↑↓] navegar   [Enter] confirmar   [Esc] voltar", {
      fontSize: "12px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(0.5);

    const listX = 90;
    const listStartY = 100;
    const lineH = 34;

    CLASS_ORDER.forEach((id, i) => {
      const cls = CLASS_DEFS[id];
      const icon = this.add.image(listX - 16, listStartY + i * lineH, CLASS_ICON_TEX[id])
        .setDisplaySize(20, 20)
        .setOrigin(0.5, 0.5)
        .setAlpha(0.5);
      this.classIcons.push(icon);
      const t = this.add.text(listX, listStartY + i * lineH, cls.name, {
        fontSize: "17px",
        fontFamily: FONT_FAMILY,
        color: TEXT_COLOR.MID_GRAY,
      }).setOrigin(0, 0.5);
      this.cards.push(t);
    });

    const detailX = GAME_WIDTH * 0.45;
    const detailY = 100;

    this.detailName = this.add.text(detailX, detailY, "", {
      fontSize: "20px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.GOLD,
    }).setOrigin(0, 0);

    this.detailDesc = this.add.text(detailX, detailY + 34, "", {
      fontSize: "13px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.MID_GRAY,
      wordWrap: { width: 270 },
    }).setOrigin(0, 0);

    this.detailStats = this.add.text(detailX, detailY + 90, "", {
      fontSize: "13px",
      fontFamily: FONT_FAMILY,
      color: TEXT_COLOR.WHITE ?? "#ffffff",
    }).setOrigin(0, 0);

    const firstId = CLASS_ORDER[0]!;
    this.portrait = this.add.image(680, 175, `_class_${firstId}`, 0)
      .setDisplaySize(110, 110)
      .setOrigin(0.5, 0.5);

    this.refreshDetail();

    const kb = this.input.keyboard!;
    const up    = kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    const down  = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    const enter = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    const esc   = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    up.on("down",    () => { this.selectedIdx = (this.selectedIdx - 1 + CLASS_ORDER.length) % CLASS_ORDER.length; this.refreshDetail(); });
    down.on("down",  () => { this.selectedIdx = (this.selectedIdx + 1) % CLASS_ORDER.length; this.refreshDetail(); });
    enter.on("down", () => { this.startGame(); });
    esc.on("down",   () => { this.scene.start("TitleScene"); });
  }

  private refreshDetail(): void {
    const id: ClassId = CLASS_ORDER[this.selectedIdx]!;
    const cls = CLASS_DEFS[id];

    this.cards.forEach((t, i) => {
      t.setColor(i === this.selectedIdx ? TEXT_COLOR.GOLD : TEXT_COLOR.MID_GRAY);
      t.setText((i === this.selectedIdx ? "▶ " : "  ") + CLASS_DEFS[CLASS_ORDER[i]!]!.name);
    });
    this.classIcons.forEach((icon, i) => {
      icon.setAlpha(i === this.selectedIdx ? 1.0 : 0.4);
    });

    this.portrait.setTexture(`_class_${id}`, 0).setDisplaySize(110, 110);
    this.detailName.setText(cls.name);
    this.detailDesc.setText(cls.description);

    const meleeBonus = cls.startingMelee === "sword" ? 2 : cls.startingMelee === "dagger" ? 1 : 0;
    const atkDisplay = cls.baseAttack + meleeBonus;
    const weapon = cls.startingMelee
      ? (cls.startingMelee === "sword" ? "Espada Bronze" : "Adaga Bronze")
      : cls.startingRanged
        ? "Arco Bronze"
        : "Nenhuma";

    const bonusLines: string[] = [];
    if (cls.bonus.armorDefBonus > 0)     bonusLines.push(`+${cls.bonus.armorDefBonus} DEF ao equipar armadura`);
    if (cls.bonus.bowRangeBonus > 0)      bonusLines.push(`Alcance arco +${cls.bonus.bowRangeBonus}`);
    if (cls.bonus.rangedDamageMult > 1.0) bonusLines.push(`Dano projéteis ×${cls.bonus.rangedDamageMult.toFixed(1)}`);
    if (cls.bonus.critChance > 0)         bonusLines.push(`Crítico ${(cls.bonus.critChance * 100).toFixed(0)}% por ataque`);
    if (cls.bonus.buffExtendOnKill > 0)   bonusLines.push(`+${cls.bonus.buffExtendOnKill}s nos buffs por kill`);
    if (cls.bonus.rollCdReduction > 0)    bonusLines.push(`Cooldown de rolamento -${cls.bonus.rollCdReduction}`);

    this.detailStats.setText(
      `HP: ${cls.baseHp}   ATK: ${atkDisplay}   DEF: ${cls.baseDefense}\n` +
      `Arma inicial: ${weapon}` +
      (cls.startingArrowsPoison > 0 ? ` + ${cls.startingArrowsPoison} flechas venenosas` : "") + "\n\n" +
      `Bônus:\n${bonusLines.join("\n")}`,
    );
  }

  private startGame(): void {
    const classId: ClassId = CLASS_ORDER[this.selectedIdx]!;
    const progress = createProgress(classId);
    applyMetaToProgress(loadMeta(), progress);
    this.scene.start("GameScene", { seed: this.seedVal, depth: 1, progress });
  }
}
