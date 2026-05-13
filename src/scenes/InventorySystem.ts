import * as Phaser from "phaser";
import { TILE_SIZE, GAME_HEIGHT, GAME_WIDTH } from "../config/phaserConfig";
import { ARROW_PICKUP_COUNT, MAX_POTIONS } from "../config/gameConstants";
import { FONT_FAMILY } from "../config/ui";
import type { Player } from "../entities/Player";
import type { PlayerProgress } from "../entities/PlayerProgress";
import {
  ARTIFACT_KINDS, BOOTS_KINDS, HELMET_KINDS, isEquipmentKind, isRelicKind, itemDisplayName,
  type ArtifactKind, type ArmorKind, type BootsKind, type HelmetKind,
  type Item, type MeleeKind, type RangedKind, type RelicKind,
} from "../entities/Item";
import {
  equipMelee, equipRanged, tryEquipMelee, tryEquipRanged,
  tryEquipArmor, tryEquipHelmet, tryEquipBoots,
  type EquipContext,
} from "../systems/EquipSystem";
import { currentEquipmentScore, equipmentScore } from "../systems/EquipmentRating";
import { buildCompareLines, buildInventoryLines } from "../ui/InventoryLines";
import { ITEM_TEX_MAP } from "./texMaps";
import {
  buildMeleeTooltip, buildRangedTooltip, buildArmorTooltip,
  buildHelmetTooltip, buildBootsTooltip,
} from "../ui/InventoryTooltip";
import { INVENTORY_W } from "./OverlayManager";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { OverlayManager } from "./OverlayManager";
import type { PhaserInputAdapter } from "../input/PhaserInputAdapter";
import type { BuffSystem } from "./BuffSystem";
import type { BowSystem } from "./BowSystem";

export interface InventoryContext {
  scene: Phaser.Scene;
  player: Player;
  progress: PlayerProgress;
  log: MessageLog;
  sounds: SoundSystem;
  items: Item[];
  itemGOs: Map<Item, Phaser.GameObjects.Image>;
  overlay: OverlayManager;
  inputAdapter: PhaserInputAdapter;
  buff: BuffSystem;
  bow: BowSystem;
  spawnParticles: (wx: number, wy: number, color: number, count: number, lifespan: number) => void;
  keyI: Phaser.Input.Keyboard.Key;
  keyEsc: Phaser.Input.Keyboard.Key;
  keyEnter: Phaser.Input.Keyboard.Key;
  getCompanion?: () => import("../entities/Companion").CompanionState | null;
}

const HOVER_DELAY = 1.0;

// dy offsets from GAME_HEIGHT/2, matching InventoryLines slot positions
const SLOT_DYS = [-72, -44, -16, 86, 102] as const;

export class InventorySystem {
  private inventoryMode = false;
  private compareMode = false;
  private pendingEquipItem: Item | null = null;
  private hoverSlot: number | null = null;
  private hoverAccum = 0;
  private tooltipVisible = false;

  constructor(private ctx: InventoryContext) {}

  get isOpen(): boolean {
    return this.inventoryMode || this.compareMode;
  }

  private get equipCtx(): EquipContext {
    return { equipped: this.ctx.progress.equipped, stats: this.ctx.player.stats, log: this.ctx.log };
  }

  updateTooltip(dt: number, pointer: Phaser.Input.Pointer): void {
    if (!this.inventoryMode) return;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const inBox = pointer.x >= cx - INVENTORY_W / 2 && pointer.x <= cx + INVENTORY_W / 2;
    let hit: number | null = null;
    if (inBox) {
      for (let i = 0; i < SLOT_DYS.length; i++) {
        if (Math.abs(pointer.y - (cy + SLOT_DYS[i]!)) <= 10) { hit = i; break; }
      }
    }
    if (hit !== this.hoverSlot) {
      this.hoverSlot = hit;
      this.hoverAccum = 0;
      if (this.tooltipVisible) {
        this.ctx.overlay.hideTooltip();
        this.tooltipVisible = false;
      }
    }
    if (hit !== null && !this.tooltipVisible) {
      this.hoverAccum += dt;
      if (this.hoverAccum >= HOVER_DELAY) {
        const eq = this.ctx.progress.equipped;
        const builders = [buildMeleeTooltip, buildRangedTooltip, buildArmorTooltip, buildHelmetTooltip, buildBootsTooltip];
        const lines = builders[hit]!(eq);
        if (lines) {
          this.ctx.overlay.showTooltip(cy + SLOT_DYS[hit]!, lines);
          this.tooltipVisible = true;
        }
      }
    }
  }

  handleInput(): void {
    const ctx = this.ctx;
    ctx.overlay.drawInventory();
    if (this.inventoryMode) {
      if (Phaser.Input.Keyboard.JustDown(ctx.keyEsc) || Phaser.Input.Keyboard.JustDown(ctx.keyI)) {
        this.inventoryMode = false;
        this.hoverSlot = null;
        this.hoverAccum = 0;
        this.tooltipVisible = false;
        ctx.overlay.close();
      }
    } else if (this.compareMode) {
      if (Phaser.Input.Keyboard.JustDown(ctx.keyEnter)) {
        this.confirmEquipmentSwap();
      } else if (Phaser.Input.Keyboard.JustDown(ctx.keyEsc)) {
        this.cancelEquipmentSwap();
      }
    }
  }

  tryOpen(): boolean {
    const ctx = this.ctx;
    if (Phaser.Input.Keyboard.JustDown(ctx.keyI)) {
      this.inventoryMode = true;
      ctx.overlay.showLines(buildInventoryLines(ctx.progress, ctx.buff.rollCooldownBase, ctx.bow.weaponMode, ctx.getCompanion?.()));
      ctx.overlay.drawInventory();
      return true;
    }
    return false;
  }

  checkItemPickup(): void {
    const ctx = this.ctx;
    const { x, y } = ctx.player.gridPos;
    const snapshot = [...ctx.items];
    for (const item of snapshot) {
      if (item.collected) continue;
      if (item.pos.x !== x || item.pos.y !== y) continue;
      if (this.shouldPromptEquipmentSwap(item)) {
        this.openEquipmentCompare(item);
        return;
      }
      this.collectItem(item);
    }
    for (let i = ctx.items.length - 1; i >= 0; i--) {
      if (ctx.items[i]!.collected) ctx.items.splice(i, 1);
    }
  }

  private showPickupSplash(item: Item): void {
    const ctx = this.ctx;
    const name = itemDisplayName(item.kind, item.tier, item.quantity);
    const texKey = ITEM_TEX_MAP[item.kind];
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT - 80;

    const bg = ctx.scene.add.rectangle(cx, cy, 160, 52, 0x000000, 0.72)
      .setScrollFactor(0).setDepth(180).setAlpha(0);
    const icon = ctx.scene.add.image(cx - 52, cy, texKey)
      .setOrigin(0.5).setScrollFactor(0).setDepth(181)
      .setDisplaySize(32, 32).setAlpha(0);
    const label = ctx.scene.add.text(cx + 4, cy, name, {
      fontSize: "13px", fontFamily: FONT_FAMILY, color: "#ffffff",
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(181).setAlpha(0);

    const targets = [bg, icon, label];
    ctx.scene.tweens.add({
      targets, alpha: 1, duration: 150,
      onComplete: () => {
        ctx.scene.time.delayedCall(600, () => {
          ctx.scene.tweens.add({
            targets, alpha: 0, duration: 300,
            onComplete: () => { bg.destroy(); icon.destroy(); label.destroy(); },
          });
        });
      },
    });
  }

  private collectItem(item: Item): void {
    const ctx = this.ctx;
    const { x, y } = item.pos;
    item.collected = true;
    ctx.sounds.playPickup();
    ctx.spawnParticles(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 0xe06cf0, 10, 350);
    this.showPickupSplash(item);
    if (item.kind === "potion_hp") {
      if (ctx.progress.potions >= MAX_POTIONS) {
        ctx.log.push("Você já carrega o máximo de poções.", "info");
        item.collected = false;
        return;
      }
      ctx.progress.potions = Math.min(MAX_POTIONS, ctx.progress.potions + item.quantity);
      ctx.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
    } else if (item.kind === "potion_fury") {
      ctx.progress.potionsFury += item.quantity;
      ctx.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
    } else if (item.kind === "potion_tank") {
      ctx.progress.potionsTank += item.quantity;
      ctx.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
    } else if (item.kind === "potion_shield") {
      ctx.progress.potionsShield += item.quantity;
      ctx.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
    } else if (item.kind === "potion_agility") {
      ctx.progress.potionsAgility += item.quantity;
      ctx.log.push(`Voce pega ${itemDisplayName(item.kind, item.tier, item.quantity)}.`, "good");
    } else if (item.kind === "arrow_fire") {
      ctx.progress.arrowsFire += ARROW_PICKUP_COUNT * item.quantity;
      ctx.log.push(`+${ARROW_PICKUP_COUNT * item.quantity} flechas de fogo.`, "good");
    } else if (item.kind === "arrow_poison") {
      ctx.progress.arrowsPoison += ARROW_PICKUP_COUNT * item.quantity;
      ctx.log.push(`+${ARROW_PICKUP_COUNT * item.quantity} flechas venenosas.`, "good");
    } else if (isRelicKind(item.kind)) {
      this.collectRelic(item.kind);
    } else if ((ARTIFACT_KINDS as readonly string[]).includes(item.kind)) {
      this.collectArtifact(item.kind as ArtifactKind);
    } else if ((HELMET_KINDS as readonly string[]).includes(item.kind)) {
      tryEquipHelmet(this.equipCtx, item.kind as HelmetKind, item.tier);
    } else if ((BOOTS_KINDS as readonly string[]).includes(item.kind)) {
      tryEquipBoots(this.equipCtx, item.kind as BootsKind, item.tier);
    } else if (item.kind === "leather_armor" || item.kind === "chain_mail") {
      const hadArmor = ctx.progress.equipped.armor !== null;
      tryEquipArmor(this.equipCtx, item.kind as ArmorKind, item.tier);
      if (!hadArmor && ctx.progress.equipped.armor !== null && ctx.progress.classId === "guerreiro") {
        ctx.player.stats.defense += 1;
        ctx.progress.defense = ctx.player.stats.defense;
        ctx.log.push("Bônus do Guerreiro: +1 DEF enquanto usa armadura.", "good");
      }
    } else if (item.kind === "bow") {
      tryEquipRanged(this.equipCtx, "bow" as RangedKind, item.tier);
    } else {
      tryEquipMelee(this.equipCtx, item.kind as MeleeKind, item.tier);
    }
    const go = ctx.itemGOs.get(item);
    if (go) {
      ctx.scene.tweens.add({ targets: go, alpha: 0, y: go.y - 8, duration: 300, onComplete: () => go.destroy() });
      ctx.itemGOs.delete(item);
    }
  }

  private shouldPromptEquipmentSwap(item: Item): boolean {
    if (!isEquipmentKind(item.kind)) return false;
    const current = currentEquipmentScore(item.kind, this.ctx.progress.equipped);
    return current > 0 && equipmentScore(item.kind, item.tier) > current;
  }

  private openEquipmentCompare(item: Item): void {
    const ctx = this.ctx;
    this.compareMode = true;
    this.pendingEquipItem = item;
    ctx.overlay.showLines(buildCompareLines(item, ctx.progress.equipped));
    ctx.overlay.drawInventory();
    ctx.inputAdapter.clear();
  }

  private confirmEquipmentSwap(): void {
    const ctx = this.ctx;
    const item = this.pendingEquipItem;
    if (item) {
      this.collectItem(item);
      for (let i = ctx.items.length - 1; i >= 0; i--) {
        if (ctx.items[i]!.collected) ctx.items.splice(i, 1);
      }
    }
    this.compareMode = false;
    this.pendingEquipItem = null;
    ctx.overlay.close();
  }

  private cancelEquipmentSwap(): void {
    const ctx = this.ctx;
    this.compareMode = false;
    this.pendingEquipItem = null;
    ctx.overlay.close();
    ctx.inputAdapter.clear();
    ctx.log.push("Item mantido no chao.", "info");
  }

  private collectRelic(kind: RelicKind): void {
    const ctx = this.ctx;
    const { progress, player, log, sounds } = ctx;
    if (progress.relics.length >= 3) {
      log.push("Ja tens 3 reliquias ativas — capacidade maxima.", "bad");
      return;
    }
    if (progress.relics.includes(kind)) {
      log.push(`Ja possuis ${itemDisplayName(kind)}.`, "info");
      return;
    }
    progress.relics.push(kind);
    log.push(`Reliquia: ${itemDisplayName(kind)}!`, "good");
    sounds.playLevelUp();
    // Immediate effects on pickup
    if (kind === "relic_stone_heart") {
      const hpPenalty = 2;
      player.stats.maxHp = Math.max(1, player.stats.maxHp - hpPenalty);
      player.stats.hp    = Math.min(player.stats.hp, player.stats.maxHp);
      progress.maxHp = player.stats.maxHp;
      progress.hp    = player.stats.hp;
      log.push(`Coracao de Pedra: -${hpPenalty} HP max.`, "info");
    }
  }

  private collectArtifact(kind: ArtifactKind): void {
    const ctx = this.ctx;
    if (ctx.progress.artifacts.length >= 2) {
      ctx.log.push("Já tens 2 artefatos ativos — não podes carregar mais.", "bad");
      return;
    }
    ctx.progress.artifacts.push(kind);
    if (kind === "artifact_atk") {
      const gain = Math.max(1, Math.ceil(ctx.player.stats.attack * 0.20));
      ctx.player.stats.attack += gain;
      ctx.progress.attack = ctx.player.stats.attack;
      ctx.log.push(`Artefato da Forca! +${gain} ATK permanente.`, "good");
    } else if (kind === "artifact_def") {
      this.upgradeEquippedWeapon();
    } else {
      ctx.progress.artifactArrowCharge = 0;
      ctx.log.push("Artefato da Aljava! Gera flecha especial a cada 5 turnos.", "good");
    }
    ctx.sounds.playLevelUp();
  }

  private upgradeEquippedWeapon(): void {
    const ctx = this.ctx;
    const e = ctx.progress.equipped;
    if (e.melee != null && e.meleeTier < 4) {
      equipMelee(this.equipCtx, e.melee, e.meleeTier + 1);
      ctx.log.push("Artefato aprimora sua arma corpo a corpo.", "good");
      return;
    }
    if (e.ranged != null && e.rangedTier < 4) {
      equipRanged(this.equipCtx, e.ranged, e.rangedTier + 1);
      ctx.log.push("Artefato aprimora seu arco.", "good");
      return;
    }
    ctx.player.stats.attack += 1;
    ctx.progress.attack = ctx.player.stats.attack;
    ctx.log.push("Artefato sem arma para aprimorar: +1 ATK permanente.", "good");
  }
}
