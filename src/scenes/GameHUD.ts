import * as Phaser from "phaser";
import { COLOR, TEXT_COLOR } from "../config/colors";
import { FONT_FAMILY } from "../config/ui";
import { GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import type { Player } from "../entities/Player";
import type { Enemy } from "../entities/Enemy";
import { BOSS_CYCLE_KINDS } from "../entities/spawnBoss";
import type { PlayerProgress, Equipped } from "../entities/PlayerProgress";
import { activeQuests } from "../systems/QuestSystem";
import { armorDefBonus, bootsRollReduction, helmetCritReduction, helmetDefBonus, rangedAtkBonus, TIER_NAMES, weaponAtkBonus } from "../entities/Item";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { StatusEffect } from "./BuffSystem";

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
  themeName: string;
  player: Player;
  progress: PlayerProgress;
  enemies: readonly Enemy[];
  sounds: SoundSystem;
  aimMode: boolean;
  playerBuffTurns: number;
  buffAtk: number;
  playerDefBuffTurns: number;
  buffDef: number;
  playerSlowTurns: number;
  playerAgilityTurns: number;
  playerHexTurns: number;
  playerTempHp: number;
  rollCooldownTurns: number;
  selectedArrow: "normal" | "fire" | "poison";
  weaponMode: "auto" | "melee" | "ranged";
  skill1Cd: number;
  skill2Cd: number;
  concentrationReady: boolean;
  backstabReady: boolean;
  log: MessageLog;
  floorBlessingLabel: string | null;
  floorCurseLabel: string | null;
  activeStatusEffects: StatusEffect[];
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
  private helmetText!: Phaser.GameObjects.Text;
  private bootsText!: Phaser.GameObjects.Text;
  private statusBadges: Phaser.GameObjects.Text[] = [];
  private bossBarBg!: Phaser.GameObjects.Rectangle;
  private bossBar!: Phaser.GameObjects.Rectangle;
  private bossNameText!: Phaser.GameObjects.Text;
  private bossHpText!: Phaser.GameObjects.Text;
  private invulBarBg!: Phaser.GameObjects.Rectangle;
  private invulBar!: Phaser.GameObjects.Rectangle;
  private invulText!: Phaser.GameObjects.Text;
  private bossInvulMax = 0;
  private skillText!: Phaser.GameObjects.Text;
  private fpsText!: Phaser.GameObjects.Text;
  private fpsFrame = 0;
  private questTexts: Phaser.GameObjects.Text[] = [];
  private floorEventText!: Phaser.GameObjects.Text;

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
    // status badges — row below HP bar
    this.statusBadges = [];
    for (let i = 0; i < 4; i++) {
      this.statusBadges.push(
        this.scene.add.text(PAD + i * 54, PAD + HP_BAR_H + 2, "", {
          fontSize: "11px", fontFamily: FONT_FAMILY, color: "#ffffff",
          backgroundColor: "#333333",
          padding: { x: 3, y: 2 },
        }).setOrigin(0, 0).setScrollFactor(0).setVisible(false),
      );
    }

    this.meleeText = this.scene.add.text(PAD, PAD + HP_BAR_H + 20, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.LIGHT_GRAY,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.bowText = this.scene.add.text(PAD, PAD + HP_BAR_H + 36, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.BOW,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.armorText = this.scene.add.text(PAD, PAD + HP_BAR_H + 52, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.ARMOR,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.helmetText = this.scene.add.text(PAD, PAD + HP_BAR_H + 68, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.EQUIP,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.bootsText = this.scene.add.text(PAD, PAD + HP_BAR_H + 84, "", {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.GREEN,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.potionText = this.scene.add.text(PAD, PAD + HP_BAR_H + 100, "", {
      fontSize: "12px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.POTION,
    }).setOrigin(0, 0).setScrollFactor(0);
    this.skillText = this.scene.add.text(PAD, PAD + HP_BAR_H + 116, "", {
      fontSize: "12px", fontFamily: FONT_FAMILY, color: "#88ddff",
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
    const invulBarY = bossBarY + BOSS_BAR_H + 4;
    this.invulBarBg = this.scene.add
      .rectangle(bossBarX, invulBarY, BOSS_BAR_W, 6, 0x223344)
      .setOrigin(0).setScrollFactor(0).setVisible(false);
    this.invulBar = this.scene.add
      .rectangle(bossBarX, invulBarY, BOSS_BAR_W, 6, 0x88ccff)
      .setOrigin(0).setScrollFactor(0).setVisible(false);
    this.invulText = this.scene.add.text(GAME_WIDTH / 2, invulBarY + 3, "INVULNERÁVEL", {
      fontSize: "9px", fontFamily: FONT_FAMILY, color: "#88ccff",
    }).setOrigin(0.5, 0.5).setScrollFactor(0).setVisible(false);
    this.fpsText = this.scene.add.text(GAME_WIDTH - PAD, GAME_HEIGHT - PAD, "FPS: --", {
      fontSize: "11px", fontFamily: FONT_FAMILY, color: TEXT_COLOR.DARK_GRAY,
    }).setOrigin(1, 1).setScrollFactor(0);

    this.questTexts = [];
    for (let i = 0; i < 3; i++) {
      this.questTexts.push(
        this.scene.add.text(GAME_WIDTH - PAD, PAD + 22 + i * 16, "", {
          fontSize: "11px", fontFamily: FONT_FAMILY, color: "#ffcc44",
        }).setOrigin(1, 0).setScrollFactor(0),
      );
    }

    this.floorEventText = this.scene.add.text(GAME_WIDTH / 2, PAD + 18, "", {
      fontSize: "11px", fontFamily: FONT_FAMILY, color: "#88ff88",
    }).setOrigin(0.5, 0).setScrollFactor(0);

    layer.add([
      this.hpBarBg, this.hpBar, this.hpText, this.levelText,
      this.meleeText, this.bowText, this.armorText, this.helmetText, this.bootsText, this.potionText, this.skillText,
      this.depthText, this.muteText, this.floorEventText,
      this.bossNameText, this.bossBarBg, this.bossBar, this.bossHpText,
      this.invulBarBg, this.invulBar, this.invulText,
      this.fpsText,
      ...this.logTexts,
      ...this.questTexts,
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
      `[1]HP:${s.progress.potions} [2]FUR:${s.progress.potionsFury} [3]TNK:${s.progress.potionsTank} [4]SHL:${s.progress.potionsShield}  AGI:${s.progress.potionsAgility}[G]  Roll[Z]${s.rollCooldownTurns > 0 ? `:${s.rollCooldownTurns}` : ""}`,
    );
    this.updateSkillText(s);
    this.depthText.setText(
      `${s.themeName} — Andar ${s.depth}  Ouro: ${s.progress.gold}` +
      (s.playerBuffTurns    > 0 ? `  ATK+${s.buffAtk}(${s.playerBuffTurns.toFixed(1)}s)` : "") +
      (s.playerDefBuffTurns > 0 ? `  DEF+${s.buffDef}(${s.playerDefBuffTurns.toFixed(1)}s)` : "") +
      (s.playerSlowTurns > 0 ? `  SLOW:${s.playerSlowTurns}` : "") +
      (s.playerAgilityTurns > 0 ? `  AGI:${s.playerAgilityTurns}` : "") +
      (s.playerHexTurns > 0 ? `  HEX:${s.playerHexTurns}` : "") +
      (s.playerTempHp > 0 ? `  SH:${s.playerTempHp}` : ""),
    );
    this.muteText.setText(s.sounds.muted ? "(N) MUDO" : "");

    if (s.floorBlessingLabel) {
      this.floorEventText.setText(`✦ ${s.floorBlessingLabel}`).setColor("#88ff88");
    } else if (s.floorCurseLabel) {
      this.floorEventText.setText(`☠ ${s.floorCurseLabel}`).setColor("#ff6644");
    } else {
      this.floorEventText.setText("");
    }

    this.updateWeaponText(s);
    this.updateArmorText(s.progress.equipped);
    this.updateExtraEquipText(s.progress.equipped);
    this.updateBossBar(s.enemies);
    this.updateLog(s.log);

    if (++this.fpsFrame % 20 === 0) {
      this.fpsText.setText(`FPS: ${Math.round(this.scene.game.loop.actualFps)}`);
    }

    this.updateQuestTracker(s.progress);
  }

  private updateQuestTracker(progress: PlayerProgress): void {
    const quests = activeQuests(progress.quests).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const q = quests[i];
      if (!q) { this.questTexts[i]!.setText(""); continue; }
      const done = q.completed ? " ✓" : ` ${q.current}/${q.target}`;
      this.questTexts[i]!.setText(`[M] ${q.description}${done}`);
      this.questTexts[i]!.setColor(q.completed ? "#44ff88" : "#ffcc44");
    }
  }

  private updateSkillText(s: HUDState): void {
    const cls = s.progress.classId;
    if (!cls) { this.skillText.setText(""); return; }
    const fmt = (cd: number, extra?: string): string => {
      const base = cd > 0 ? `${cd.toFixed(1)}s` : "PRONTO";
      return extra ? `${base}(${extra})` : base;
    };
    const s1 = fmt(s.skill1Cd);
    const s2 = fmt(s.skill2Cd, s.concentrationReady ? "CRIT!" : s.backstabReady ? "STAB!" : undefined);
    this.skillText.setText(`[Q]Skill1:${s1}  [F]Skill2:${s2}`);
  }

  private updateWeaponText(s: HUDState): void {
    const { melee, ranged, meleeTier, rangedTier } = s.progress.equipped;

    if (melee != null) {
      const bonus = weaponAtkBonus(melee, meleeTier);
      const tierStr = meleeTier > 0 ? ` [${TIER_NAMES[meleeTier] ?? ""}]` : "";
      const name = melee === "dagger" ? "Adaga" : "Espada";
      this.meleeText.setText(`- ${name}${tierStr}  +${bonus} ATK`);
      this.meleeText.setColor(melee === "dagger" ? "#a0a0e0" : "#e0e0e0");
    } else {
      this.meleeText.setText("");
    }

    if (ranged === "bow") {
      const bonus = rangedAtkBonus(ranged, rangedTier);
      const tierStr = rangedTier > 0 ? ` [${TIER_NAMES[rangedTier] ?? ""}]` : "";
      const modeLabel = s.weaponMode === "auto" ? "auto" : s.weaponMode === "melee" ? "melee" : "ranged";
      const arrowLabel =
        s.selectedArrow === "fire"
          ? `fogo(${s.progress.arrowsFire})`
          : s.selectedArrow === "poison"
          ? `veneno(${s.progress.arrowsPoison})`
          : "normal";
      this.bowText.setText(
        s.aimMode
          ? ") MIRANDO... [Enter] disparar  [F/Esc] cancelar"
          : `) Arco${tierStr} +${bonus} [F]  >${arrowLabel} [X]  ${modeLabel}[V]`,
      );
      this.bowText.setColor(s.aimMode ? "#ffff44" : TEXT_COLOR.BOW);
    } else {
      this.bowText.setText("");
    }
  }

  private updateArmorText(equipped: Equipped): void {
    const { armor, armorTier } = equipped;
    if (armor != null) {
      const bonus = armorDefBonus(armor, armorTier);
      const tierStr = armorTier > 0 ? ` [${TIER_NAMES[armorTier] ?? ""}]` : "";
      const name = armor === "leather_armor" ? "Armadura de couro" : "Cota de malha";
      this.armorText.setText(`[ ${name}${tierStr}  +${bonus} DEF`);
      this.armorText.setColor(armor === "leather_armor" ? "#c8772a" : "#8888cc");
    } else {
      this.armorText.setText("");
    }
  }

  private updateExtraEquipText(equipped: Equipped): void {
    const { helmet, helmetTier, boots, bootsTier } = equipped;
    if (helmet != null) {
      const tierStr = helmetTier > 0 ? ` [${TIER_NAMES[helmetTier] ?? ""}]` : "";
      const def = helmetDefBonus(helmet, helmetTier);
      const crit = Math.round(helmetCritReduction(helmet, helmetTier) * 100);
      this.helmetText.setText(`^ Capacete${tierStr}  +${def} DEF  crit-${crit}%`);
    } else {
      this.helmetText.setText("");
    }

    if (boots != null) {
      const tierStr = bootsTier > 0 ? ` [${TIER_NAMES[bootsTier] ?? ""}]` : "";
      const reduction = bootsRollReduction(boots, bootsTier);
      this.bootsText.setText(`b Botas${tierStr}  roll-${reduction}`);
    } else {
      this.bootsText.setText("");
    }
  }

  private updateBossBar(enemies: readonly Enemy[]): void {
    const boss = enemies.find(e => (BOSS_CYCLE_KINDS.has(e.kind) || e.isShadow) && !e.isDead);
    if (boss) {
      const r = Math.max(0, boss.stats.hp) / boss.stats.maxHp;
      this.bossBar.width = BOSS_BAR_W * r;
      const [color, hex, label] = this.bossStyle(boss);
      this.bossBar.fillColor = color;
      this.bossNameText.setText(boss.isShadow ? `SOMBRA — ${label}` : label);
      this.bossNameText.setColor(boss.isShadow ? "#aa55ff" : hex);
      this.bossHpText.setText(`${boss.stats.hp} / ${boss.stats.maxHp}`);

      const invuln = boss.invulnerableFor > 0;
      if (invuln) {
        if (boss.invulnerableFor > this.bossInvulMax) this.bossInvulMax = boss.invulnerableFor;
        const ratio = this.bossInvulMax > 0 ? boss.invulnerableFor / this.bossInvulMax : 1;
        this.invulBar.width = Math.max(1, BOSS_BAR_W * ratio);
      } else {
        this.bossInvulMax = 0;
      }
      this.invulBarBg.setVisible(invuln);
      this.invulBar.setVisible(invuln);
      this.invulText.setVisible(invuln);
    } else {
      this.bossInvulMax = 0;
      this.invulBarBg.setVisible(false);
      this.invulBar.setVisible(false);
      this.invulText.setVisible(false);
    }
    const visible = boss !== undefined;
    this.bossNameText.setVisible(visible);
    this.bossBarBg.setVisible(visible);
    this.bossBar.setVisible(visible);
    this.bossHpText.setVisible(visible);
  }

  private bossStyle(boss: Enemy): [number, string, string] {
    switch (boss.kind) {
      case "goblin_king":  return [0x44cc44, "#44cc44", "REI GOBLIN"];
      case "orc_king":     return [0xcc6622, "#cc6622", "REI ORC"];
      case "troll_king":   return [0x44aa44, "#44aa44", "REI TROLL"];
      case "ghost_king": {
        const phase2 = boss.phase >= 2;
        return phase2 ? [0xccccff, "#ccccff", "* REI FANTASMA *"] : [0x8888ff, "#8888ff", "REI FANTASMA (ETEREO)"];
      }
      case "lich": {
        const phase2 = boss.phase >= 2;
        return phase2 ? [0xff44ff, "#ff44ff", "* LICH *"] : [0x9c64f0, "#9c64f0", "LICH"];
      }
      case "dragon":       return [0xe03c3c, "#e03c3c", "DRAGAO"];
      case "sun_wukong": {
        const p = boss.phase;
        const label = p >= 3 ? "* SUN WUKONG * (TRANSFORMADO)" : p >= 2 ? "SUN WUKONG (NUVEM)" : "SUN WUKONG";
        return [0xffcc00, "#ffcc00", label];
      }
      case "jiangshi": {
        const phase2 = boss.phase >= 2;
        return phase2 ? [0xcc44ff, "#cc44ff", "* JIANGSHI *"] : [0x8866bb, "#8866bb", "JIANGSHI"];
      }
      case "kun":          return [0x2277bb, "#2277bb", "KUN"];
      default:             return [0xffffff, "#ffffff", boss.kind.toUpperCase()];
    }
  }

  private updateLog(log: MessageLog): void {
    const recent = log.recent(LOG_LINES);
    for (let i = 0; i < this.logTexts.length; i++) {
      const entry = recent[i];
      this.logTexts[i]!.setText(entry?.text ?? "");
      if (entry) this.logTexts[i]!.setColor(LOG_TONE[entry.tone] ?? "#cccccc");
    }
  }

  showAchievement(label: string): void {
    const toast = this.scene.add.text(GAME_WIDTH / 2, 80, `★  ${label}  ★`, {
      fontSize: "16px", fontFamily: FONT_FAMILY, color: "#ffd700",
      backgroundColor: "#111111",
      padding: { x: 12, y: 5 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(200).setAlpha(0);

    this.scene.tweens.add({
      targets: toast,
      alpha: 1,
      duration: 300,
      onComplete: () => {
        this.scene.time.delayedCall(2200, () => {
          this.scene.tweens.add({
            targets: toast, alpha: 0, duration: 600,
            onComplete: () => toast.destroy(),
          });
        });
      },
    });
  }
}
