import * as Phaser from "phaser";
import type { NPC } from "../entities/NPC";
import { NPC_DISPLAY_NAME, NPC_COLOR } from "../entities/NPC";
import type { PlayerProgress } from "../entities/PlayerProgress";
import type { MessageLog } from "../ui/MessageLog";
import type { OverlayManager } from "./OverlayManager";
import {
  canAcceptQuest,
  claimReward,
  notifyKill,
  notifyDepth,
  notifyGold,
  notifyDamageTaken,
  notifyTurnCount,
  notifyWeaponKill,
  notifyRoomCleared,
  notifyEliteKill,
  notifyPlayerAttacked,
  notifyRoomEntered,
} from "../systems/QuestSystem";
import {
  makeCollectGoldQuest,
  makeNoDamageQuest,
  makeSpeedFloorQuest,
  makeWeaponOnlyQuest,
  makePacifistRoomQuest,
  makeEliteHuntQuest,
} from "../entities/Quest";
import type { ItemKind } from "../entities/Item";
import type { Rng } from "../utils/rng";

export interface NPCSystemContext {
  progress: PlayerProgress;
  log: MessageLog;
  overlay: OverlayManager;
  npcs: NPC[];
  npcGOs: Map<NPC, Phaser.GameObjects.Image>;
  lootRng: Rng;
  depth: number;
  addItem: (kind: ItemKind, tier?: number) => void;
  playerGridX: () => number;
  playerGridY: () => number;
  keyE: Phaser.Input.Keyboard.Key;
  keyEsc: Phaser.Input.Keyboard.Key;
  keyEnter: Phaser.Input.Keyboard.Key;
  descend: (skipFloors: number) => void;
}

const INTERACT_RADIUS = 1.5;

export class NPCSystem {
  npcMode = false;
  private activeNpc: NPC | null = null;
  private dialogLines: string[] = [];
  private confirmLabel = "";

  constructor(private readonly ctx: NPCSystemContext) {}

  // ── public ────────────────────────────────────────────────────────────────

  checkProximity(): boolean {
    const { playerGridX, playerGridY, npcs } = this.ctx;
    const px = playerGridX(); const py = playerGridY();
    for (const npc of npcs) {
      if (npc.interacted) continue;
      const dx = Math.abs(npc.gridPos.x - px);
      const dy = Math.abs(npc.gridPos.y - py);
      if (dx <= INTERACT_RADIUS && dy <= INTERACT_RADIUS) {
        this.openDialog(npc);
        return true;
      }
    }
    return false;
  }

  handleDialog(): void {
    const { overlay } = this.ctx;
    if (!this.npcMode || !this.activeNpc) return;
    overlay.drawNpcDialog(NPC_COLOR[this.activeNpc.kind]);
    overlay.showLines([
      { text: `[ ${NPC_DISPLAY_NAME[this.activeNpc.kind]} ]`, color: "#ffd700", dy: -80 },
      ...this.dialogLines.map((l, i) => ({ text: l, color: "#ffffff", dy: -50 + i * 18 })),
      { text: `[Enter] ${this.confirmLabel}   [Esc] Fechar`, color: "#aaaaaa", dy: 80 },
    ]);

    if (Phaser.Input.Keyboard.JustDown(this.ctx.keyEsc)) {
      this.closeDialog();
    } else if (Phaser.Input.Keyboard.JustDown(this.ctx.keyEnter)) {
      this.confirm();
    }
  }

  notifyKill(): void { notifyKill(this.ctx.progress.quests); }
  notifyDepth(d: number): void { notifyDepth(this.ctx.progress.quests, d); }
  notifyGold(total: number): void { notifyGold(this.ctx.progress.quests, total); }
  notifyDamageTaken(): void { notifyDamageTaken(this.ctx.progress.quests); }
  notifyTurnCount(turns: number): void { notifyTurnCount(this.ctx.progress.quests, turns); }
  notifyWeaponKill(weaponKind: "melee" | "ranged"): void { notifyWeaponKill(this.ctx.progress.quests, weaponKind); }
  notifyRoomCleared(): void { notifyRoomCleared(this.ctx.progress.quests); }
  notifyEliteKill(): void { notifyEliteKill(this.ctx.progress.quests); }
  notifyPlayerAttacked(): void { notifyPlayerAttacked(this.ctx.progress.quests); }
  notifyRoomEntered(): void { notifyRoomEntered(this.ctx.progress.quests); }

  tryClaimPendingRewards(): void {
    for (const q of this.ctx.progress.quests) {
      if (q.completed && !q.rewarded) {
        const claimed = claimReward(this.ctx.progress.quests, q.id);
        if (!claimed) continue;
        if (claimed.rewardKind === "gold") {
          this.ctx.progress.gold += claimed.rewardValue as number;
          this.ctx.log.push(`Missao concluida! +${claimed.rewardValue} ouro.`, "good");
        } else {
          const kind = claimed.rewardValue as ItemKind;
          this.ctx.addItem(kind);
          this.ctx.log.push(`Missao concluida! Item: ${kind}.`, "good");
        }
      }
    }
  }

  // ── private ───────────────────────────────────────────────────────────────

  private openDialog(npc: NPC): void {
    this.activeNpc = npc;
    this.npcMode = true;
    const { progress, depth } = this.ctx;
    const offer = NPC_OFFER[npc.kind];
    const [lines, label] = offer(progress, depth, this.ctx.lootRng);
    this.dialogLines = lines;
    this.confirmLabel = label;
  }

  private closeDialog(): void {
    this.npcMode = false;
    this.activeNpc = null;
    this.ctx.overlay.close();
  }

  private confirm(): void {
    if (!this.activeNpc) return;
    const npc = this.activeNpc;
    const { progress, log, depth, lootRng } = this.ctx;
    const effect = NPC_EFFECT[npc.kind];
    const result = effect(progress, depth, lootRng, this.ctx);
    if (result) log.push(result, "good");
    npc.interacted = true;
    this.closeDialog();
  }
}

// ── NPC offer builders — returns [dialog lines, confirm label] ─────────────

type OfferFn = (p: PlayerProgress, d: number, rng: Rng) => [string[], string];
type EffectFn = (p: PlayerProgress, d: number, rng: Rng, ctx: NPCSystemContext) => string | null;

const NPC_OFFER: Record<import("../entities/NPC").NpcKind, OfferFn> = {
  merchant:          (p) => [[`Tenho itens raros para venda.`, `Ouro: ${p.gold}`], "Comprar (gratis)"],
  blacksmith:        (p) => [[`Posso aprimorar seu equipamento.`, `Custo: 30 ouro`, `Ouro atual: ${p.gold}`], "Aprimorar"],
  priestess:         (p) => [[`Que os deuses te curem.`, `Cura: +15 HP`, `Custo: 20 ouro`, `Ouro: ${p.gold}`], "Curar"],
  elder:             ()  => [[`Caca 1 inimigo elite por mim.`, `Recompensa: 80 ouro`], "Aceitar missao"],
  witch:             ()  => [[`Complete o proximo andar sem tomar dano.`, `Recompensa: 75 ouro`], "Aceitar missao"],
  stranger:          ()  => [[`Pega isso. Nao pergunta.`], "Receber item"],
  barkeep:           (p) => [[`Um drinque para te fortalecer.`, `+1 pocao de furia`, `Custo: 15 ouro`, `Ouro: ${p.gold}`], "Comprar"],
  shady_guy:         ()  => [[`Colete 100 de ouro para mim.`, `Recompensa: Bussola Arcana`], "Aceitar missao"],
  captain:           ()  => [[`Elimine 10 inimigos com corpo a corpo.`, `Recompensa: 60 ouro`], "Aceitar missao"],
  dwarf:             (p) => [[`Forjei uma adaga pra voce.`, `Custo: 25 ouro`, `Ouro: ${p.gold}`], "Comprar adaga"],
  jester:            ()  => [[`Deixa eu te surpreender!`, `(efeito aleatorio)`], "Tentar a sorte"],
  king:              ()  => [[`Complete o proximo andar em 30 turnos.`, `Recompensa: 200 ouro`], "Aceitar missao"],
  gypsy:             (p) => [[`Revelo o mapa por 20 ouro.`, `Ouro: ${p.gold}`], "Revelar mapa"],
  beggar:            ()  => [[`Spare some gold?`, `(+5 ouro depois)`], "Dar 10 ouro"],
  minstrel:          ()  => [[`Minha musica te inspira!`, `+2x XP nos proximos 5 kills`], "Ouvir"],
  guard:             ()  => [[`Passe por 1 sala sem atacar ninguem.`, `Recompensa: 50 ouro`], "Aceitar missao"],
  fairy:             ()  => [[`Vou te abençoar com ressurreicao.`, `(uma vez por run)`], "Aceitar bencao"],
  barmaid:           (p) => [[`Sirvo o melhor hidromel!`, `Restaura 10 HP`, `Custo: 10 ouro`, `Ouro: ${p.gold}`], "Beber"],
  fire_knight:       ()  => [[`Tome estas flechas de fogo.`, `+5 flechas de fogo`], "Receber"],
  water_priestess:   ()  => [[`As aguas te fortalecem.`, `+5 HP maximo`], "Receber bencao"],
  wind_hashashin:    ()  => [[`O vento te guia.`, `Cooldown de rolamento -1`], "Receber treino"],
  crystal_mauler:    ()  => [[`Seus punhos ficam mais duros.`, `+1 defesa`], "Receber aprimoramento"],
  leaf_ranger:       ()  => [[`Tome estas flechas venenosas.`, `+5 flechas venenosas`], "Receber"],
  ground_monk:       ()  => [[`A terra te sustenta.`, `+8 HP maximo`], "Receber bencao"],
  metal_bladekeeper: (p) => [[`Afico sua arma por 40 ouro.`, `+1 ataque`, `Ouro: ${p.gold}`], "Afiar"],
};

const NPC_EFFECT: Record<import("../entities/NPC").NpcKind, EffectFn> = {
  merchant: (_p, _d, rng, ctx) => {
    const kinds = ["potion_hp", "potion_fury", "sword", "dagger", "leather_armor"] as const;
    ctx.addItem(rng.pick(kinds), 0);
    return "Mercador deu um item gratis desta vez.";
  },
  blacksmith: (p) => {
    if (p.gold < 30) return "Ouro insuficiente.";
    p.gold -= 30;
    if (p.equipped.melee) { p.equipped.meleeTier = Math.min(p.equipped.meleeTier + 1, 4); return "Arma aprimorada!"; }
    if (p.equipped.armor) { p.equipped.armorTier = Math.min(p.equipped.armorTier + 1, 4); return "Armadura aprimorada!"; }
    return "Nada equipado para aprimorar.";
  },
  priestess: (p) => {
    if (p.gold < 20) return "Ouro insuficiente.";
    p.gold -= 20; p.hp = Math.min(p.hp + 15, p.maxHp); return "Curado por 15 HP.";
  },
  elder: (p) => {
    if (!canAcceptQuest(p.quests)) return "Missoes cheias (max 3).";
    p.quests.push(makeEliteHuntQuest(80)); return "Missao aceita: elimine 1 inimigo elite.";
  },
  witch: (p) => {
    if (!canAcceptQuest(p.quests)) return "Missoes cheias (max 3).";
    p.quests.push(makeNoDamageQuest(75)); return "Missao aceita: complete o andar sem tomar dano.";
  },
  stranger: (_p, _d, rng, ctx) => {
    const kinds = ["artifact_atk", "artifact_def", "artifact_hp", "relic_wind_ring", "relic_blood_amulet"] as const;
    ctx.addItem(rng.pick(kinds));
    return "O estranho desaparece deixando um presente.";
  },
  barkeep: (p) => {
    if (p.gold < 15) return "Ouro insuficiente.";
    p.gold -= 15; p.potionsFury += 1; return "Recebeu pocao de furia!";
  },
  shady_guy: (p) => {
    if (!canAcceptQuest(p.quests)) return "Missoes cheias (max 3).";
    p.quests.push(makeCollectGoldQuest(100, "quest_compass", "item")); return "Missao aceita: colete 100 ouro.";
  },
  captain: (p) => {
    if (!canAcceptQuest(p.quests)) return "Missoes cheias (max 3).";
    p.quests.push(makeWeaponOnlyQuest("melee", 10, 60)); return "Missao aceita: elimine 10 inimigos com corpo a corpo.";
  },
  dwarf: (p, _d, _rng, ctx) => {
    if (p.gold < 25) return "Ouro insuficiente.";
    p.gold -= 25; ctx.addItem("dagger", 1);
    return "Adaga de ferro comprada!";
  },
  jester: (p, _d, rng) => {
    const roll = rng.next();
    if (roll < 0.33) { p.hp = Math.min(p.hp + 10, p.maxHp); return "O bobo te curou 10 HP! Sorte!"; }
    if (roll < 0.66) { p.gold += 20; return "O bobo jogou 20 moedas no ar!"; }
    const dmg = 5; p.hp = Math.max(1, p.hp - dmg); return "O bobo tropeçou e te acertou por 5. Azar!";
  },
  king: (p) => {
    if (!canAcceptQuest(p.quests)) return "Missoes cheias (max 3).";
    p.quests.push(makeSpeedFloorQuest(p.turns, 30, 200)); return "Missao aceita: complete o proximo andar em 30 turnos.";
  },
  gypsy: (p) => {
    if (p.gold < 20) return "Ouro insuficiente.";
    p.gold -= 20; return "Mapa revelado!";
  },
  beggar: (p) => {
    if (p.gold < 10) return "Ouro insuficiente.";
    p.gold -= 10;
    setTimeout(() => { p.gold += 15; }, 0);
    return "Voce deu 10 ouro. O mendigo te retribuiu com 15!";
  },
  minstrel: (p) => {
    p.minstrelBoostKills = 5; return "Inspirado! +2x XP nos proximos 5 kills.";
  },
  guard: (p) => {
    if (!canAcceptQuest(p.quests)) return "Missoes cheias (max 3).";
    p.quests.push(makePacifistRoomQuest(1, 50)); return "Missao aceita: passe por 1 sala sem atacar.";
  },
  fairy: (p) => {
    if (p.fairyUsed) return "Ja recebi a bencao da fada.";
    p.fairyUsed = true;
    p.relics = [...p.relics, "relic_resurrection_amulet" as const];
    return "Bencao da fada: voce sera ressuscitado uma vez.";
  },
  barmaid: (p) => {
    if (p.gold < 10) return "Ouro insuficiente.";
    p.gold -= 10; p.hp = Math.min(p.hp + 10, p.maxHp); return "Hidromel restaurou 10 HP!";
  },
  fire_knight: (p) => { p.arrowsFire += 5; return "Recebeu 5 flechas de fogo!"; },
  water_priestess: (p) => { p.maxHp += 5; p.hp += 5; return "HP maximo aumentado em 5!"; },
  wind_hashashin: (p) => {
    p.relics = [...p.relics, "relic_wind_ring" as const];
    return "Anel do Vento adquirido: rolamento mais rapido.";
  },
  crystal_mauler: (p) => { p.defense += 1; return "Defesa aumentada em 1!"; },
  leaf_ranger: (p) => { p.arrowsPoison += 5; return "Recebeu 5 flechas venenosas!"; },
  ground_monk: (p) => { p.maxHp += 8; p.hp += 8; return "HP maximo aumentado em 8!"; },
  metal_bladekeeper: (p) => {
    if (p.gold < 40) return "Ouro insuficiente.";
    p.gold -= 40; p.attack += 1; return "Ataque aumentado em 1!";
  },
};

export {
  notifyKill, notifyDepth, notifyGold,
  notifyDamageTaken, notifyTurnCount, notifyWeaponKill,
  notifyRoomCleared, notifyEliteKill, notifyPlayerAttacked, notifyRoomEntered,
};
