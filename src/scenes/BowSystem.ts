import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import {
  ARROW_FIRE_SPLASH, ARROW_POISON_DMG, ARROW_POISON_TURNS,
  BOW_RANGE, ENEMY_LABEL,
} from "../config/gameConstants";
import type { Actor } from "../entities/Actor";
import type { Enemy } from "../entities/Enemy";
import type { Player } from "../entities/Player";
import type { Floor } from "../world/Floor";
import { rangedAtkBonus, weaponAtkBonus } from "../entities/Item";
import type { PlayerProgress, WeaponMode } from "../entities/PlayerProgress";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { VisibilityMap } from "../world/Visibility";
import { VIS } from "../world/Visibility";
import { hasLineOfSight } from "../systems/AISystem";
import { manhattan } from "../utils/math";
import { bresenhamLine } from "../utils/grid";
import type { Rng } from "../utils/rng";

export interface BowSystemContext {
  player: Player;
  floor: Floor;
  visibility: VisibilityMap;
  log: MessageLog;
  sounds: SoundSystem;
  progress: PlayerProgress;
  lootRng: Rng;
  spawnProjectile: (fx: number, fy: number, tx: number, ty: number) => void;
  actorAt: (x: number, y: number) => Actor | null;
  performAttack: (attacker: Actor, defender: Actor, opts?: { isProjectile?: boolean }) => void;
  killEnemy: (e: Enemy) => void;
  finishPlayerTurn: (checkExit: boolean) => boolean;
  clearInput: () => void;
  keyEsc: Phaser.Input.Keyboard.Key;
  keyF: Phaser.Input.Keyboard.Key;
  keyEnter: Phaser.Input.Keyboard.Key;
}

export class BowSystem {
  private readonly scene: Phaser.Scene;
  private readonly ctx: BowSystemContext;
  private readonly aimOverlay: Phaser.GameObjects.Graphics;
  private readonly aimCursorKeys: Phaser.Types.Input.Keyboard.CursorKeys;

  private aimCursor = { x: 0, y: 0 };

  aimMode = false;
  selectedArrow: "normal" | "fire" | "poison" = "normal";
  weaponMode: WeaponMode = "auto";

  constructor(scene: Phaser.Scene, ctx: BowSystemContext) {
    this.scene = scene;
    this.ctx = ctx;
    this.aimOverlay = scene.add.graphics().setDepth(15);
    this.aimCursorKeys = scene.input.keyboard!.createCursorKeys();
  }

  reset(): void {
    this.aimMode = false;
    this.selectedArrow = "normal";
  }

  private get bowRange(): number {
    if (this.ctx.progress.equipped.ranged !== "bow") return 0;
    const classBonus = this.ctx.progress.classId === "arqueiro" ? 1 : 0;
    return BOW_RANGE + classBonus;
  }

  enterAimMode(): void {
    this.aimMode = true;
    this.aimCursor = { x: this.ctx.player.gridPos.x, y: this.ctx.player.gridPos.y };
    this.ctx.clearInput();
  }

  exitAimMode(): void {
    this.aimMode = false;
    this.aimOverlay.clear();
    this.ctx.clearInput();
  }

  handleAimInput(): void {
    if (Phaser.Input.Keyboard.JustDown(this.ctx.keyEsc) || Phaser.Input.Keyboard.JustDown(this.ctx.keyF)) {
      this.exitAimMode();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.aimCursorKeys.left!))  this.aimCursor.x--;
    if (Phaser.Input.Keyboard.JustDown(this.aimCursorKeys.right!)) this.aimCursor.x++;
    if (Phaser.Input.Keyboard.JustDown(this.aimCursorKeys.up!))    this.aimCursor.y--;
    if (Phaser.Input.Keyboard.JustDown(this.aimCursorKeys.down!))  this.aimCursor.y++;
    if (Phaser.Input.Keyboard.JustDown(this.ctx.keyEnter)) {
      this.fireBowAt(this.aimCursor.x, this.aimCursor.y, true);
    }
  }

  drawAimOverlay(): void {
    this.aimOverlay.clear();
    const px = this.ctx.player.gridPos.x;
    const py = this.ctx.player.gridPos.y;
    const cx = this.aimCursor.x;
    const cy = this.aimCursor.y;
    const dist = manhattan({ x: px, y: py }, { x: cx, y: cy });
    const inRange = dist > 0 && dist <= this.bowRange;
    const hasLos = inRange && hasLineOfSight(px, py, cx, cy, (x, y) => this.ctx.floor.isWalkable(x, y));

    if (inRange) {
      this.aimOverlay.fillStyle(COLOR.AIM_PATH, 0.25);
      const pts = bresenhamLine(px, py, cx, cy);
      for (const pt of pts) {
        if (pt.x === cx && pt.y === cy) continue;
        this.aimOverlay.fillRect(pt.x * TILE_SIZE, pt.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }

    const cursorColor = hasLos ? COLOR.AIM_VALID : COLOR.AIM_INVALID;
    this.aimOverlay.fillStyle(cursorColor, 0.45);
    this.aimOverlay.fillRect(cx * TILE_SIZE, cy * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    this.aimOverlay.lineStyle(2, cursorColor, 0.9);
    this.aimOverlay.strokeRect(cx * TILE_SIZE + 1, cy * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  }

  findRangedTargetInDirection(dx: number, dy: number): Enemy | null {
    if (this.ctx.progress.equipped.ranged !== "bow" || this.weaponMode === "melee") return null;
    if (dx === 0 && dy === 0) return null;
    const player = this.ctx.player;
    for (let step = 1; step <= this.bowRange; step++) {
      const x = player.gridPos.x + dx * step;
      const y = player.gridPos.y + dy * step;
      if (!this.ctx.floor.isWalkable(x, y)) break;
      const target = this.ctx.actorAt(x, y);
      if (target == null || target === player) continue;
      if (this.ctx.visibility.get(x, y) !== VIS.VISIBLE) return null;
      if (!hasLineOfSight(player.gridPos.x, player.gridPos.y, x, y, (lx, ly) => this.ctx.floor.isWalkable(lx, ly))) return null;
      return target as Enemy;
    }
    return null;
  }

  fireBowAt(cx: number, cy: number, completeTurn: boolean): boolean {
    const px = this.ctx.player.gridPos.x;
    const py = this.ctx.player.gridPos.y;
    const dist = manhattan({ x: px, y: py }, { x: cx, y: cy });

    if (dist === 0) return false;
    if (dist > this.bowRange) { this.ctx.log.push("Fora de alcance.", "bad"); return false; }
    if (!hasLineOfSight(px, py, cx, cy, (x, y) => this.ctx.floor.isWalkable(x, y))) {
      this.ctx.log.push("Sem linha de visão.", "bad");
      return false;
    }

    const arrow = this.consumeArrow();
    this.ctx.spawnProjectile(px, py, cx, cy);
    this.ctx.sounds.playBowShot();

    const target = this.ctx.actorAt(cx, cy);
    if (target && target !== this.ctx.player) {
      this.performPlayerRangedAttack(target);
      if (arrow === "poison" && !target.isDead) this.applyPoison(target as Enemy);
      if (arrow === "fire")                      this.fireArrowSplash(cx, cy);
    } else {
      this.ctx.log.push("A flecha passa no vazio.", "info");
      if (arrow === "fire") this.fireArrowSplash(cx, cy);
    }

    if (this.aimMode) this.exitAimMode();
    if (completeTurn) this.ctx.finishPlayerTurn(true);
    return true;
  }

  cycleArrow(): void {
    const TYPES: Array<"normal" | "fire" | "poison"> = ["normal", "fire", "poison"];
    const cur = TYPES.indexOf(this.selectedArrow);
    this.selectedArrow = TYPES[(cur + 1) % TYPES.length]!;
    const LABELS = { normal: "normal", fire: "fogo", poison: "veneno" };
    this.ctx.log.push(`Flecha: ${LABELS[this.selectedArrow]}.`, "info");
  }

  cycleWeaponMode(): void {
    const modes: WeaponMode[] = ["auto", "melee", "ranged"];
    const labels: Record<WeaponMode, string> = {
      auto: "auto",
      melee: "corpo a corpo",
      ranged: "ranged",
    };
    const cur = modes.indexOf(this.weaponMode);
    this.weaponMode = modes[(cur + 1) % modes.length]!;
    this.ctx.log.push(`Modo de arma: ${labels[this.weaponMode]}.`, "info");
  }

  tickArtifactQuiver(): void {
    if (!this.ctx.progress.artifacts.includes("artifact_hp")) return;
    this.ctx.progress.artifactArrowCharge += 1;
    if (this.ctx.progress.artifactArrowCharge < 5) return;
    this.ctx.progress.artifactArrowCharge = 0;
    if (this.ctx.lootRng.next() < 0.5) {
      this.ctx.progress.arrowsFire += 1;
      this.ctx.log.push("A aljava cria 1 flecha de fogo.", "good");
    } else {
      this.ctx.progress.arrowsPoison += 1;
      this.ctx.log.push("A aljava cria 1 flecha venenosa.", "good");
    }
  }

  private consumeArrow(): "normal" | "fire" | "poison" {
    if (this.selectedArrow === "fire" && this.ctx.progress.arrowsFire > 0) {
      this.ctx.progress.arrowsFire--;
      return "fire";
    }
    if (this.selectedArrow === "poison" && this.ctx.progress.arrowsPoison > 0) {
      this.ctx.progress.arrowsPoison--;
      return "poison";
    }
    if (this.selectedArrow !== "normal") {
      this.ctx.log.push(`Sem flechas de ${this.selectedArrow === "fire" ? "fogo" : "veneno"} — usando normal.`, "info");
      this.selectedArrow = "normal";
    }
    return "normal";
  }

  private performPlayerRangedAttack(target: Actor): void {
    const equipped = this.ctx.progress.equipped;
    const meleeBonus = weaponAtkBonus(equipped.melee, equipped.meleeTier);
    const bowBonus = rangedAtkBonus(equipped.ranged, equipped.rangedTier);
    const baseAttack = this.ctx.player.stats.attack;
    let rangedAttack = Math.max(1, baseAttack - meleeBonus + bowBonus);
    if (this.ctx.progress.classId === "mago") {
      rangedAttack = Math.ceil(rangedAttack * 1.5);
    }
    this.ctx.player.stats.attack = rangedAttack;
    this.ctx.performAttack(this.ctx.player, target, { isProjectile: true });
    const gainedDuringAttack = this.ctx.player.stats.attack - rangedAttack;
    this.ctx.player.stats.attack = Math.max(1, baseAttack + gainedDuringAttack);
    this.ctx.progress.attack = this.ctx.player.stats.attack;
  }

  private applyPoison(enemy: Enemy): void {
    enemy.poisonTurns = ARROW_POISON_TURNS;
    enemy.poisonDmg   = ARROW_POISON_DMG;
    this.ctx.log.push(`${ENEMY_LABEL[enemy.kind]} está envenenado!`, "combat");
  }

  private fireArrowSplash(cx: number, cy: number): void {
    const splash = [
      { x: cx - 1, y: cy }, { x: cx + 1, y: cy },
      { x: cx, y: cy - 1 }, { x: cx, y: cy + 1 },
    ];
    const g = this.scene.add.graphics().setDepth(20);
    g.fillStyle(COLOR.ARROW_FIRE_BORDER, 0.45);
    for (const t of splash) g.fillRect(t.x * TILE_SIZE, t.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 450, onComplete: () => g.destroy() });

    for (const t of splash) {
      const adj = this.ctx.actorAt(t.x, t.y);
      if (!adj || adj === this.ctx.player) continue;
      adj.stats.hp -= ARROW_FIRE_SPLASH;
      this.ctx.log.push(`Fogo causa ${ARROW_FIRE_SPLASH} dano a ${ENEMY_LABEL[(adj as Enemy).kind]}.`, "combat");
      if (adj.isDead) this.ctx.killEnemy(adj as Enemy);
    }
  }
}
