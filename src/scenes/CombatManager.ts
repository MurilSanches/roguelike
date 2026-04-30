import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import type { Actor } from "../entities/Actor";
import { Enemy, type EnemyKind } from "../entities/Enemy";
import {
  ARMOR_KINDS, BOOTS_KINDS, HELMET_KINDS, helmetCritReduction,
  isPotionKind, itemDisplayName, makeItem, MELEE_KINDS,
  rollPotionQuantity, TIER_TINT,
  type Item, type ItemKind,
} from "../entities/Item";
import { rollLoot, rollTier } from "../entities/loot";
import type { Player } from "../entities/Player";
import { addXp, type PlayerProgress } from "../entities/PlayerProgress";
import { resolveAttack, type AttackResult } from "../systems/CombatSystem";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { Rng } from "../utils/rng";
import {
  ENEMY_CRIT_BONUS_MULT, ENEMY_CRIT_CHANCE, ENEMY_LABEL,
  ENEMY_PARTICLE_COLOR, SHAKE_BOSS_INT, SHAKE_BOSS_MS, SHAKE_INT, SHAKE_MS,
} from "../config/gameConstants";
import { ITEM_TEX_MAP } from "./texMaps";
import type { BuffSystem } from "./BuffSystem";

export interface CombatManagerContext {
  player:       Player;
  progress:     PlayerProgress;
  enemies:      Enemy[];
  log:          MessageLog;
  sounds:       SoundSystem;
  lootRng:      Rng;
  depth:        number;
  entityLayer:  Phaser.GameObjects.Layer;
  enemyGOs:     Map<Enemy, Phaser.GameObjects.Image>;
  itemGOs:      Map<Item, Phaser.GameObjects.Image>;
  playerGO:     Phaser.GameObjects.Image;
  buff:         BuffSystem;
  addItem:      (item: Item) => void;
  spawnParticles: (wx: number, wy: number, color: number, count: number, life: number) => void;
  revealExit:   () => void;
  addCorpse:    (x: number, y: number, kind: EnemyKind) => void;
}

export class CombatManager {
  constructor(
    private scene: Phaser.Scene,
    private ctx: CombatManagerContext,
  ) {}

  performAttack(attacker: Actor, defender: Actor): void {
    const { player, sounds, enemyGOs, playerGO, spawnParticles, log } = this.ctx;
    if (defender instanceof Enemy && defender.invulnerableFor > 0) {
      log.push(`${ENEMY_LABEL[defender.kind]} está invulnerável!`, "info");
      return;
    }
    if (attacker === player) sounds.playSwing();
    const result = resolveAttack(attacker, defender);
    if (defender === player && attacker !== player) {
      this.applyEnemyCrit(result);
      this.applyTempShield(result);
    }
    this.logAttack(result);

    if (result.dealt > 0) {
      sounds.playHit();
      if (defender === player) {
        const BOSS_KINDS = new Set([
          "lich", "dragon", "goblin_king", "orc_king", "troll_king", "ghost_king",
          "sun_wukong", "jiangshi", "kun",
        ]);
        const isBoss = BOSS_KINDS.has((attacker as Enemy).kind);
        this.scene.cameras.main.shake(
          isBoss ? SHAKE_BOSS_MS : SHAKE_MS,
          isBoss ? SHAKE_BOSS_INT : SHAKE_INT,
        );
        spawnParticles(
          player.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
          player.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
          COLOR.PARTICLE_PLAYER_HIT, 8, 350,
        );
        // Pixiu: steal a random consumable on hit
        if (attacker instanceof Enemy && attacker.stealsConsumable) {
          this.resolvePixiuSteal();
        }
      }
      // Qilin: invulnerable when player has artifact — block player's attack
      if (attacker === player && defender instanceof Enemy && defender.kind === "qilin") {
        const { progress } = this.ctx;
        if (progress.artifacts.length > 0) {
          log.push("O Qilin é invulnerável enquanto você tiver artefato!", "info");
          defender.stats.hp = Math.min(defender.stats.maxHp, defender.stats.hp + result.dealt);
          result.dealt = 0;
          result.killed = false;
        }
      }
    }

    if (result.killed && defender !== player) {
      this.killEnemy(defender as Enemy);
    } else if (result.killed) {
      sounds.playPlayerDeath();
    }

    const defGO = defender === player ? playerGO : enemyGOs.get(defender as Enemy);
    if (defGO) this.scene.tweens.add({ targets: defGO, alpha: 0.2, duration: 60, yoyo: true, repeat: 1 });
  }

  killEnemy(enemy: Enemy): void {
    const { enemies, progress, player, log, sounds, lootRng, depth, enemyGOs, spawnParticles, revealExit } = this.ctx;
    if (!enemies.includes(enemy)) return;
    progress.kills += 1;
    progress.gold  += Math.ceil(enemy.xpValue / 2);
    const lvResult = addXp(progress, enemy.xpValue);
    if (lvResult.leveled) {
      player.stats.maxHp   += lvResult.hpGain;
      player.stats.hp       = Math.min(player.stats.hp + lvResult.hpGain, player.stats.maxHp);
      player.stats.attack  += lvResult.atkGain;
      progress.maxHp   = player.stats.maxHp;
      progress.attack  = player.stats.attack;
      log.push(`Nível ${progress.level}! +${lvResult.hpGain} HP, +${lvResult.atkGain} ATK`, "good");
      sounds.playLevelUp();
      spawnParticles(
        player.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
        player.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
        COLOR.PARTICLE_LEVEL_UP, 22, 600,
      );
    }
    const drop = rollLoot(enemy.kind, lootRng);
    if (drop) {
      const isEquip = (MELEE_KINDS as readonly string[]).includes(drop)
        || (ARMOR_KINDS as readonly string[]).includes(drop)
        || (HELMET_KINDS as readonly string[]).includes(drop)
        || (BOOTS_KINDS as readonly string[]).includes(drop);
      this.spawnLootDrop(enemy.gridPos.x, enemy.gridPos.y, drop, isEquip ? rollTier(depth, lootRng) : 0);
    }
    spawnParticles(
      enemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
      enemy.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
      ENEMY_PARTICLE_COLOR[enemy.kind], 14, 400,
    );
    const go = enemyGOs.get(enemy);
    if (go) {
      this.scene.tweens.add({ targets: go, alpha: 0, duration: 200, onComplete: () => go.destroy() });
      enemyGOs.delete(enemy);
    }
    sounds.playDeath();
    const BOSS_KINDS = new Set(["lich", "dragon", "goblin_king", "orc_king", "troll_king", "ghost_king"]);
    if (BOSS_KINDS.has(enemy.kind)) revealExit();
    const REVIVABLE = new Set<EnemyKind>(["goblin", "orc", "troll", "archer"]);
    if (REVIVABLE.has(enemy.kind)) {
      this.ctx.addCorpse(enemy.gridPos.x, enemy.gridPos.y, enemy.kind);
    }
  }

  spawnLootDrop(
    x: number, y: number, kind: ItemKind, tier = 0,
    quantity = isPotionKind(kind) ? rollPotionQuantity(this.ctx.lootRng) : 1,
  ): void {
    const { entityLayer, itemGOs, addItem, log } = this.ctx;
    const item = makeItem(x, y, kind, tier, quantity);
    addItem(item);
    const go = this.scene.add.image(x * TILE_SIZE, y * TILE_SIZE, ITEM_TEX_MAP[kind]).setOrigin(0).setAlpha(0);
    if (tier > 0) go.setTint(TIER_TINT[tier] ?? 0xffffff);
    entityLayer.add(go);
    itemGOs.set(item, go);
    this.scene.tweens.add({ targets: go, alpha: 1, duration: 300 });
    log.push(`${itemDisplayName(kind, tier, quantity)} caiu no chao.`, "info");
  }

  private applyEnemyCrit(result: AttackResult): void {
    const { progress, lootRng, player, log } = this.ctx;
    const equipped = progress.equipped;
    const chance = Math.max(0, ENEMY_CRIT_CHANCE - helmetCritReduction(equipped.helmet, equipped.helmetTier));
    if (chance <= 0 || lootRng.next() >= chance) return;
    const extra = Math.max(1, Math.floor(result.dealt * ENEMY_CRIT_BONUS_MULT));
    const before = player.stats.hp;
    const after  = Math.max(0, before - extra);
    player.stats.hp = after;
    result.dealt += extra;
    result.defenderHpAfter = after;
    result.killed = after <= 0;
    log.push("Golpe critico inimigo!", "death");
  }

  private applyTempShield(result: AttackResult): void {
    const { buff, player } = this.ctx;
    if (buff.tempHp <= 0 || result.dealt <= 0) return;
    const absorbed = result.dealt - buff.absorbTempHp(result.dealt);
    player.stats.hp = Math.min(result.defenderHpBefore, player.stats.hp + absorbed);
    result.dealt -= absorbed;
    result.defenderHpAfter = player.stats.hp;
    result.killed = player.stats.hp <= 0;
  }

  private logAttack(r: AttackResult): void {
    const { player, log } = this.ctx;
    const a = r.attacker === player ? "Você" : (ENEMY_LABEL[(r.attacker as Enemy).kind] ?? "inimigo");
    const d = r.defender === player ? "você" : (ENEMY_LABEL[(r.defender as Enemy).kind] ?? "inimigo");
    log.push(`${a} atinge ${d} (${r.dealt}).`, "combat");
    if (r.killed) {
      log.push(
        r.defender === player ? "Você foi derrotado..." : `${d} morreu.`,
        r.defender === player ? "death" : "good",
      );
    }
  }
}
