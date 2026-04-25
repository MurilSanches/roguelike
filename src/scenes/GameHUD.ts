import * as Phaser from "phaser";
import { COLOR, TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import type { Player } from "../entities/Player";
import type { Enemy } from "../entities/Enemy";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";

const HP_BAR_W   = 180;
const HP_BAR_H   = 16;
const BOSS_BAR_W = 300;
const BOSS_BAR_H = 16;
const PAD        = 10;
const LOG_LINES  = 5;
const LOG_LINE_H = 16;

const LOG_TONE: Record<string, string> = {
  info:   "#cccccc",
  combat: "#f0c864",
  death:  "#f05a5a",
  good:   "#64f078",
  bad:    "#f05a5a",
};

export interface HUDState {
  depth: number;
  player: Player;
  progress: PlayerProgress;
  enemies: readonly Enemy[];
  sounds: SoundSystem;
  aimMode: boolean;
  playerBuffTurns: number;
  buffAtk: number;
  playerDefBuffTurns: number;
  buffDef: number;
  log: MessageLog;
}

export class GameHUD {
  private hpBar!: Phaser.GameObjects.Rectangle;
  private hpBarBg!: Phaser.GameObjects.Rectangle;
  private hpText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private logTexts: Phaser.GameObjects.Text[] = [];
  private depthText!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;
  private potionText!: Phaser.GameObjects.Text;
  private meleeText!: Phaser.GameObjects.Text;
  private bowText!: Phaser.GameObjects.Text;
  private armorText!: Phaser.GameObjects.Text;
  private bossBarBg!: Phaser.GameObjects.Rectangle;
  private bossBar!: Phaser.GameObjects.Rectangle;
  private bossNameText!: Phaser.GameObjects.Text;
  private bossHpText!: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene) {}

  build(): void {
    const layer = this.scene.add.layer().setDepth(100);
    const bossBarX = (GAME_WIDTH - BOSS_BAR_W) / 2;
    const bossBarY = GAME_HEIGHT - 115;

    this.hpBarBg = this.scene.add.rectangle(PAD, PAD, HP_BAR_W, HP_BAR_H, COLOR.HP_BAR_BG)
      .setOrigin(0).setScrollFactor(0);
    this.hpBar = this.scene.add.rectangle(PAD, PAD, HP_BAR_W, HP_BAR_H, COLOR.HP_BAR_HEALTHY)
      .setOrigin(0).setScrollFactor(0);
    this.hpText = this.scene.add.text(PAD + 6, PAD + HP_BAR_H / 2, "", {
      fontSize: "12px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.WHITE,
    }).setOrigin(0, 0.5).setScrollFactor(0);
    this.levelText = this.scene.add.text(PAD + HP_BAR_W + 8, PAD + HP_BAR_H / 2, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.GOLD,
    }).setOrigin(0, 0.5).setScrollFactor(0);
    this.meleeText = this.scene.add.text(PAD, PAD + HP_BAR_H + 6, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.LIGHT_GRAY,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.bowText = this.scene.add.text(PAD, PAD + HP_BAR_H + 22, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.BOW,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.armorText = this.scene.add.text(PAD, PAD + HP_BAR_H + 38, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.ARMOR,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.potionText = this.scene.add.text(PAD, PAD + HP_BAR_H + 54, "", {
      fontSize: "12px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.POTION,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.depthText = this.scene.add.text(GAME_WIDTH - PAD, PAD, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DEPTH,
    }).setOrigin(1, 0).setScrollFactor(0);
    this.muteText = this.scene.add.text(GAME_WIDTH / 2, PAD, "", {
      fontSize: "12px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.MUTE,
    }).setOrigin(0.5, 0).setScrollFactor(0);

    this.logTexts = [];
    for (let i = 0; i < LOG_LINES; i++) {
      this.logTexts.push(
        this.scene.add.text(PAD + 8, GAME_HEIGHT - PAD - LOG_LINE_H * (LOG_LINES - i), "", {
          fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.LIGHT_GRAY,
        }).setScrollFactor(0).setAlpha(0.9),
      );
    }

    this.bossNameText = this.scene.add.text(GAME_WIDTH / 2, bossBarY - 18, "", {
      fontSize: "14px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.BOSS,
    }).setOrigin(0.5, 0).setScrollFactor(0).setVisible(false);
    this.bossBarBg = this.scene.add
      .rectangle(bossBarX, bossBarY, BOSS_BAR_W, BOSS_BAR_H, COLOR.BOSS_BAR_BG)
      .setOrigin(0).setScrollFactor(0).setVisible(false);
    this.bossBar = this.scene.add
      .rectangle(bossBarX, bossBarY, BOSS_BAR_W, BOSS_BAR_H, COLOR.BOSS_BAR_FILL)
      .setOrigin(0).setScrollFactor(0).setVisible(false);
    this.bossHpText = this.scene.add.text(GAME_WIDTH / 2, bossBarY + BOSS_BAR_H / 2, "", {
      fontSize: "12px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.WHITE,
    }).setOrigin(0.5, 0.5).setScrollFactor(0).setVisible(false);

    layer.add([
      this.hpBarBg, this.hpBar, this.hpText, this.levelText,
      this.meleeText, this.bowText, this.armorText, this.potionText,
      this.depthText, this.muteText,
      this.bossNameText, this.bossBarBg, this.bossBar, this.bossHpText,
      ...this.logTexts,
    ]);
  }

  update(s: HUDState): void {
    const { hp, maxHp } = s.player.stats;
    const ratio = maxHp > 0 ? Math.max(0, hp) / maxHp : 0;
    this.hpBar.width = HP_BAR_W * ratio;
    this.hpBar.fillColor = ratio > 0.33 ? COLOR.HP_BAR_HEALTHY : COLOR.HP_BAR_LOW;
    this.hpText.setText(`HP ${hp} / ${maxHp}`);
    this.levelText.setText(`Lv ${s.progress.level}  XP ${s.progress.xp}/${s.progress.xpToNext}`);
    this.potionText.setText(
      `! ${s.progress.potions}[Q]  F:${s.progress.potionsFury}[E]  T:${s.progress.potionsTank}[R]`,
    );
    this.depthText.setText(
      `Andar ${s.depth}  Ouro: ${s.progress.gold}` +
      (s.playerBuffTurns    > 0 ? `  ATK+${s.buffAtk}(${s.playerBuffTurns})`       : "") +
      (s.playerDefBuffTurns > 0 ? `  DEF+${s.buffDef}(${s.playerDefBuffTurns})` : ""),
    );
    this.muteText.setText(s.sounds.muted ? "(N) MUDO" : "");

    this.updateWeaponText(s);
    this.updateArmorText(s.progress.equipped.armor);
    this.updateBossBar(s.enemies);
    this.updateLog(s.log);
  }

  private updateWeaponText(s: HUDState): void {
    const melee  = s.progress.equipped.melee;
    const ranged = s.progress.equipped.ranged;

    if (melee === "dagger") {
      this.meleeText.setText("- Adaga  +1 ATK");
      this.meleeText.setColor("#a0a0e0");
    } else if (melee === "sword") {
      this.meleeText.setText("- Espada  +2 ATK");
      this.meleeText.setColor("#e0e0e0");
    } else {
      this.meleeText.setText("");
    }

    if (ranged === "bow") {
      this.bowText.setText(
        s.aimMode
          ? ") MIRANDO... [Enter] disparar  [F/Esc] cancelar"
          : ") Arco  [F] mirar",
      );
      this.bowText.setColor(s.aimMode ? "#ffff44" : TEXT_COLOR.BOW);
    } else {
      this.bowText.setText("");
    }
  }

  private updateArmorText(armor: string | null): void {
    if (armor === "leather_armor") {
      this.armorText.setText("[ Armadura de couro  +1 DEF");
      this.armorText.setColor("#c8772a");
    } else if (armor === "chain_mail") {
      this.armorText.setText("[ Cota de malha  +2 DEF");
      this.armorText.setColor("#8888cc");
    } else {
      this.armorText.setText("");
    }
  }

  private updateBossBar(enemies: readonly Enemy[]): void {
    const boss = enemies.find(e => (e.kind === "lich" || e.kind === "dragon") && !e.isDead);
    if (boss) {
      const r = Math.max(0, boss.stats.hp) / boss.stats.maxHp;
      this.bossBar.width = BOSS_BAR_W * r;
      if (boss.kind === "lich") {
        const phase2 = boss.phase >= 2;
        this.bossBar.fillColor = phase2 ? 0xff44ff : 0x9c64f0;
        this.bossNameText.setText(phase2 ? "* LICH *" : "LICH");
        this.bossNameText.setColor(phase2 ? "#ff44ff" : "#9c64f0");
      } else {
        this.bossBar.fillColor = 0xe03c3c;
        this.bossNameText.setText("DRAGAO");
        this.bossNameText.setColor("#e03c3c");
      }
      this.bossHpText.setText(`${boss.stats.hp} / ${boss.stats.maxHp}`);
    }
    const visible = boss !== undefined;
    this.bossNameText.setVisible(visible);
    this.bossBarBg.setVisible(visible);
    this.bossBar.setVisible(visible);
    this.bossHpText.setVisible(visible);
  }

  private updateLog(log: MessageLog): void {
    const recent = log.recent(LOG_LINES);
    for (let i = 0; i < this.logTexts.length; i++) {
      const entry = recent[i];
      this.logTexts[i]!.setText(entry?.text ?? "");
      if (entry) this.logTexts[i]!.setColor(LOG_TONE[entry.tone] ?? "#cccccc");
    }
  }
}
