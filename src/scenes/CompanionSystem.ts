import * as Phaser from "phaser";
import { TILE_SIZE } from "../config/phaserConfig";
import { TEX } from "../config/texKeys";
import {
  createCompanion, decideSquire, decideHealer, decideArcher, onCompanionKill,
  COMPANION_BASE, COMPANION_DISPLAY_NAME,
  type CompanionAction, type CompanionKind, type CompanionState,
} from "../entities/Companion";
import type { Enemy } from "../entities/Enemy";
import type { Player } from "../entities/Player";
import type { Prop } from "../entities/Prop";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { Floor } from "../world/Floor";
import { VIS, type VisibilityMap } from "../world/Visibility";
import type { SoundSystem } from "../audio/SoundSystem";
import type { MessageLog } from "../ui/MessageLog";
import type { CombatManager } from "./CombatManager";
import type { EffectsSystem } from "./EffectsSystem";
import type { Rng } from "../utils/rng";
import { lerp } from "../utils/math";

export interface CompanionSystemContext {
  floor: Floor;
  entityLayer: Phaser.GameObjects.Layer;
  effects: EffectsSystem;
  visibility: VisibilityMap;
  props: Prop[];
  propGOs: Map<Prop, Phaser.GameObjects.Image>;
  sounds: SoundSystem;
  log: MessageLog;
  progress: PlayerProgress;
  combat: CombatManager;
  eventRng: Rng;
  actorAt: (x: number, y: number) => boolean;
  anyOverlayOpen: () => boolean;
  gameOverScheduled: () => boolean;
  descending: () => boolean;
  onRescued: () => void;
}

export class CompanionSystem {
  private _state: CompanionState | null = null;
  private go: Phaser.GameObjects.Image | null = null;
  private renderX = 0;
  private renderY = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly ctx: CompanionSystemContext,
  ) {}

  get state(): CompanionState | null { return this._state; }

  buildFloor(savedState: CompanionState | null, entrance: { x: number; y: number }): void {
    this._state = savedState ? { ...savedState } : null;
    if (!this._state) return;
    const { x: ex, y: ey } = entrance;
    const cx = this.ctx.floor.isWalkable(ex + 1, ey) ? ex + 1 : ex;
    this._state.x = cx;
    this._state.y = ey;
    this.renderX = cx * TILE_SIZE + TILE_SIZE / 2;
    this.renderY = ey * TILE_SIZE + TILE_SIZE / 2;
    this.spawnGO();
  }

  updateRender(dt: number): void {
    if (!this._state || !this.go) return;
    const t = 1 - Math.exp(-8 * dt);
    this.renderX = lerp(this.renderX, this._state.x * TILE_SIZE + TILE_SIZE / 2, t);
    this.renderY = lerp(this.renderY, this._state.y * TILE_SIZE + TILE_SIZE / 2, t);
    this.go.x = this.renderX;
    this.go.y = this.renderY;
    const cv = this.ctx.visibility.get(this._state.x, this._state.y) !== VIS.HIDDEN;
    if (this.go.visible !== cv) this.go.setVisible(cv);
  }

  checkRescue(playerPos: { x: number; y: number }): boolean {
    if (this._state) return false;
    const prop = this.ctx.props.find(p =>
      p.kind === "captive_ally" && p.alive &&
      Math.abs(p.pos.x - playerPos.x) <= 1 && Math.abs(p.pos.y - playerPos.y) <= 1,
    );
    if (!prop) return false;
    prop.alive = false;
    const propGO = this.ctx.propGOs.get(prop);
    if (propGO) { propGO.destroy(); this.ctx.propGOs.delete(prop); }
    const kinds = ["squire", "healer", "allied_archer"] as const;
    const kind = this.ctx.eventRng.pick(kinds);
    this._state = createCompanion(kind, prop.pos.x, prop.pos.y);
    this.renderX = prop.pos.x * TILE_SIZE + TILE_SIZE / 2;
    this.renderY = prop.pos.y * TILE_SIZE + TILE_SIZE / 2;
    this.spawnGO();
    this.ctx.progress.companion = { ...this._state };
    this.ctx.log.push(`${COMPANION_DISPLAY_NAME[kind]} libertado! Ele vai te ajudar.`, "good");
    this.ctx.onRescued();
    return true;
  }

  tick(dt: number, player: Player, enemies: Enemy[]): void {
    if (!this._state || this.ctx.anyOverlayOpen() || this.ctx.gameOverScheduled() || this.ctx.descending()) return;
    const c = this._state;
    c.cooldown -= dt;
    if (c.cooldown > 0) return;

    const base = COMPANION_BASE[c.kind];
    let action: CompanionAction;

    if (c.kind === "squire") {
      const refs = enemies.filter(e => !e.isDead).map(e => ({
        x: e.gridPos.x, y: e.gridPos.y, hp: e.stats.hp, dead: false,
      }));
      action = decideSquire(c, refs,
        (x, y) => this.ctx.floor.isWalkable(x, y),
        (x, y) => this.ctx.actorAt(x, y),
      );
    } else if (c.kind === "healer") {
      action = decideHealer(c, player.stats.hp, player.stats.maxHp, player.gridPos.x, player.gridPos.y);
    } else {
      const refs = enemies.filter(e => !e.isDead).map(e => ({
        x: e.gridPos.x, y: e.gridPos.y, hp: e.stats.hp, dead: false,
      }));
      action = decideArcher(c, refs, (x, y) => this.ctx.floor.isWalkable(x, y));
    }

    switch (action.kind) {
      case "move":
        c.x += action.dx;
        c.y += action.dy;
        break;
      case "attack":
        this.doAttack(action.tx, action.ty, enemies);
        break;
      case "heal":
        player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + 1);
        this.ctx.progress.hp = player.stats.hp;
        this.ctx.log.push("Curandeiro restaura 1 HP.", "good");
        break;
      case "wait":
        break;
    }

    c.cooldown = base.cooldown;

    const onFire = this.ctx.effects.burningTiles.some(bt => bt.x === c.x && bt.y === c.y);
    if (onFire) {
      c.hp -= 2;
      this.ctx.log.push(`${COMPANION_DISPLAY_NAME[c.kind]} queima! HP ${c.hp}/${c.maxHp}`, "bad");
      if (c.hp <= 0) this.kill();
    }
  }

  destroy(): void {
    this.go?.destroy();
    this.go = null;
  }

  private spawnGO(): void {
    if (!this._state) return;
    const texMap: Record<CompanionKind, string> = {
      squire:        TEX.COMPANION_SQUIRE,
      healer:        TEX.COMPANION_HEALER,
      allied_archer: TEX.COMPANION_ARCHER,
    };
    this.go = this.scene.add.image(this.renderX, this.renderY, texMap[this._state.kind])
      .setOrigin(0.5)
      .setDisplaySize(TILE_SIZE * 2, TILE_SIZE * 2);
    this.ctx.entityLayer.add(this.go);
  }

  private doAttack(tx: number, ty: number, enemies: Enemy[]): void {
    if (!this._state) return;
    const c = this._state;
    const target = enemies.find(e => !e.isDead && e.gridPos.x === tx && e.gridPos.y === ty);
    if (!target) return;
    const dmg = Math.max(1, c.attack - target.stats.defense);
    target.stats.hp -= dmg;
    this.ctx.sounds.playHit();
    this.ctx.log.push(`${COMPANION_DISPLAY_NAME[c.kind]} acerta ${target.label} por ${dmg}.`, "good");
    if (target.stats.hp <= 0) {
      const prevAtk = c.attack;
      onCompanionKill(c);
      if (c.attack > prevAtk) {
        this.ctx.log.push(`${COMPANION_DISPLAY_NAME[c.kind]} ficou mais forte! ATK ${c.attack}`, "good");
      }
      this.ctx.combat.killEnemy(target);
    }
  }

  private kill(): void {
    if (!this._state) return;
    this.ctx.log.push(`${COMPANION_DISPLAY_NAME[this._state.kind]} morreu!`, "death");
    this.go?.destroy();
    this.go = null;
    this._state = null;
    this.ctx.progress.companion = null;
  }
}
