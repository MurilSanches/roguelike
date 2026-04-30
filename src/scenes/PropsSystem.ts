import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import {
  ARROW_PICKUP_COUNT,
  BUFF_ATK,
  BUFF_SECONDS,
} from "../config/gameConstants";
import { makeProp, TRAP_DAMAGE, type Prop, type PropKind } from "../entities/Prop";
import { itemDisplayName, type ItemKind } from "../entities/Item";
import type { Player } from "../entities/Player";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { ShopItem } from "../entities/Shop";
import { buildShopLines } from "../ui/InventoryLines";
import type { OverlayManager } from "./OverlayManager";
import { PROP_TEX_MAP } from "./texMaps";
import type { BuffSystem } from "./BuffSystem";
import type { Rng } from "../utils/rng";

export interface PropsSystemContext {
  player:           Player;
  progress:         PlayerProgress;
  log:              MessageLog;
  sounds:           SoundSystem;
  props:            Prop[];
  propGOs:          Map<Prop, Phaser.GameObjects.Image>;
  shopItems:        ShopItem[];
  lootRng:          Rng;
  overlay:          OverlayManager;
  buff:             BuffSystem;
  spawnParticles:   (wx: number, wy: number, color: number, count: number, life: number) => void;
  shakeCamera:      (ms: number, intensity: number) => void;
  scheduleGameOver: () => void;
  spawnLootDrop:    (x: number, y: number, kind: ItemKind, tier?: number) => void;
  keyH:             Phaser.Input.Keyboard.Key;
  keyB:             Phaser.Input.Keyboard.Key;
  keyEsc:           Phaser.Input.Keyboard.Key;
  key1:             Phaser.Input.Keyboard.Key;
  key2:             Phaser.Input.Keyboard.Key;
  key3:             Phaser.Input.Keyboard.Key;
}

export class PropsSystem {
  fountainMode = false;
  shopMode     = false;
  private pendingFountain: Prop | null = null;

  constructor(
    private scene: Phaser.Scene,
    private ctx: PropsSystemContext,
  ) {}

  propAt(x: number, y: number, kind?: PropKind): Prop | null {
    for (const prop of this.ctx.props) {
      if (!prop.alive || prop.pos.x !== x || prop.pos.y !== y) continue;
      if (kind !== undefined && prop.kind !== kind) continue;
      return prop;
    }
    return null;
  }

  propBlocksAt(x: number, y: number): boolean {
    return this.ctx.props.some(
      p => p.alive && (p.kind === "box" || p.kind === "bone_wall") && p.pos.x === x && p.pos.y === y,
    );
  }

  spawnBoneWall(x: number, y: number, ttl: number): void {
    const { props, propGOs } = this.ctx;
    const prop = makeProp(x, y, "bone_wall", ttl);
    props.push(prop);
    const go = this.scene.add.image(x * TILE_SIZE, y * TILE_SIZE, PROP_TEX_MAP.bone_wall).setOrigin(0).setAlpha(0);
    propGOs.set(prop, go);
    this.scene.tweens.add({ targets: go, alpha: 1, duration: 250 });
  }

  tickBoneWalls(dt: number): void {
    const { props, propGOs } = this.ctx;
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i]!;
      if (!p.alive || p.kind !== "bone_wall" || p.ttl === undefined) continue;
      p.ttl -= dt;
      if (p.ttl <= 0) {
        p.alive = false;
        const go = propGOs.get(p);
        if (go) {
          this.scene.tweens.add({ targets: go, alpha: 0, duration: 200, onComplete: () => go.destroy() });
          propGOs.delete(p);
        }
        props.splice(i, 1);
      }
    }
  }

  destroyBox(box: Prop): void {
    const { log, sounds, propGOs, lootRng, spawnLootDrop } = this.ctx;
    box.alive = false;
    log.push("Você destrói uma caixa.", "info");
    sounds.playHit();
    const go = propGOs.get(box);
    if (go) {
      this.scene.tweens.add({ targets: go, alpha: 0, scaleX: 1.4, scaleY: 1.4, duration: 180, onComplete: () => go.destroy() });
      propGOs.delete(box);
    }
    if (lootRng.next() < 0.4) {
      const kinds: ReadonlyArray<ItemKind> = [
        "potion_hp", "potion_hp", "potion_hp",
        "potion_fury", "potion_tank", "potion_shield", "potion_agility",
      ];
      spawnLootDrop(box.pos.x, box.pos.y, lootRng.pick(kinds));
    }
  }

  checkTrapTrigger(): void {
    const { player, buff, log, sounds, spawnParticles, shakeCamera, scheduleGameOver, propGOs } = this.ctx;
    const { x, y } = player.gridPos;
    const trap = this.propAt(x, y, "trap");
    if (!trap) return;
    trap.alive = false;
    const dealt = buff.absorbTempHp(TRAP_DAMAGE);
    player.stats.hp -= dealt;
    log.push(`Armadilha! ${dealt} de dano.`, "death");
    sounds.playHit();
    shakeCamera(140, 0.004);
    spawnParticles(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, COLOR.TRAP_BORDER, 8, 300);
    const go = propGOs.get(trap);
    if (go) {
      this.scene.tweens.add({ targets: go, alpha: 0, duration: 250, onComplete: () => go.destroy() });
      propGOs.delete(trap);
    }
    if (player.isDead) scheduleGameOver();
  }

  checkSpecialProps(): void {
    const { player, overlay, shopItems, progress } = this.ctx;
    const { x, y } = player.gridPos;
    const prop = this.propAt(x, y);
    if (!prop || !prop.alive) return;
    if (prop.kind === "fountain") {
      this.fountainMode = true;
      this.pendingFountain = prop;
      overlay.showLines([
        { text: "** FONTE MAGICA **",                                       dy: -52, color: "#44aaff" },
        { text: "[H] Curar HP total",                                       dy: -18, color: "#88ffcc" },
        { text: `[B] Buff ATK +${BUFF_ATK} (${BUFF_SECONDS}s)`,           dy:  16, color: "#88ffcc" },
        { text: "[Esc] Fechar",                                             dy:  52, color: "#555555" },
      ]);
    } else if (prop.kind === "merchant" && shopItems.length > 0) {
      this.shopMode = true;
      overlay.showLines(buildShopLines(progress.gold, shopItems));
    }
  }

  handleFountain(): void {
    if (Phaser.Input.Keyboard.JustDown(this.ctx.keyH)) {
      this.useFountainHeal();
    } else if (Phaser.Input.Keyboard.JustDown(this.ctx.keyB)) {
      this.useFountainBuff();
    } else if (Phaser.Input.Keyboard.JustDown(this.ctx.keyEsc)) {
      this.fountainMode = false;
      this.pendingFountain = null;
      this.ctx.overlay.close();
    }
  }

  handleShop(): void {
    const buy = (idx: number): void => {
      const item = this.ctx.shopItems[idx];
      if (!item) return;
      if (this.ctx.progress.gold < item.price) {
        this.ctx.log.push(`Sem ouro suficiente! (precisa ${item.price})`, "bad");
        this.ctx.overlay.clearLines();
        this.ctx.overlay.showLines(buildShopLines(this.ctx.progress.gold, this.ctx.shopItems));
        return;
      }
      this.ctx.progress.gold -= item.price;
      this.ctx.shopItems.splice(idx, 1);
      this.grantShopPurchase(item);
      this.ctx.log.push(`Comprou ${itemDisplayName(item.kind, item.tier)} por ${item.price} ouro.`, "good");
      if (this.ctx.shopItems.length === 0) {
        this.shopMode = false;
        this.ctx.overlay.close();
      } else {
        this.ctx.overlay.clearLines();
        this.ctx.overlay.showLines(buildShopLines(this.ctx.progress.gold, this.ctx.shopItems));
      }
    };
    if (Phaser.Input.Keyboard.JustDown(this.ctx.key1)) buy(0);
    if (Phaser.Input.Keyboard.JustDown(this.ctx.key2)) buy(1);
    if (Phaser.Input.Keyboard.JustDown(this.ctx.key3)) buy(2);
    if (Phaser.Input.Keyboard.JustDown(this.ctx.keyEsc)) {
      this.shopMode = false;
      this.ctx.overlay.close();
    }
  }

  private useFountainHeal(): void {
    const { player, log, sounds } = this.ctx;
    const healed = player.stats.maxHp - player.stats.hp;
    player.stats.hp = player.stats.maxHp;
    log.push(`Fonte restaura todo o HP! +${healed} HP.`, "good");
    sounds.playPickup();
    this.closeFountain();
  }

  private useFountainBuff(): void {
    const { buff, log, sounds } = this.ctx;
    buff.applyAtkBuff(BUFF_SECONDS);
    log.push(`Fonte concede +${BUFF_ATK} ATK por ${BUFF_SECONDS}s!`, "good");
    sounds.playPickup();
    this.closeFountain();
  }

  private closeFountain(): void {
    const { props, propGOs, overlay } = this.ctx;
    if (this.pendingFountain) {
      for (const prop of props) {
        if (prop.kind !== "fountain" || !prop.alive) continue;
        prop.alive = false;
        const go = propGOs.get(prop);
        if (go) this.scene.tweens.add({ targets: go, alpha: 0.3, duration: 400 });
      }
    }
    this.fountainMode = false;
    this.pendingFountain = null;
    overlay.close();
  }

  private grantShopPurchase(item: ShopItem): void {
    const { progress, player, spawnLootDrop } = this.ctx;
    if (item.kind === "potion_hp")      { progress.potions         += item.quantity; return; }
    if (item.kind === "potion_fury")    { progress.potionsFury     += item.quantity; return; }
    if (item.kind === "potion_tank")    { progress.potionsTank     += item.quantity; return; }
    if (item.kind === "potion_shield")  { progress.potionsShield   += item.quantity; return; }
    if (item.kind === "potion_agility") { progress.potionsAgility  += item.quantity; return; }
    if (item.kind === "arrow_fire")     { progress.arrowsFire      += ARROW_PICKUP_COUNT * item.quantity; return; }
    if (item.kind === "arrow_poison")   { progress.arrowsPoison    += ARROW_PICKUP_COUNT * item.quantity; return; }
    const { x, y } = player.gridPos;
    spawnLootDrop(x, y, item.kind, item.tier);
  }
}
