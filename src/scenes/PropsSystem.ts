import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import {
  ARROW_PICKUP_COUNT,
  BUFF_ATK,
  BUFF_SECONDS,
  CURSED_ALTAR_HP_PENALTY,
} from "../config/gameConstants";
import { rollTier } from "../entities/loot";
import { makeProp, TRAP_DAMAGE, type Prop, type PropKind } from "../entities/Prop";
import { itemDisplayName, TIER_NAMES, type ItemKind } from "../entities/Item";
import type { Player } from "../entities/Player";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { Stats } from "../entities/Stats";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { ShopItem } from "../entities/Shop";
import { buildShopLines } from "../ui/InventoryLines";
import type { OverlayManager } from "./OverlayManager";
import { PROP_TEX_MAP } from "./texMaps";
import type { BuffSystem } from "./BuffSystem";
import type { Rng } from "../utils/rng";
import {
  canForgeUpgrade, forgeUpgrade,
  findRelicCombo, combineRelics,
  canExtractEssence, extractEssence,
  canApplyEssence, applyEssence,
  FORGE_UPGRADE_COST,
} from "../systems/CraftingSystem";

export interface PropsSystemContext {
  player:           Player;
  progress:         PlayerProgress;
  stats:            Stats;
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
  spawnLootDrop:        (x: number, y: number, kind: ItemKind, tier?: number) => void;
  fleetingMerchantItems: ShopItem[];
  extraTrapDamage:      () => number;
  onBloodPortal:        (propX: number, propY: number) => void;
  keyH:             Phaser.Input.Keyboard.Key;
  keyB:             Phaser.Input.Keyboard.Key;
  keyEsc:           Phaser.Input.Keyboard.Key;
  key1:             Phaser.Input.Keyboard.Key;
  key2:             Phaser.Input.Keyboard.Key;
  key3:             Phaser.Input.Keyboard.Key;
  key4:             Phaser.Input.Keyboard.Key;
  onForgeUsed?:     () => void;
}

type ForgeMenu = "main" | "upgrade" | "essence" | "extract" | "apply";

export class PropsSystem {
  fountainMode  = false;
  shopMode      = false;
  forgeMode     = false;
  altarMode     = false;
  fleetingMode  = false;
  private pendingFountain: Prop | null = null;
  private pendingAltarProp: Prop | null = null;
  private forgeMenu: ForgeMenu = "main";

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
    const trapBonus = this.ctx.extraTrapDamage();
    const dealt = buff.absorbTempHp(TRAP_DAMAGE + trapBonus);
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
    } else if (prop.kind === "forge") {
      this.forgeMode = true;
      this.forgeMenu = "main";
      overlay.showLines(this.buildForgeMainLines());
    } else if (prop.kind === "cursed_altar") {
      this.altarMode = true;
      this.pendingAltarProp = prop;
      overlay.showLines([
        { text: "** ALTAR AMALDIÇOADO **",                    dy: -60, color: "#ff4400" },
        { text: "Aceitar: +1 item garantido",                 dy: -24, color: "#ffcc88" },
        { text: `Custo: -${CURSED_ALTAR_HP_PENALTY} HP max até prox. andar`, dy: 8, color: "#ff8866" },
        { text: "[H] Aceitar   [Esc] Ignorar",                dy:  44, color: "#888888" },
      ]);
    } else if (prop.kind === "fleeing_merchant" && this.ctx.fleetingMerchantItems.length > 0) {
      this.shopMode    = true;
      this.fleetingMode = true;
      overlay.showLines(buildShopLines(progress.gold, this.ctx.fleetingMerchantItems));
    } else if (prop.kind === "blood_portal") {
      prop.alive = false;
      const go = this.ctx.propGOs.get(prop);
      if (go) { this.scene.tweens.add({ targets: go, alpha: 0, duration: 200, onComplete: () => go.destroy() }); this.ctx.propGOs.delete(prop); }
      this.ctx.onBloodPortal(prop.pos.x, prop.pos.y);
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
    const items = this.fleetingMode ? this.ctx.fleetingMerchantItems : this.ctx.shopItems;
    const buy = (idx: number): void => {
      const item = items[idx];
      if (!item) return;
      if (this.ctx.progress.gold < item.price) {
        this.ctx.log.push(`Sem ouro suficiente! (precisa ${item.price})`, "bad");
        this.ctx.overlay.clearLines();
        this.ctx.overlay.showLines(buildShopLines(this.ctx.progress.gold, items));
        return;
      }
      this.ctx.progress.gold -= item.price;
      items.splice(idx, 1);
      this.grantShopPurchase(item);
      this.ctx.log.push(`Comprou ${itemDisplayName(item.kind, item.tier)} por ${item.price} ouro.`, "good");
      if (items.length === 0) {
        this.shopMode = false;
        this.fleetingMode = false;
        this.ctx.overlay.close();
      } else {
        this.ctx.overlay.clearLines();
        this.ctx.overlay.showLines(buildShopLines(this.ctx.progress.gold, items));
      }
    };
    if (Phaser.Input.Keyboard.JustDown(this.ctx.key1)) buy(0);
    if (Phaser.Input.Keyboard.JustDown(this.ctx.key2)) buy(1);
    if (Phaser.Input.Keyboard.JustDown(this.ctx.key3)) buy(2);
    if (Phaser.Input.Keyboard.JustDown(this.ctx.keyEsc)) {
      this.shopMode    = false;
      this.fleetingMode = false;
      this.ctx.overlay.close();
    }
  }

  handleAltar(): void {
    if (Phaser.Input.Keyboard.JustDown(this.ctx.keyH)) {
      this.acceptAltar();
    } else if (Phaser.Input.Keyboard.JustDown(this.ctx.keyEsc)) {
      this.closeAltar();
    }
  }

  private acceptAltar(): void {
    const { progress, player, log, sounds, spawnLootDrop, lootRng } = this.ctx;
    progress.maxHp         = Math.max(1, progress.maxHp - CURSED_ALTAR_HP_PENALTY);
    progress.altarHpPenalty = (progress.altarHpPenalty ?? 0) + CURSED_ALTAR_HP_PENALTY;
    player.stats.maxHp     = progress.maxHp;
    player.stats.hp        = Math.min(player.stats.hp, player.stats.maxHp);
    const EQUIP_KINDS: ReadonlyArray<ItemKind> = ["dagger", "sword", "bow", "leather_armor", "chain_mail", "iron_helmet", "swift_boots"];
    const kind = lootRng.pick(EQUIP_KINDS);
    const tier = rollTier(progress.depth, lootRng);
    spawnLootDrop(player.gridPos.x, player.gridPos.y, kind, tier);
    log.push(`Maldição aceita: -${CURSED_ALTAR_HP_PENALTY} HP max. Item garantido!`, "bad");
    sounds.playPickup();
    this.closeAltar();
  }

  private closeAltar(): void {
    if (this.pendingAltarProp) {
      this.pendingAltarProp.alive = false;
      const go = this.ctx.propGOs.get(this.pendingAltarProp);
      if (go) {
        this.scene.tweens.add({ targets: go, alpha: 0, duration: 250, onComplete: () => go.destroy() });
        this.ctx.propGOs.delete(this.pendingAltarProp);
      }
    }
    this.altarMode        = false;
    this.pendingAltarProp = null;
    this.ctx.overlay.close();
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

  handleForge(): void {
    const just1 = Phaser.Input.Keyboard.JustDown(this.ctx.key1);
    const just2 = Phaser.Input.Keyboard.JustDown(this.ctx.key2);
    const just3 = Phaser.Input.Keyboard.JustDown(this.ctx.key3);
    const esc   = Phaser.Input.Keyboard.JustDown(this.ctx.keyEsc);

    if (esc) {
      if (this.forgeMenu === "main") {
        this.forgeMode = false;
        this.ctx.overlay.close();
      } else {
        this.forgeMenu = "main";
        this.ctx.overlay.showLines(this.buildForgeMainLines());
      }
      return;
    }

    switch (this.forgeMenu) {
      case "main":
        if (just1) { this.forgeMenu = "upgrade"; this.ctx.overlay.showLines(this.buildForgeUpgradeLines()); }
        if (just2) { this.doForgeCombo(); }
        if (just3) { this.forgeMenu = "essence"; this.ctx.overlay.showLines(this.buildForgeEssenceLines()); }
        break;
      case "upgrade":
        if (just1) this.doUpgrade("melee");
        if (just2) this.doUpgrade("ranged");
        if (just3) this.doUpgrade("armor");
        break;
      case "essence":
        if (just1) { this.forgeMenu = "extract"; this.ctx.overlay.showLines(this.buildForgeExtractLines()); }
        if (just2) { this.forgeMenu = "apply";   this.ctx.overlay.showLines(this.buildForgeApplyLines()); }
        break;
      case "extract":
        if (just1) this.doExtract("melee");
        if (just2) this.doExtract("ranged");
        if (just3) this.doExtract("armor");
        break;
      case "apply":
        if (just1) this.doApply("melee");
        if (just2) this.doApply("ranged");
        if (just3) this.doApply("armor");
        break;
    }
  }

  private buildForgeMainLines() {
    const { progress } = this.ctx;
    const hasCombo = findRelicCombo(progress.relics) !== null;
    return [
      { text: "** FORJA DO FERREIRO **",                            dy: -80, color: "#ff8800" },
      { text: `Ouro: ${progress.gold}g`,                            dy: -50, color: "#ffdd44" },
      { text: `[1] Upgrade de Tier (${FORGE_UPGRADE_COST}g)`,       dy: -18, color: "#88ffcc" },
      { text: `[2] Combinar Relíquias${hasCombo ? "" : " (sem combinação)"}`, dy: 14, color: hasCombo ? "#88ffcc" : "#555555" },
      { text: "[3] Essência (Extrair / Aplicar)",                    dy: 46, color: "#88ffcc" },
      { text: "[Esc] Fechar",                                        dy: 80, color: "#555555" },
    ];
  }

  private buildForgeUpgradeLines() {
    const { progress } = this.ctx;
    const { equipped } = progress;
    const slotLine = (label: string, kind: string | null, tier: number, slot: "melee" | "ranged" | "armor") => {
      const ok = canForgeUpgrade(progress, slot);
      const tierStr = kind ? ` [${TIER_NAMES[tier] ?? "?"}→${TIER_NAMES[tier + 1] ?? "MAX"}]` : "";
      const kindName = kind ?? "—";
      const cost = ok ? ` (${FORGE_UPGRADE_COST}g)` : "";
      const avail = !kind ? " (sem item)" : tier >= 4 ? " (máximo)" : progress.gold < FORGE_UPGRADE_COST ? " (sem ouro)" : cost;
      return { label: `${label}: ${kindName}${tierStr}${avail}`, ok };
    };
    const m = slotLine("[1] Arma",    equipped.melee,  equipped.meleeTier,  "melee");
    const r = slotLine("[2] Arco",    equipped.ranged, equipped.rangedTier, "ranged");
    const a = slotLine("[3] Armadura", equipped.armor, equipped.armorTier,  "armor");
    return [
      { text: "-- FORJA: Upgrade --",  dy: -70, color: "#ff8800" },
      { text: m.label, dy: -28, color: m.ok ? "#88ffcc" : "#555555" },
      { text: r.label, dy:   4, color: r.ok ? "#88ffcc" : "#555555" },
      { text: a.label, dy:  36, color: a.ok ? "#88ffcc" : "#555555" },
      { text: "[Esc] Voltar",          dy:  70, color: "#555555" },
    ];
  }

  private buildForgeEssenceLines() {
    const { progress } = this.ctx;
    const e = progress;
    return [
      { text: "-- FORJA: Essência --",                                      dy: -60, color: "#ff8800" },
      { text: `Estoque: arma ×${e.essenceMelee} arco ×${e.essenceRanged} armadura ×${e.essenceArmor}`, dy: -28, color: "#ffdd44" },
      { text: "[1] Extrair Essência (sacrifica item equipado)",              dy:   4, color: "#88ffcc" },
      { text: "[2] Aplicar Essência (+1 ATK/DEF ao equipado)",              dy:  36, color: "#88ffcc" },
      { text: "[Esc] Voltar",                                               dy:  70, color: "#555555" },
    ];
  }

  private buildForgeExtractLines() {
    const { progress } = this.ctx;
    const { equipped } = progress;
    const line = (label: string, kind: string | null, ok: boolean) =>
      ({ text: `${label}: ${kind ?? "—"}${ok ? "" : " (vazio)"}`, dy: 0, ok });
    const m = line("[1] Arma",     equipped.melee,  canExtractEssence(progress, "melee"));
    const r = line("[2] Arco",     equipped.ranged, canExtractEssence(progress, "ranged"));
    const a = line("[3] Armadura", equipped.armor,  canExtractEssence(progress, "armor"));
    return [
      { text: "-- Extrair Essência (DESTRÓI o item) --", dy: -70, color: "#ff4400" },
      { text: m.text, dy: -28, color: m.ok ? "#ff8844" : "#555555" },
      { text: r.text, dy:   4, color: r.ok ? "#ff8844" : "#555555" },
      { text: a.text, dy:  36, color: a.ok ? "#ff8844" : "#555555" },
      { text: "[Esc] Voltar",                            dy:  70, color: "#555555" },
    ];
  }

  private buildForgeApplyLines() {
    const { progress } = this.ctx;
    const m = canApplyEssence(progress, "melee");
    const r = canApplyEssence(progress, "ranged");
    const a = canApplyEssence(progress, "armor");
    return [
      { text: "-- Aplicar Essência (+1 stat) --",                                          dy: -70, color: "#ff8800" },
      { text: `[1] Arma: ${progress.equipped.melee ?? "—"} (×${progress.essenceMelee})`,  dy: -28, color: m ? "#88ffcc" : "#555555" },
      { text: `[2] Arco: ${progress.equipped.ranged ?? "—"} (×${progress.essenceRanged})`, dy:  4, color: r ? "#88ffcc" : "#555555" },
      { text: `[3] Armadura: ${progress.equipped.armor ?? "—"} (×${progress.essenceArmor})`, dy: 36, color: a ? "#88ffcc" : "#555555" },
      { text: "[Esc] Voltar",                                                              dy:  70, color: "#555555" },
    ];
  }

  private doUpgrade(slot: "melee" | "ranged" | "armor"): void {
    const { progress, stats, log, overlay, onForgeUsed } = this.ctx;
    forgeUpgrade(progress, slot, stats, log);
    onForgeUsed?.();
    overlay.showLines(this.buildForgeUpgradeLines());
  }

  private doForgeCombo(): void {
    const { progress, log, overlay, onForgeUsed } = this.ctx;
    const match = findRelicCombo(progress.relics);
    if (!match) {
      log.push("Sem combinação de relíquias disponível.", "bad");
    } else {
      combineRelics(progress, match, log);
      onForgeUsed?.();
    }
    overlay.showLines(this.buildForgeMainLines());
  }

  private doExtract(slot: "melee" | "ranged" | "armor"): void {
    const { progress, stats, log, overlay, onForgeUsed } = this.ctx;
    extractEssence(progress, slot, stats, log);
    onForgeUsed?.();
    overlay.showLines(this.buildForgeExtractLines());
  }

  private doApply(slot: "melee" | "ranged" | "armor"): void {
    const { progress, stats, log, overlay, onForgeUsed } = this.ctx;
    applyEssence(progress, slot, stats, log);
    onForgeUsed?.();
    overlay.showLines(this.buildForgeApplyLines());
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
