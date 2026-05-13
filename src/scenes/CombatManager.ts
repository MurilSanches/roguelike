import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { TILE_SIZE } from "../config/phaserConfig";
import type { Actor } from "../entities/Actor";
import { Enemy, type EnemyKind } from "../entities/Enemy";

const BONE_KINDS = new Set<EnemyKind>(["skeleton","skeleton_triple","skeleton_reaper","lich","ghost","ghost_king","necromancer","undead_berserker"]);
const METAL_KINDS = new Set<EnemyKind>(["orc_king","goblin_king","troll_king","thor","viking","valkyrie","midgard_serpente","loki"]);
import {
  ARMOR_KINDS, BOOTS_KINDS, HELMET_KINDS, helmetCritReduction,
  isPotionKind, itemDisplayName, makeItem, MELEE_KINDS,
  rollPotionQuantity, TIER_TINT,
  type Item, type ItemKind,
} from "../entities/Item";
import { rollLoot, rollRelicLoot, rollShadowItemLoot, rollTier } from "../entities/loot";
import type { Player } from "../entities/Player";
import { addXp, type PlayerProgress } from "../entities/PlayerProgress";
import { resolveAttack, type AttackResult } from "../systems/CombatSystem";
import { BOSS_CYCLE_KINDS } from "../entities/spawnBoss";
import type { MessageLog } from "../ui/MessageLog";
import type { SoundSystem } from "../audio/SoundSystem";
import type { Rng } from "../utils/rng";
import {
  BLESSING_ARCANE_MULT,
  CADENCE_ATK_BONUS, CADENCE_RHYTHM_TURNS,
  ELITE_EXPLOSION_DMG,
  ENEMY_CRIT_BONUS_MULT, ENEMY_CRIT_CHANCE,
  IAIJUTSU_DAMAGE_MULT, KILL_ZOOM_MS, KILL_ZOOM_SCALE, MELEE_HIT_TINT_MS,
  PLAYER_CRIT_BONUS_MULT, SHAKE_BOSS_INT, SHAKE_BOSS_MS, SHAKE_INT, SHAKE_MS,
} from "../config/gameConstants";
import { ITEM_TEX_MAP } from "./texMaps";
import type { BuffSystem } from "./BuffSystem";
import { addLifetimeKill, saveMeta, type MetaData } from "../systems/MetaProgress";
import type { CharacterAnimator } from "./CharacterAnimator";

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
  meta:         MetaData;
  addItem:      (item: Item) => void;
  spawnParticles: (wx: number, wy: number, color: number, count: number, life: number) => void;
  spawnDamageNumber?: (wx: number, wy: number, damage: number, isCrit: boolean) => void;
  revealExit:   () => void;
  addCorpse:    (x: number, y: number, kind: EnemyKind) => void;
  animator?:    CharacterAnimator;
  getMantoFirstAttack: () => boolean;
  consumeMantoFirstAttack: () => void;
  getConcentrationCrit?: () => boolean;
  getBackstabTarget?: (target: Enemy) => boolean;
  getIaidoReady?: () => boolean;
  consumeIaido?: () => void;
  getComboMultiplier?: () => number;
  isWall?: (x: number, y: number) => boolean;
  scheduleGameOver?: () => void;
  onKill?: (info: { isElite: boolean; isRanged: boolean; isShadow: boolean }) => void;
  onPlayerDamaged?: () => void;
  onLichDeath?: () => boolean;
}

export class CombatManager {
  private lastBardoAttackTurn = -999;
  private cadenceBonusReady   = false;
  private lastAttackWasProjectile = false;
  private lastHitWasCrit = false;

  constructor(
    private scene: Phaser.Scene,
    private ctx: CombatManagerContext,
  ) {}

  performAttack(attacker: Actor, defender: Actor, opts: { isProjectile?: boolean } = {}): void {
    this.lastAttackWasProjectile = opts.isProjectile ?? false;
    this.lastHitWasCrit = false;
    const { player, sounds, enemyGOs, playerGO, spawnParticles, log, animator } = this.ctx;
    if (defender instanceof Enemy && defender.invulnerableFor > 0) {
      log.push(`${defender.label} está invulnerável!`, "info");
      return;
    }
    // I-frames: player rolling is invulnerable
    if (defender === player && player.rollInvulnerableFor > 0) {
      log.push("Roll! Esquivou!", "good");
      return;
    }
    // Elite Blindado: immune to projectile attacks
    if (opts.isProjectile && defender instanceof Enemy && defender.eliteModifier === "blindado") {
      log.push(`${defender.label} ELITE é imune a projéteis!`, "info");
      return;
    }
    if (attacker === player) sounds.playSwing();
    const result = resolveAttack(attacker, defender);
    if (defender === player && attacker !== player) {
      this.applyEnemyCrit(result);
      this.applyTempShield(result);
    }
    if (attacker === player && defender !== player) {
      this.applyRecoveryBonus(result, defender as Enemy);
      this.applyPlayerCrit(result);
      this.applyMantoFirstAttack(result, defender as Enemy);
      this.applyBackstab(result, defender as Enemy);
      this.applyIaijutsu(result, defender as Enemy);
      this.applyComboBonus(result, defender as Enemy);
      this.applyCadenceBonus(result, defender as Enemy);
      if (opts.isProjectile && this.ctx.progress.floorBlessing === "arcane" && result.dealt > 0) {
        result.dealt = Math.ceil(result.dealt * BLESSING_ARCANE_MULT);
      }
    }
    this.logAttack(result);

    if (result.dealt > 0) {
      if (defender instanceof Enemy) {
        if (BONE_KINDS.has(defender.kind))       sounds.playHitBone();
        else if (METAL_KINDS.has(defender.kind)) sounds.playHitMetal();
        else                                      sounds.playHitFlesh();
      } else {
        sounds.playHit();
      }
      if (defender === player) this.ctx.onPlayerDamaged?.();
      const atkGO = attacker === player ? playerGO : enemyGOs.get(attacker as Enemy);
      if (atkGO) animator?.playAttack(atkGO);
      // Hit feedback: shake + damage number when player hits enemy
      if (attacker === player && defender !== player) {
        this.scene.cameras.main.shake(100, 0.0025);
        const defEnemy = defender as Enemy;
        const wx = defEnemy.gridPos.x * TILE_SIZE + TILE_SIZE / 2;
        const wy = defEnemy.gridPos.y * TILE_SIZE;
        this.ctx.spawnDamageNumber?.(wx, wy, result.dealt, this.lastHitWasCrit);
        if (!opts.isProjectile) {
          const kdx = Math.sign(defEnemy.gridPos.x - player.gridPos.x);
          const kdy = Math.sign(defEnemy.gridPos.y - player.gridPos.y);
          if (kdx !== 0 || kdy !== 0) {
            defEnemy.renderPos.x += kdx * 0.5;
            defEnemy.renderPos.y += kdy * 0.5;
            const wallX = defEnemy.gridPos.x + kdx;
            const wallY = defEnemy.gridPos.y + kdy;
            if (this.ctx.isWall?.(wallX, wallY)) {
              defEnemy.staggerFor = 0.4;
              const go = enemyGOs.get(defEnemy);
              if (go) {
                go.setTint(0xffffff);
                this.scene.time.delayedCall(150, () => {
                  if (!go.active) return;
                  if (defEnemy.elite) go.setTint(0xFFD700);
                  else go.clearTint();
                });
              }
            }
          }
        }
      }
      if (defender === player) {
        const isBoss = BOSS_CYCLE_KINDS.has((attacker as Enemy).kind) || (attacker as Enemy).isShadow;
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
        // Escudo de Espinhos: reflect 1 damage to melee attacker
        this.applyThornReflect(attacker as Enemy);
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

    // Elite Espinhoso: reflect 1 melee damage back to the player
    if (attacker === player && !opts.isProjectile &&
        defender instanceof Enemy && defender.eliteModifier === "espinhoso" && result.dealt > 0) {
      player.stats.hp = Math.max(0, player.stats.hp - 1);
      this.ctx.progress.hp = player.stats.hp;
      this.ctx.onPlayerDamaged?.();
      log.push("Elite Espinhoso reflete 1 dano!", "death");
      if (player.stats.hp <= 0) {
        sounds.playPlayerDeath();
        this.ctx.scheduleGameOver?.();
      }
    }

    // Amuleto da Ressurreicao: save from death once per run
    if (result.killed && defender === player) {
      this.applyResurrection(result);
    }

    if (result.killed && defender !== player) {
      this.killEnemy(defender as Enemy);
    } else if (result.killed) {
      sounds.playPlayerDeath();
    }

    const defGO = defender === player ? playerGO : enemyGOs.get(defender as Enemy);
    if (defGO && result.dealt > 0) {
      animator?.playHurt(defGO);
      if (attacker === player && !opts.isProjectile && defender instanceof Enemy) {
        defGO.setTint(0xff4444);
        this.scene.time.delayedCall(MELEE_HIT_TINT_MS, () => {
          if (!defGO.active) return;
          if ((defender as Enemy).elite) {
            defGO.setTint(0xFFD700);
          } else {
            defGO.clearTint();
          }
        });
      }
    }
  }

  killEnemy(enemy: Enemy): void {
    const { enemies, progress, player, log, sounds, lootRng, depth, enemyGOs, spawnParticles, revealExit, animator } = this.ctx;
    if (!enemies.includes(enemy)) return;
    // Jiangshi: undying — revive once on death
    if (enemy.kind === "jiangshi" && !enemy.usedUndying) {
      enemy.usedUndying = true;
      enemy.stats.hp = 20;
      enemy.invulnerableFor = 1.5;
      log.push("O Jiangshi recusa a morte! Imortalidade por 1.5s!", "death");
      return;
    }
    // Lich: phylactery blocks death
    if (enemy.kind === "lich" && this.ctx.onLichDeath?.()) {
      enemy.stats.hp = 30;
      enemy.invulnerableFor = 2;
      return;
    }
    // Fenghuang: resurrect once at 50% HP
    if (enemy.kind === "fenghuang" && enemy.phase === 1) {
      enemy.phase = 2;
      enemy.stats.hp = Math.ceil(enemy.stats.maxHp / 2);
      log.push("O Fenghuang renasce das chamas!", "death");
      return;
    }
    progress.kills += 1;
    this.ctx.onKill?.({ isElite: enemy.elite ?? false, isRanged: this.lastAttackWasProjectile, isShadow: enemy.isShadow ?? false });
    const goldMult = (enemy.elite ? 2 : 1) * enemy.goldMultiplier;
    progress.gold  += Math.ceil(enemy.xpValue / 2 * progress.goldMult * goldMult);
    addLifetimeKill(this.ctx.meta);
    saveMeta(this.ctx.meta);
    // Amuleto de Sangue: restore 1 HP on kill
    if (progress.relics.includes("relic_blood_amulet") && player.stats.hp < player.stats.maxHp) {
      player.stats.hp = Math.min(player.stats.hp + 1, player.stats.maxHp);
      progress.hp = player.stats.hp;
    }
    if (progress.classId === "bardo") {
      const ext = 1;
      const { buff } = this.ctx;
      if (buff.buffTurns > 0)    buff.buffTurns    += ext;
      if (buff.defBuffTurns > 0) buff.defBuffTurns += ext;
    }
    const xpMult = enemy.elite ? 1.5 : 1;
    const lvResult = addXp(progress, Math.round(enemy.xpValue * progress.xpMult * xpMult));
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
      enemy.particleColor, 14, 400,
    );
    const go = enemyGOs.get(enemy);
    if (go) {
      enemyGOs.delete(enemy);
      if (animator) {
        animator.playDeath(go, () => go.destroy());
      } else {
        this.scene.tweens.add({ targets: go, alpha: 0, duration: 200, onComplete: () => go.destroy() });
      }
    }
    const cam = this.scene.cameras.main;
    const baseZoom = cam.zoom;
    this.scene.tweens.add({
      targets: cam,
      zoom: baseZoom * KILL_ZOOM_SCALE,
      duration: KILL_ZOOM_MS / 2,
      yoyo: true,
      ease: "Quad.easeOut",
      onComplete: () => { cam.zoom = baseZoom; },
    });
    sounds.playDeath();
    if (enemy.eliteModifier === "explosivo") this.resolveEliteExplosion(enemy);

    // Blood portal mini-boss: guaranteed relic
    if (enemy.isBloodPortalBoss) {
      log.push("Portal de Sangue derrotado! Relíquia garantida!", "good");
      const bpRelic = rollRelicLoot(lootRng) ?? rollRelicLoot(lootRng);
      if (bpRelic) this.spawnLootDrop(enemy.gridPos.x, enemy.gridPos.y, bpRelic);
    }

    // Shadow boss: extra rewards + no exit reveal (shadow doesn't guard exit)
    if (enemy.isShadow) {
      log.push("Sombra derrotada! Recompensa especial!", "good");
      progress.gold += Math.ceil(enemy.xpValue * 3 * progress.goldMult);
      const relicDrop = rollRelicLoot(lootRng) ?? rollRelicLoot(lootRng); // guaranteed relic
      if (relicDrop) this.spawnLootDrop(enemy.gridPos.x, enemy.gridPos.y - 1, relicDrop);
      const itemDrop = rollShadowItemLoot(lootRng);
      this.spawnLootDrop(enemy.gridPos.x, enemy.gridPos.y + 1, itemDrop, rollTier(depth + 4, lootRng));
    }

    if (BOSS_CYCLE_KINDS.has(enemy.kind) && !enemy.isShadow) {
      if (!progress.defeatedBossDepths.includes(depth)) {
        progress.defeatedBossDepths.push(depth);
      }
      if (!progress.defeatedBossKinds.includes(enemy.kind)) {
        progress.defeatedBossKinds.push(enemy.kind);
      }
      revealExit();
      const relicDrop = rollRelicLoot(lootRng);
      if (relicDrop) {
        this.spawnLootDrop(enemy.gridPos.x, enemy.gridPos.y + 1, relicDrop);
      }
    }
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

  resolvePixiuSteal(): void {
    const { progress, log } = this.ctx;
    type ConsumableKey = "potions" | "potionsFury" | "potionsTank" | "potionsShield" | "potionsAgility" | "arrowsFire" | "arrowsPoison";
    const keys: ConsumableKey[] = ["potions", "potionsFury", "potionsTank", "potionsShield", "potionsAgility", "arrowsFire", "arrowsPoison"];
    const available = keys.filter(k => progress[k] > 0);
    if (available.length === 0) return;
    const idx = Math.floor(this.ctx.lootRng.next() * available.length);
    const key = available[idx];
    progress[key] -= 1;
    log.push(`O Pixiu roubou um consumível!`, "death");
  }

  private applyRecoveryBonus(result: AttackResult, defender: Enemy): void {
    if (defender.recoveryCooldown <= 0 || result.dealt <= 0) return;
    const bonus = Math.max(1, Math.floor(result.dealt * 0.25));
    defender.stats.hp = Math.max(0, defender.stats.hp - bonus);
    result.dealt += bonus;
    result.defenderHpAfter = defender.stats.hp;
    result.killed = defender.stats.hp <= 0;
    this.ctx.log.push("Ataque em recuperação! +25% dano.", "good");
  }

  private applyMantoFirstAttack(result: AttackResult, defender: Enemy): void {
    const { progress, log, getMantoFirstAttack, consumeMantoFirstAttack } = this.ctx;
    if (!progress.relics.includes("relic_assassin_cloak")) return;
    if (!getMantoFirstAttack()) return;
    if (result.dealt <= 0) return;
    const bonus = result.dealt;
    defender.stats.hp = Math.max(0, defender.stats.hp - bonus);
    result.dealt += bonus;
    result.defenderHpAfter = defender.stats.hp;
    result.killed = defender.stats.hp <= 0;
    consumeMantoFirstAttack();
    log.push("Manto do Assassino: dano duplo!", "good");
  }

  private applyThornReflect(attacker: Enemy): void {
    const { progress, log } = this.ctx;
    if (!progress.relics.includes("relic_thorn_shield")) return;
    attacker.stats.hp = Math.max(0, attacker.stats.hp - 1);
    if (attacker.stats.hp <= 0) this.killEnemy(attacker);
    else log.push("Espinhos refletem 1 dano!", "good");
  }

  private applyResurrection(result: AttackResult): void {
    const { progress, player, log, sounds } = this.ctx;
    const idx = progress.relics.indexOf("relic_resurrection_amulet");
    if (idx === -1) return;
    player.stats.hp = 1;
    progress.hp = 1;
    result.defenderHpAfter = 1;
    result.killed = false;
    progress.relics.splice(idx, 1);
    log.push("Amuleto da Ressurreicao! Sobreviveu com 1 HP! O amuleto se desfez.", "good");
    sounds.playLevelUp();
  }

  private applyPlayerCrit(result: AttackResult): void {
    const { progress, lootRng, log, getConcentrationCrit } = this.ctx;

    // Concentração: guaranteed crit takes priority
    if (getConcentrationCrit?.()) {
      if (result.dealt <= 0) return;
      const extra = Math.max(1, Math.floor(result.dealt * PLAYER_CRIT_BONUS_MULT));
      const defender = result.defender as Enemy;
      defender.stats.hp = Math.max(0, defender.stats.hp - extra);
      result.dealt += extra;
      result.defenderHpAfter = defender.stats.hp;
      result.killed = defender.stats.hp <= 0;
      this.lastHitWasCrit = true;
      log.push("Concentração: golpe crítico garantido!", "good");
      return;
    }

    const critChance = progress.classId === "samurai" ? 0.20 : 0;
    if (critChance <= 0 || lootRng.next() >= critChance) return;
    if (result.dealt <= 0) return;
    const extra = Math.max(1, Math.floor(result.dealt * PLAYER_CRIT_BONUS_MULT));
    const defender = result.defender as Enemy;
    defender.stats.hp = Math.max(0, defender.stats.hp - extra);
    result.dealt += extra;
    result.defenderHpAfter = defender.stats.hp;
    result.killed = defender.stats.hp <= 0;
    this.lastHitWasCrit = true;
    log.push("Golpe crítico!", "good");
  }

  private applyBackstab(result: AttackResult, defender: Enemy): void {
    const { log, getBackstabTarget } = this.ctx;
    if (!getBackstabTarget?.(defender)) return;
    if (result.dealt <= 0) return;
    const bonus = result.dealt * 2; // triple total damage
    defender.stats.hp = Math.max(0, defender.stats.hp - bonus);
    result.dealt += bonus;
    result.defenderHpAfter = defender.stats.hp;
    result.killed = defender.stats.hp <= 0;
    log.push("Facada nas Costas! Dano triplo!", "good");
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
    const a = r.attacker === player ? "Você" : (r.attacker as Enemy).label;
    const d = r.defender === player ? "você" : (r.defender as Enemy).label;
    log.push(`${a} atinge ${d} (${r.dealt}).`, "combat");
    if (r.killed) {
      log.push(
        r.defender === player ? "Você foi derrotado..." : `${d} morreu.`,
        r.defender === player ? "death" : "good",
      );
    }
  }

  private applyIaijutsu(result: AttackResult, defender: Enemy): void {
    const { progress, log, getIaidoReady, consumeIaido } = this.ctx;
    if (progress.classId !== "samurai") return;
    if (!getIaidoReady?.()) return;
    if (result.dealt <= 0) return;
    const bonus = Math.floor(result.dealt * (IAIJUTSU_DAMAGE_MULT - 1));
    defender.stats.hp = Math.max(0, defender.stats.hp - bonus);
    result.dealt += bonus;
    result.defenderHpAfter = defender.stats.hp;
    result.killed = defender.stats.hp <= 0;
    consumeIaido?.();
    log.push("Iaijutsu! Primeiro golpe — dano duplo!", "good");
  }

  private applyComboBonus(result: AttackResult, defender: Enemy): void {
    const { progress, log, getComboMultiplier } = this.ctx;
    if (progress.classId !== "mago") return;
    const mult = getComboMultiplier?.() ?? 1;
    if (mult <= 1) return;
    if (result.dealt <= 0) return;
    const bonus = Math.floor(result.dealt * (mult - 1));
    defender.stats.hp = Math.max(0, defender.stats.hp - bonus);
    result.dealt += bonus;
    result.defenderHpAfter = defender.stats.hp;
    result.killed = defender.stats.hp <= 0;
    log.push(`Combo ×${mult.toFixed(2)}! +${bonus} dano arcano.`, "good");
  }

  private applyCadenceBonus(result: AttackResult, defender: Enemy): void {
    const { progress, log } = this.ctx;
    if (progress.classId !== "bardo") return;
    if (this.cadenceBonusReady) {
      this.cadenceBonusReady = false;
      if (result.dealt > 0) {
        defender.stats.hp = Math.max(0, defender.stats.hp - CADENCE_ATK_BONUS);
        result.dealt += CADENCE_ATK_BONUS;
        result.defenderHpAfter = defender.stats.hp;
        result.killed = defender.stats.hp <= 0;
        log.push(`Cadência! +${CADENCE_ATK_BONUS} dano no ritmo.`, "good");
      }
    }
    const interval = progress.turns - this.lastBardoAttackTurn;
    this.lastBardoAttackTurn = progress.turns;
    if (this.lastBardoAttackTurn >= 0 && Math.abs(interval - CADENCE_RHYTHM_TURNS) <= 1) {
      this.cadenceBonusReady = true;
      log.push("Cadência em ritmo! Próximo ataque +3.", "info");
    }
  }

  private resolveEliteExplosion(enemy: Enemy): void {
    const { enemies, player, log, sounds, spawnParticles } = this.ctx;
    const { x, y } = enemy.gridPos;
    log.push(`Elite ${enemy.label} EXPLODE!`, "death");
    spawnParticles(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 0xFF4500, 20, 500);
    if (Math.abs(player.gridPos.x - x) <= 1 && Math.abs(player.gridPos.y - y) <= 1) {
      player.stats.hp = Math.max(0, player.stats.hp - ELITE_EXPLOSION_DMG);
      this.ctx.progress.hp = player.stats.hp;
      log.push(`Explosão causa ${ELITE_EXPLOSION_DMG} dano a você!`, "death");
      spawnParticles(
        player.gridPos.x * TILE_SIZE + TILE_SIZE / 2,
        player.gridPos.y * TILE_SIZE + TILE_SIZE / 2,
        0xFF0000, 8, 350,
      );
      if (player.stats.hp <= 0) {
        sounds.playPlayerDeath();
        this.ctx.scheduleGameOver?.();
      }
    }
    for (const e of enemies) {
      if (e === enemy || e.isDead) continue;
      if (Math.abs(e.gridPos.x - x) <= 1 && Math.abs(e.gridPos.y - y) <= 1) {
        e.stats.hp = Math.max(0, e.stats.hp - ELITE_EXPLOSION_DMG);
        if (e.isDead) this.killEnemy(e);
      }
    }
  }
}
