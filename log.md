# Log do Vault

> Append-only. Nunca deletar entradas. Novas entradas sempre no topo.

## [2026-05-13] ingest | Tier 2 #14+#15 — Barra de invulnerabilidade de boss: rect azul (88ccff) abaixo da boss bar, drena com invulnerableFor/max; bug fix: invulnerableFor agora decrementa per-frame (não preso atrás do cooldown check); ghost_king override mantido

## [2026-05-13] ingest | Tier 2 #18 — Knockback + Stagger: melee hit empurra renderPos 0.5 tile; colisão com parede = staggerFor 0.4s (flash branco + pula ação); Enemy.staggerFor, CombatManager.isWall, EnemyAI decrementar por frame

## [2026-05-13] ingest | #16 completo — som variado por tipo: playHitFlesh/Metal/Bone (osso=skeleton/lich/ghost, metal=orc_king/thor/viking, carne=resto)

## [2026-05-13] ingest | Tier 1 completo — #20 i-frames roll (0.25s invulnerável + flash), #16/#54 hit feedback (shake+número proporcional+crit amarelo), #36 hotbar poções teclas 1-4 + HUD, #33 input jitter quando cooldown ativo, #49 splash de ícone ao pegar item, #72 garantia ≥1 elemento por sala

## [2026-05-13] manutencao | #71 — roll sem cooldown de movimento: após roll bem-sucedido, player.cooldown=0 em GameScene.ts

## [2026-05-13] manutencao | #35+#73 — arco com mouse direito, movimento livre
- BowSystem: remove keyEsc/keyF/keyEnter do contexto; remove aimCursorKeys; adiciona handleMouseAim() (worldX/Y → grid, left click atira)
- GameScene: mouse direito segurado = aim mode; WASD livre durante mira (não mais bloqueado pelo else branch); ESC ainda cancela mira
> Prefixo: `## [YYYY-MM-DD] tipo | descrição`
> Tipos: `ingest`, `query`, `lint`, `decisao`, `manutencao`

## [2026-05-13] manutencao | Refactor 10+11+13 — calcEndlessScore, split GameScene, headers Phaser cenas
Refactor 10: calcEndlessScore agora inclui floorBonus (depth*10) — kills=0 retorna >0. Testes atualizados.
Refactor 11: GameScene (1348→1210 linhas) extraiu CompanionSystem.ts, AchievementTracker.ts, EndlessManager.ts.
Refactor 13: VictoryScene.ts e AchievementsScene.ts receberam header "Cena Phaser — cobertura por playtest manual."
581/581 testes passando. typecheck limpo.

## [2026-05-13] manutencao | Refactor 12 — sprites nórdicos reais substituem tiles programáticos
8 strips copiados de src/icons para src/assets/sprites/nordic/: VeteranSwordsman (viking), ResoluteAngel (valkyrie), IceGolem (ice_jotun), DismemberedCrawler (undead_berserker), GoblinWolfRider (fenrir_wolf), AdultGreenDragon (midgard_serpente), DivinePlanetar (thor), VileWitch (loki). spriteRegistry.ts atualizado com imports e strip defs. typecheck OK.

## [2026-05-13] manutencao | P2 fix-review: teste unlockedCount fortalecido para 20 conquistas (múltiplas chamadas), 580 testes passando

## [2026-05-13] manutencao | Design 5-7 — JSDoc em decideHealer (cooldown=caller), startDelay em PendingAttack documenta double_breath -0.35s hack, isShadow documentado em DragonAIContext e LichAIContext

## [2026-05-13] manutencao | Design 4 — JSDoc em checkAchievements documenta mutação de data.unlocked/classesWon e obrigação de persistir após a chamada

## [2026-05-13] manutencao | Bug 3 — removido `isCloneSource: true` de LOKI_CONFIG (EnemyConfig.ts:331); Loki usa `resolveSpawnLokiClones` próprio, flag genérico era falso positivo

## [2026-05-13] manutencao | Bug 2 — all_bosses dedup: defeatedBossDepths→defeatedBossKinds em AchievementCheckInput; Set.size>=12 na condition; novo campo defeatedBossKinds em PlayerProgress; CombatManager popula por kind único; 2 testes novos (580 total, 0 erros typecheck)

## [2026-05-13] manutencao | Bug 1: extractEssence("ranged") agora desconta ATK de stats ao destruir arco + teste adicionado

## [2026-05-13] manutencao | refactor Fase F — split FloorBuilder.ts em 3 arquivos: FloorRoomAssigner.ts (assign rooms), FloorSpawner.ts (spawn entities), FloorBuilder.ts (orquestra + render Phaser). 577 testes passando, typecheck limpo.

## [2026-05-13] manutencao | Co-localização de configs: lootChance+lootPool co-localizados em EnemyConfig (loot.ts -50 linhas); CompanionConfig.ts + NPCConfig.ts criados; SHOP_PRICES movido para Item.ts; Companion.ts + NPC.ts re-exportam de seus Config; 577 testes passando

## [2026-05-12] manutencao | Fase E — Room Type Registry: src/config/roomRegistry.ts criado com ROOM_REGISTRY (16 tipos de sala, RoomCtx, RoomTypeEntry); FloorBuilder.ts refatorado — picking loop + populate loop substituem 16 blocos if/else individuais; 577 testes passando

## [2026-05-12] manutencao | Fase D — Boss Registry: BossRegistry.ts (BossKind, BossEntry, BOSS_REGISTRY, BOSS_CYCLE_ENTRIES); spawnBoss.ts usa registry em vez de 3 arrays paralelos (BOSS_CYCLE, HP_BASES, HP_MULTS, BOSS_DISPLAY_NAMES); 577 testes passando, typecheck limpo

## [2026-05-12] manutencao | Fase C — Split Enemy.ts: EnemyConfig.ts (tipos + 38 configs + ENEMY_CONFIGS registry ~230 linhas), Enemy.ts virou re-exports + classe (~90 linhas); 577 testes passando, typecheck limpo

## [2026-05-12] manutencao | Fase B — Split AISystem.ts (966 linhas → 6 arquivos): AIUtils, CaveAI, CatacombsAI, ChinaAI, NordicAI, index; AISystem.ts virou re-export shim; 577 testes passando

## [2026-05-12] manutencao | Fase A — co-localizar dados de inimigo: cooldownSec, recoverySec, displayScale, particleColor, label movidos para EnemyConfig/Enemy class; removidos ENEMY_RECOVERY_S, ENEMY_COOLDOWN_S, ENEMY_SCALE_MAP, ENEMY_PARTICLE_COLOR, ENEMY_LABEL de gameConstants.ts; 38 configs + 10 callers atualizados; 577 testes passando

## [2026-05-12] manutencao | adversarial review fixes — nordic AI wiring, RNG isolation, healer distance, code dedup

- EnemyAI: wire 7 nordic AI functions (viking/valkyrie/ice_jotun/fenrir_wolf/midgard_serpente/thor/loki) into decideAction(); add phase transitions for 3 nordic bosses; add nearbyWolves count for pack_howl
- BossActions: add 22 resolver functions for nordic enemy/boss actions (shield_bash, frenzy_strike, spear_throw, ice_slam, pack_howl, serpent_wave, poison_border, serpent_tail, serpent_coil, venom_storm, hammer_throw, lightning_strike, chain_lightning, summon_valkyries, storm_form, mjolnir_spin, spawn_loki_clones, loki_swap, control_hex, illusion_attack, chaos_field, true_form)
- GameScene: add eventRng stream (seed ^ depth * 0xC0FFEE37) — fix confusion curse and companion rescue to use eventRng instead of lootRng
- Companion: decideHealer now requires distance ≤ 2 to player before healing
- GameScene: extract buildAchievementInput() helper, remove duplicated achievement input construction
- gameConstants: add nordic boss phase cooldown constants and NK_*_CD resolver constants
- GameTypes: add nordic action kinds to PendingAttack.kind union
- CLAUDE.md: update boss cycle to 12-boss/60-floor

## [2026-05-12] ingest | Fase 29 — Conquistas e Desbloqueáveis
- AchievementSystem.ts (puro): 20 conquistas, checkAchievements(), loadAchievements()/saveAchievements(), localStorage roguelike_achievements
- AchievementsScene.ts: tela de conquistas com ★/☐, count X/20, acesso via [A] no Title
- GameHUD.showAchievement(): toast dourado 3s ao desbloquear conquista mid-run
- GameSceneData: runEliteKills/runShadowKills/runForgeUses/runPotionsUsed/runCompanionRescued persistem entre restarts de andar
- CombatManager.onKill: +isShadow no payload; GameScene rastreia elite/shadow kills
- BuffSystem.onPotionConsumed callback; PropsSystem.onForgeUsed callback
- triggerAchievementCheck() chamado em: kill, descend, rescue companion, game over; triggerVictoryAchievements() em vitória (depth 60)
- 33 suítes / 576 testes passando, typecheck limpo

## [2026-05-12] ingest | Fase 30 — Companion/Aliado Temporário
- CompanionState (kind/hp/maxHp/attack/kills/x/y/cooldown) em PlayerProgress.companion; persiste entre andares
- Companion.ts (puro): createCompanion, decideSquire, decideHealer, decideArcher, onCompanionKill (+1 ATK a cada 3 kills)
- 3 tipos: Escudeiro (melee 0.8s cd, 12 HP, 4 ATK), Curandeiro (heal 5s cd, +1 HP/tick), Arqueiro Aliado (ranged 1.0s cd, range 5, LOS)
- PropKind "captive_ally" — sala especial depth>=5, 30% chance por andar (sem companion ativo)
- FloorBuilder: captiveAllyRoomIdx + prop spawn; room excluída de inimigos e props normais
- GameScene: checkRescueCompanion() [E] ao lado da prop; tickCompanion() decide+executa ação a cada cooldown; doCompanionAttack() dano direto + onCompanionKill; killCompanion() (burn tile damage); spawnCompanionGO() tint por kind
- Render: lerp igual inimigos; visibilidade via FOV; descend() sincroniza progress.companion
- InventorySystem: getCompanion callback → buildInventoryLines passa companion; seção "Aliado" no [I]
- 32 suítes / 540 testes passando, typecheck limpo

## [2026-05-12] ingest | Fase 28 — Modo Endless: VictoryScene (depth 60), scaling HP×1.3^tier/ATK+2/boss cooldown-0.1s por 5 andares, score depth×kills×classMulti, leaderboard por classe em localStorage, HighScoresScene com abas Normal/Endless. 31 suítes / 517 testes.

## [2026-05-12] ingest | fase 26 — Eventos de Dungeon: FloorEvents puro (rollFloorEvents, bênção/maldição/altar/comerciante fugitivo/portal de sangue), wiring GameScene (altarMode, confusion check, darkness FOV, speed blessing, shield blessing, blood curse trap/fire, fleeting merchant actionsLeft, blood portal boss spawn, HUD floorBlessingLabel/floorCurseLabel, descend restore), 10 novos testes (500 total)

## [2026-05-12] ingest | fase 27 — Boss Shadows (Revanches)
- defeatedBossDepths: number[] em PlayerProgress; preenchido em CombatManager.killEnemy ao matar qualquer boss do BOSS_CYCLE
- spawnShadow() em spawnBoss.ts: spawna sombra do boss de depth-10 se ele foi derrotado; HP ×1.5, isShadow=true, posição offset
- BOSS_CYCLE_KINDS exportado de spawnBoss.ts — usado em CombatManager, EnemyAI, GameHUD
- Action kinds: shadow_teleport (Lich Shadow: blink instantâneo sem telegraph) + double_breath (Dragon Shadow: dois jatos em sequência)
- AISystem: LichAIContext.isShadow → usa shadow_teleport em fases 1+2; DragonAIContext.isShadow → usa double_breath
- EnemyAI: resolve shadow_teleport (teleportLich sem telegraph) + double_breath (dois PendingAttacks com elapsed=-0.35s no segundo); enemyCooldown ×0.8 para shadows
- FloorBuilder: chama spawnShadow, aplica tint roxo 0x9933ff
- CombatManager: shadow death → gold ×3 + relic garantida + item max-tier (rollShadowItemLoot); boss death → registra depth em defeatedBossDepths
- GameHUD: mostra "SOMBRA — [NOME]" na boss bar em roxo #aa55ff
- 490 testes passando, typecheck limpo

## [2026-05-12] ingest | fase 25 — Sistema de Crafting (Forja)
- Sala de Forja: prop "forge" (depth>=4, depth orange tile), FloorBuilder spawna em sala especial
- CraftingSystem.ts (puro, testado): upgrade de tier (20g, +ATK/DEF), combinar relíquias (5 combos fixos), extrair essência (sacrifica equip), aplicar essência (+1 ATK/DEF)
- essenceMelee/Ranged/Armor adicionados a PlayerProgress
- PropKind expandido com "forge"; TEX.FORGE; SPRITE_REGISTRY; PROP_TEX_MAP
- PropsSystem: forgeMode + menu hierárquico 3 níveis (main/upgrade/essence/extract/apply); key4 no contexto
- OverlayManager: drawForge(); GameScene: wire forgeMode em anyOverlayOpen + update loop
- 480 testes passando, typecheck limpo

## [2026-05-12] ingest | fase 24 — Bioma Nórdico
- Ciclo de tema: 15→20 andares (cave 1-5, catacombs 6-10, china 11-15, nordic 16-20)
- Ciclo de boss: 9→12 bosses em super-ciclo de 60 andares; MidgardSerpente(20), Thor(40), Loki(60) novos
- 5 novos inimigos: Viking (frenzy+shield_bash), Valkyrie (voa+spear_throw), IceJotun (ice_slam AoE), UndeadBerserker (immuneToProjectiles), FenrirWolf (pack_howl)
- 3 novos bosses: MidgardSerpente (serpent_wave+poison_border+venom_storm), Thor (hammer+lightning+storm_form), Loki (clones+swap+control_hex+chaos_field)
- Tema Nordic: cores azul-gelo, ambientFreqs graves, nome "Terras Nórdicas"
- Texturas programáticas para todos os 8 novos sprites (substituíveis por assets futuros)
- 459 testes passando, typecheck limpo

## [2026-05-12] ingest | fase 20 — ícones e UI polish (20.2, 20.3, 20.4)
- 20.2: ClassSelectScene — ícones de arma/classe ao lado de cada nome na lista (dim quando não selecionado, full alpha quando selecionado)
- 20.3: UpgradeShopScene — UNLOCK_ICON_TEX + unlockIconGOs; unlocks agora têm ícones (chain/bow/gem/dagger/relic/portal)
- 20.4: já implementado (InventorySystem.updateTooltip + InventoryTooltip, 1s hover)
- 20.1: items já usavam IconSet; props mantidos como tiles programáticos (sem pasta icons/ presente)
- 447 testes passando, typecheck limpo

## [2026-05-11] manutencao | Rampage OrcKing: repete no turno seguinte (rampageTurns flag). 1º hit → cd=0 + rampageTurns=1; 2º hit → cd=OK_RAMPAGE_CD + rampageTurns=0. 447 testes.

## [2026-05-11] ingest | Fase 6 — Save System: SaveSystem.ts (saveRun/loadRun/deleteSave/hasSave em localStorage), descend() salva automaticamente, endGame() deleta save, TitleScene mostra [R] Retomar com andar salvo, ClassSelectScene pula seleção ao continuar. 447 testes passando.

## [2026-05-11] ingest | Fase 5 — Meta Mechanics: 6 unlocks booleanos (UnlockId), seção Mecânicas em UpgradeShopScene, relic shop (80g) em Shop.ts, portal early (depth 5) em FloorBuilder, wiring em GameScene. 447 testes passando.

## [2026-05-07] ingest | Fase 4 — Quest Agency: 5 novos tipos (no_damage, speed_floor, weapon_only, pacifist_room, elite_hunt), 7 funções notify em QuestSystem, wiring em GameScene/CombatManager/EffectsSystem/PlayerActionSystem, NPCs atualizados, 57 novos testes (440 total)

## [2026-05-07] ingest | Fase 3 — Class Identity: 6 mecânicas únicas por classe implementadas

## [2026-05-07] manutencao | fase 2B boss difficulty — 5 prioridades implementadas

- P1 (broken mechanics): stun/fear/rigidity/stiffness enforçados em PlayerActionSystem; soul_drain/soul_rip curam o atacante (healAttackerFlat); wraithCharged faz haunt bater 2x; dragon fire trail cria burning tiles ao mover na fase 2+; phylactery real (prop visual, player pisa pra destruir, bloqueia morte do Lich); Jiangshi Undying (revive 1x com 20HP)
- P2 (phase transitions): todos os bosses ganham invulnerableFor=0.8s + specialCooldown=0 + partículas ao transicionar fase
- P3 (phylactery mecânica): CombatManager intercepta morte do Lich se phylactery ativa → revive com 30HP+invuln 2s
- P4 (telegraph visual): cores por urgência — amarelo ≥1.4s, laranja ≥0.75s, vermelho <0.75s
- P5 (scripted combos): adiado — complexidade alta, não mudou nesta sessão
- BuffSystem: actionCooldown multiplica ×2 quando rigid/stiff; tickDefDebuff movido para tick(dt)
- 423 testes passando, typecheck limpo

## [2026-05-07] manutencao | Phase 2B — Boss Overhaul: testes corrigidos (423 pass, 0 fail)

Atualizados 18 testes em `AISystem.test.ts` para refletir lógica 3 fases dos bosses: Lich usa soul_rip/death_coil em vez de summon/aoe na fase 2; GoblinKing usa rock_throw/double_strike/mine_field; OrcKing usa hurl_boulder; TrollKing usa radial/earthquake/tree_smash; Dragon usa claw_rake adjacente. Distâncias dos cenários de teste ajustadas onde necessário para cobrir bone_barrier/summon/curse/death_coil.

## [2026-05-07] manutencao | perf: 5 otimizações de CPU no loop principal — drawTelegraphs early exit, setVisible dirty check, minimap movido para recomputeFov, drawMapOverlay uma vez ao abrir mapa, getTheme cacheado por andar

## [2026-05-07] ingest | Fase 2.1-2.4 — Enemy Behavioral Uniqueness

- 7 novos Action kinds: dash_attack, knockback_slam, ground_stomp, bone_spear, wail, suppression, curse_hex
- 6 novos tile builders em AttackPatterns.ts
- 6 novos decide functions: decideGoblinBehavior, decideOrc, decideTroll, decideSkeleton, decideArcher, decideGhostBehavior
- decideNecromancer atualizado: curse_hex dist≤4 alternando com revive
- EnemyAI: switch cases para goblin/orc/troll/skeleton/archer/ghost; resolvers para todos novos actions
- EffectsSystem: resolvers para dash_attack (move+hit), knockback_slam (hit+push), suppression (hit+slow), wail (only slow)
- GameScene: applyPlayerKnockback implementado
- 423 testes passando

## [2026-05-07] ingest | Fase 1.6 — Salas Especiais: Elite Room (depth>=5, 1 elite+1 normal, +50% gold) e Density Room (depth>=8, max inimigos, item garantido). Enemy.goldMultiplier, spawnEliteRoom/spawnDensityRoom, FloorBuilder pick/skip, MapRenderer marcadores laranja/roxo no mapa. 398 testes.

## [2026-05-07] ingest | Fase 1.5 — Anti-Correria

- **1.5.1 Room Lock**: `GameScene.finishPlayerTurn` bloqueia saída se inimigos vivos na mesma sala. Tint vermelho no exit tile enquanto bloqueado via `updateExitTint()`.
- **1.5.2 Enemy Spread**: `AIContext.allyPositions` adicionado. `decideGoblin` desvia de tiles com aliados; `EnemyAI` passa posições de aliados no contexto.
- **1.5.3 Spawn Rebalancing**: densidade por tier (0-2/1-3/1-4/2-5), mix de 2 tipos quando ≥3 inimigos, ATK scaling +10%/tier, DEF flat +tier×0.5, elite chance escala 8%+2%/5floors cap 25%. Mesma lógica aplicada em `FloorBuilder`.
- **1.5.4 Economy Fix**: preço shop cap `1 + min(tier,4)×0.35`, stack chance 45%→20% max 2. `potionHealAmount(depth)`: depth<8=8HP, depth 8-14=14HP, depth≥15=22HP. `MAX_POTIONS=5` cap no pickup.
- Testes: 391 passando (8 novos em spawnEnemies.test.ts + eliteChanceForDepth).

## [2026-05-07] manutencao | Fase 1.3 + 1.4 — telegraph 0.6→0.75s; shake +20%; melee hit tint 0xff4444 por 150ms; kill zoom 1.0→1.05→1.0 em 200ms

## [2026-05-07] manutencao | Fase 1.2 — Enemy Recovery State: campo recoveryCooldown em Enemy, ENEMY_RECOVERY_S em gameConstants, EffectsSystem seta recovery após ataque resolver, EnemyAI decrementa/tinta cinza/skip ação, CombatManager +25% dano em recuperação

---

## [2026-05-07] manutencao | CLAUDE.md atualizado + Fase 1.1 Combat Rhythm

- **`CLAUDE.md`**: reescrito — contagem de testes (195→383), ciclo de 9 bosses, `PLAYER_TURN_COOLDOWN` 0.22s, tabela de sistemas Phaser e pure layer, `ClassSelectScene`/`UpgradeShopScene` no fluxo, regra de atualizar `log.md` por mudança
- **`src/entities/Player.ts`**: `PLAYER_TURN_COOLDOWN` 0.12→0.22s
- **`src/scenes/PlayerActionSystem.ts`**: `meleeAttackLock = 0`; `tick(dt)` decrementa; ataque bloqueado quando `meleeAttackLock > 0`; seta 0.30s após melee; constante `MELEE_ATTACK_LOCK_S = 0.30`
- **`src/scenes/GameScene.ts`**: `this.playerAction.tick(dt)` chamado no update
- Testes: 383/383 passando, zero erros de typecheck

## [2026-05-07] ingest | Fase 23.5 — NPCs Interativos, Missões e Portal

- **`src/assets/sprites/npcs/`**: 25 sprites PNG dos NPCs (medievais + elementais) copiados do pack Lively_NPCs_v3.0
- **`src/config/texKeys.ts`**: 25 chaves NPC (`NPC_MERCHANT`…`NPC_METAL_BLADEKEEPER`), portal (`PORTAL`), 5 itens de missão (`QUEST_CROWN`…`QUEST_COMPASS`)
- **`src/config/spriteRegistry.ts`**: tipo `SingleDef` + 25 entradas NPC; 5 entradas quest (ícones); portal programático (tile roxo)
- **`src/scenes/BootScene.ts`**: carrega `single` PNGs no preload; bake no create (`case "single"`)
- **`src/entities/NPC.ts`**: `NpcKind` (25 tipos), `NPC_DISPLAY_NAME`, `NPC_COLOR`, pools por profundidade, `pickNpcKind()`
- **`src/entities/Quest.ts`**: `Quest`, `makeKillQuest`, `makeReachQuest`, `makeCollectGoldQuest`
- **`src/systems/QuestSystem.ts`**: `canAcceptQuest`, `notifyKill`, `notifyDepth`, `notifyGold`, `claimReward`, `activeQuests`, `pendingRewardQuests`
- **`src/entities/Item.ts`**: 5 `ItemKind` de missão; display names PT-BR
- **`src/entities/Prop.ts`**: `PropKind` + `"portal"`
- **`src/entities/Shop.ts`**: preços 0 para itens de missão
- **`src/entities/PlayerProgress.ts`**: campos `quests`, `minstrelBoostKills`, `fairyUsed`
- **`src/scenes/texMaps.ts`**: `NPC_TEX_MAP` + quest items + portal em mapas existentes
- **`src/scenes/FloorBuilder.ts`**: 2 salas NPC + 1 sala portal (depth≥8); retorna `npcs`, `npcGOs`
- **`src/scenes/NPCSystem.ts`**: novo — 25 comportamentos únicos; diálogo; quests; `checkProximity()`, `handleDialog()`, `notifyKill/Depth/Gold`, `tryClaimPendingRewards()`
- **`src/scenes/OverlayManager.ts`**: `drawNpcDialog(color)`
- **`src/scenes/CombatManager.ts`**: callback `onKill?` no contexto
- **`src/scenes/GameScene.ts`**: NPCSystem wired; [E] verifica NPC antes de pocao de furia; portal pula 2-4 andares; notifyDepth/Gold/Kill; NPC GO visibility
- **`src/scenes/GameHUD.ts`**: tracker de missoes (3 linhas, canto superior direito)
- Testes: 383/383 passando

## [2026-05-06] ingest | Fase 23 — Inimigos Elite e Modificadores

- **`src/entities/Enemy.ts`**: tipo `EliteModifier = "veloz"|"blindado"|"explosivo"|"regenerador"|"espinhoso"`; campos `elite`, `eliteModifier`, `eliteRegenTimer` na classe Enemy
- **`src/entities/spawnEnemies.ts`**: função exportada `applyEliteModifier()` — HP×2, ATK+2, DEF+1, modifier aleatório, timer inicializado; 12% chance (depth≥3) aplicada após criar cada inimigo
- **`src/config/gameConstants.ts`**: `ELITE_CHANCE=0.12`, `ELITE_REGEN_INTERVAL_S=3`, `ELITE_EXPLOSION_DMG=3`, `ELITE_MODIFIER_LABEL` map PT-BR
- **`src/scenes/FloorBuilder.ts`**: `go.setTint(0xFFD700)` para GOs de elite; chance de elite para inimigos da arena; importa `applyEliteModifier`
- **`src/scenes/EnemyAI.ts`**: Veloz — `enemyCooldown()` retorna `cd*0.7`; Regenerador — timer
-  passivo (`eliteRegenTimer -= dt`, +1 HP a cada 3 s)
- **`src/scenes/CombatManager.ts`**: `performAttack(a, d, opts={})` com `isProjectile`; Blindado — bloqueia projéteis; Espinhoso — reflete 1 dano ao player no ataque melee; Explosivo — `resolveEliteExplosion()` AOE 1 tile raio, 3 dano; XP×1.5 e Ouro×2 por kill de elite; `scheduleGameOver?` no contexto
- **`src/scenes/BowSystem.ts`**: `performAttack` com `{ isProjectile: true }`; tipo do contexto atualizado
- **`src/scenes/GameScene.ts`**: `eliteWarnedRoomIdx`; `updateEliteRoomWarning()` loga "Há um X ELITE [Mod] na sala!" ao entrar; `scheduleGameOver` no contexto de combat; bow performAttack com opts
- Testes: 383/383 passando

## [2026-05-06] ingest | Fase 22 — Habilidades Ativas por Classe

- **`src/config/gameConstants.ts`**: constantes `BERSERKER_ATK/DEF_COST/DURATION`, `FIREBALL_DMG`, `BLINK_DIST`, `IADO_RANGE`, `BARDO_HEAL_AMT`, `TAUNT_RADIUS/DURATION`, `SMOKE_DURATION`, `ARROW_TRAP_DMG`, `ABILITY_CD` (CDs por classe)
- **`src/entities/Enemy.ts`**: campos `stunTurns = 0` (Golpe de Escudo) e `tauntedTimer = 0` (Provocação)
- **`src/scenes/AbilitySystem.ts`**: novo arquivo — 12 habilidades (2 por classe); `tick()` decrementa CDs e expira buffs; fumaça/armadilhas desenhadas via Graphics; `isSmokyTile()`, `consumeConcentrationCrit()`, `consumeBackstab()`
- **`src/scenes/EnemyAI.ts`**: stun check (`stunTurns--; continue`), tauntedTimer decrementado por frame; taunt substitui ações especiais por move; `isSmokyTile?` impede ataque na fumaça
- **`src/scenes/CombatManager.ts`**: callbacks `getConcentrationCrit?` e `getBackstabTarget?` no contexto; novos métodos `applyPlayerCrit` (prioritiza concentração) e `applyBackstab` (dano triplo)
- **`src/scenes/GameScene.ts`**: `AbilitySystem` instanciado; [Q] = skill1, [F] = skill2, [H] = poção HP (movida de Q); `ability.tick(dt)` no update; `isSmokyTile` passado ao EnemyAI; CDs passados ao HUD
- **`src/scenes/GameHUD.ts`**: campo `skillText`; `updateSkillText()` mostra `[Q]Skill1:PRONTO/Xs [F]Skill2:...`; potionText atualizado `[Q]→[H]`
- Habilidades implementadas: Golpe de Escudo, Berserker, Tiro Múltiplo, Armadilha de Flecha, Bola de Fogo, Piscar, Iado, Concentração, Canção de Cura, Provocação, Bomba de Fumaça, Facada nas Costas
- Testes: 383/383 passando

---

## [2026-05-06] ingest | Fase 21 — Relíquias Passivas

- **`src/entities/Item.ts`**: `RelicKind` (8 tipos), `RELIC_KINDS`, `isRelicKind()`, display names adicionados à `ItemKind`
- **`src/entities/PlayerProgress.ts`**: campo `relics: RelicKind[]` adicionado; inicializado vazio em `createProgress()`
- **`src/entities/Shop.ts`**: `SHOP_PRICES` expandido com 8 entradas de relíquia (preço 0 — sem venda no mercado)
- **`src/entities/loot.ts`**: `rollRelicLoot(rng)` — 15% chance de relíquia em boss kills
- **`src/config/texKeys.ts`** + **`src/config/spriteRegistry.ts`**: 8 chaves + definições de círculo colorido para relíquias
- **`src/scenes/texMaps.ts`**: `ITEM_TEX_MAP` + `RELIC_TEX_MAP` com todas as 8 relíquias
- **`src/scenes/FloorBuilder.ts`**: `relicRoomIdx` (depth >= 3, rooms > 8) — spawn de 1 relíquia aleatória
- **`src/scenes/CombatManager.ts`**: efeitos Amuleto de Sangue (cura 1 HP/kill), Escudo de Espinhos (reflete 1 dmg melee), Manto do Assassino (dano duplo primeiro ataque por sala), Amuleto da Ressurreição (salva da morte 1×); contexto expandido com `getMantoFirstAttack`/`consumeMantoFirstAttack`; relic drop de boss via `rollRelicLoot`
- **`src/scenes/PlayerActionSystem.ts`**: Anel do Vento (+1 tile roll, cooldown-1), Sola de Chumbo (bloqueia roll)
- **`src/scenes/BuffSystem.ts`**: Coração de Pedra — imune a `applyCurse()` (lentidão do Lich)
- **`src/scenes/InventorySystem.ts`**: `collectRelic()` — max 3 relíquias, efeito imediato de Coração de Pedra (-2 HP max)
- **`src/ui/InventoryLines.ts`**: `buildRelicLines()` — exibe relíquias no inventário [I] (apenas quando presentes)
- **`src/scenes/OverlayManager.ts`**: `INVENTORY_H` 280→340 para acomodar linhas de relíquia
- **`src/scenes/MapRenderer.ts`**: `drawMiniMap` aceita `revealAllEnemies` — Olho do Predador mostra todos os inimigos no minimapa
- **`src/scenes/GameScene.ts`**: tracking de sala para Manto (`mantoFirstAttack`, `mantoLastRoomIdx`), Sola de Chumbo (cooldown=0), Olho do Predador passado ao minimap, `relics` no contexto do PlayerActionSystem
- Testes: 383/383 passando

---

## [2026-05-06] ingest | Fase Extra — Tileset Real para Tiles do Mapa

- **`src/assets/tilesets/cursed_ground.png`**: Ground.png do tileset Cursed Land (40 cols × 16×16)
- **`src/assets/tilesets/undead_ground.png`**: Ground_rocks.png do tileset Undead (26 cols × 16×16)
- **`src/config/floorTheme.ts`**: `TilesheetConfig { url, cols, floorFrame, wallFrame }` adicionado à interface `FloorTheme`; goblin_cave usa cursed_ground (floor=83, wall=1748); catacombs usa undead_ground (floor=54, wall=527); china mantém geração programática
- **`src/scenes/BootScene.ts`**: `preload()` carrega tilesheet como spritesheet 16×16 com key `_ts_${themeId}`; `create()` usa `makeSpriteTex` (escala 16→32) em vez de `makeTile` quando `tilesheet` existe; fallback programático preservado para china
- Frame numbers derivados de análise do Tiled TMX (tiles mais usados nos layers ground/bricks)
- Testes: 383/383 passando

---

## [2026-05-06] ingest | Fase Extra — Character Sprites no GameScene

- **`src/scenes/BootScene.ts`**: `preload()` carrega `CLASS_SPRITE_URLS` como spritesheets `_class_${id}` (única fonte, garante disponibilidade em todas as cenas)
- **`src/scenes/ClassSelectScene.ts`**: removido `preload()` redundante e import `CLASS_SPRITE_URLS` (BootScene já carrega)
- **`src/scenes/FloorBuilder.ts`**: `playerGO` usa `_class_${progress.classId}` frame 0 + `setOrigin(0.5)` + `setDisplaySize(TILE_SIZE, TILE_SIZE)` quando classId definido; fallback para `TEX.PLAYER` caso contrário
- **`src/scenes/GameScene.ts`**: `update()` — posição de `playerGO` corrigida para `renderPos * TILE_SIZE + TILE_SIZE/2` (consistente com origin 0.5, igual a todos os inimigos)
- Testes: 383/383 passando

---

## [2026-05-06] ingest | Fase 20.2–20.4 — UI Polish: portraits, ícones de upgrade, tooltips de inventário

- **20.2 — ClassSelectScene**: `preload()` carrega spritesheets de personagem via `CLASS_SPRITE_URLS`; campo `portrait: Image` exibe frame 0 do sprite da classe selecionada (110×110, x=680); `refreshDetail()` troca textura + reaplica `setDisplaySize` a cada navegação
- **20.3 — UpgradeShopScene**: constante `UPGRADE_ICON_TEX` mapeia cada `UpgradeId` para seu TEX; ícones 24×24 renderizados à esquerda de cada linha (x=20); `TEX.UPGRADE_GOLD` (index 1126, coroa dourada) e `TEX.UPGRADE_TIME` (index 832, lua crescente) adicionados a `texKeys.ts` e `spriteRegistry.ts`
- **20.4 — HUD Tooltips no Inventário**: `src/ui/InventoryTooltip.ts` (novo): `buildMeleeTooltip`, `buildRangedTooltip`, `buildArmorTooltip`, `buildHelmetTooltip`, `buildBootsTooltip` — retornam tier ladder com tier atual marcado com ▶; `OverlayManager`: `INVENTORY_W/H` exportados, `showTooltip(anchorY, lines)` e `hideTooltip()` adicionados (box à direita do painel, TOOLTIP_DEPTH=212); `InventorySystem`: rastreamento de hover via `hoverSlot`/`hoverAccum`/`tooltipVisible`, `updateTooltip(dt, pointer)` detecta slot mais próximo (±10px) e exibe tooltip após 1s; `GameScene.update()` chama `updateTooltip` quando inventário aberto
- Testes: 383/383 passando

---

## [2026-05-06] ingest | Fase 20.1 — Sprites de ícones e inimigos China

- **`src/config/spriteRegistry.ts`**: StripDef ganhou `frameW?`/`frameH?` para suportar sprites de tamanho variável; 9 itens convertidos de `circle` para `icon` (BOW=338, DAGGER=88, BOOTS=1053, potions 145/149/151/144, ARROW_FIRE=1001, ARROW_POISON=776); 10 inimigos China convertidos de `tile`/`circle` para `strip` com sprites reais (64×64)
- **`src/scenes/BootScene.ts`**: `preload()` usa `def.frameW ?? 16` / `def.frameH ?? 16` ao carregar spritesheets
- **`src/assets/sprites/characters/`** (novo, 6 arquivos): KnightIdle, SoldierIdle, WizardIdle, MartialHeroIdle, NinjaIdle, PriestessIdle — portraits para ClassSelectScene (Fase 20.2)
- **`src/assets/sprites/china/`** (novo, 10 arquivos): Long, Fenghuang, Qilin, Pixiu, NineTailFox, Nian, NineHeadBird, SunWukong, Jiangshi, Kun — Free Mythic Monsters 64×64
- **`src/config/spriteRegistry.ts`**: exporta `CLASS_SPRITE_URLS` para uso em ClassSelectScene
- **`tsconfig.json`**: exclui `src/icons` (contém .tsx do Tiled que não é TypeScript)
- Testes: 383/383 passando

---

## [2026-05-06] ingest | Fase 19 — Meta-Progressão

- **`src/systems/MetaProgress.ts`** (novo, 131 linhas): lógica pura de meta-progressão — `MetaData`, `MetaUpgrades`, `UPGRADE_MAX/LABEL/EFFECT/ORDER/LEVEL_COSTS`, `canBuyUpgrade`, `buyUpgrade`, `applyMetaToProgress`, `enemyCooldownBonus`, `loadMeta`/`saveMeta` (localStorage `roguelike_meta`)
- **`src/scenes/UpgradeShopScene.ts`** (novo, 115 linhas): UI de loja de upgrades — navegação ↑↓, compra [Enter], stars de nível, indicação de affordability
- **`src/entities/PlayerProgress.ts`**: campos `xpMult: number` e `goldMult: number` adicionados à interface e `createProgress` (default 1.0)
- **`src/scenes/ClassSelectScene.ts`**: `startGame()` chama `applyMetaToProgress(loadMeta(), progress)` antes de iniciar GameScene
- **`src/scenes/CombatManager.ts`**: campo `meta: MetaData` no contexto; `killEnemy` chama `addLifetimeKill + saveMeta`; XP multiplicado por `progress.xpMult`; ouro multiplicado por `progress.goldMult`
- **`src/scenes/GameScene.ts`**: carrega `meta = loadMeta()` no `init`; passa `meta` ao `CombatManager`; passa `enemyCooldownBonus(meta)` ao `buildFloorImpl`
- **`src/scenes/FloorBuilder.ts`**: `FloorBuildInput` recebe campo opcional `enemyCooldownBonus`; aplicado ao `enemy.cooldown` inicial
- **`src/scenes/TitleScene.ts`**: item `[U] Melhorias` no menu → `UpgradeShopScene`
- **`src/config/phaserConfig.ts`**: `UpgradeShopScene` registrada na lista de cenas
- **`src/tests/systems/MetaProgress.test.ts`** (novo, 17 testes)
- Testes: 383/383 passando

---

## [2026-05-01] manutencao | Refatoração: PlayerActionSystem

- **`src/scenes/PlayerActionSystem.ts`** (novo, 110 linhas): extraído de GameScene — `resolvePlayerAction`, `tryRoll`, `meleeAttack`
- **`src/scenes/GameScene.ts`**: 709→648 linhas (-61)
- Testes: 366/366 passando

---

## [2026-05-01] manutencao | Refatoração: InventorySystem + BossActions + constants

- **`src/scenes/InventorySystem.ts`** (novo, 227 linhas): extraído de GameScene — toda lógica de inventário, compare de equipamento, coleta de itens, artefatos
- **`src/scenes/BossActions.ts`** (novo, 302 linhas): extraído de EnemyAI — 13 funções puras de boss actions (`teleportLich`, `resolveSummon`, `resolveAoe`, `resolveBoneBarrier`, `resolveSpread`, `resolveCurse`, `resolveDragonArenaWaves`, `repositionDragonAway`, `resolveRevive`, `resolveSpawnClones`, `lichTeleportTarget`, `nearbyFreeForSummon`, `nearbyCorpse`)
- **`src/config/gameConstants.ts`**: 8 novas constantes nomeadas para cooldowns de fase 2 de boss (`LICH_PHASE2_COOLDOWN_S`, `GOBLIN_KING_PHASE2_COOLDOWN_S`, etc.) — eliminados magic numbers em `EnemyAI.ts`
- **`src/systems/AttackPatterns.ts`**: 10 novas funções `build*Tiles` extraídas de EnemyAI (buildBreathConeTiles, buildDragonChargeTiles, buildTailSweepTiles, buildScytheTiles, buildRushTiles, buildRadialTiles, buildHauntTiles, buildNianChargeTiles, buildJiangshiJumpTiles, buildWaveTiles)
- **`src/scenes/GameScene.ts`**: -148 linhas (857→709) — usa `InventorySystem`
- **`src/scenes/EnemyAI.ts`**: -274 linhas (818→544) — usa `BossActions` e `AttackPatterns`
- Testes: 366/366 passando

---

## [2026-05-01] ingest | Fase 17 — Mitologia Chinesa (andares 11–15)

- **Ciclo de 15 andares**: `getTheme` extendido — pos 1-5=goblin_cave, 6-10=catacombs, 11-15=china; ciclo repete
- **`src/config/floorTheme.ts`**: `ThemeId` += `"china"`, `CHINA_MYTHOLOGY` FloorTheme (wall vermelho-escuro, ambient [110,220,330,440])
- **10 novos inimigos**: long, fenghuang, qilin, pixiu, nine_tail_fox, nian, nine_head_bird + bosses sun_wukong, jiangshi, kun
- **`src/entities/Enemy.ts`**: novos configs, campos `stealsConsumable`, `isCloneSource`, `fleesLight`, `isClone`, `cloneSpawned`
- **`src/entities/spawnBoss.ts`**: ciclo expandido para 9 bosses (45 andares): GoblinKing→GhostKing→SunWukong→OrcKing→Lich→Jiangshi→TrollKing→Dragon→Kun
- **`src/entities/spawnEnemies.ts`**: pools para pos 11-15 do ciclo
- **`src/entities/loot.ts`**: tabelas de loot para os 10 novos inimigos
- **`src/systems/AISystem.ts`**: decide functions para todos os 10 novos inimigos (decideLong/Fenghuang/Qilin/Pixiu/NineTailFox/Nian/NineHeadBird/Jiangshi/Kun/SunWukong)
- **`src/scenes/EnemyAI.ts`**: wiring completo — phase transitions, action handlers (eight_dir, spawn_clones, charge_dark, jump_attack, wave, transform), callbacks isTileLit/stealPlayerConsumable/applyPlayerTransform/playerHasArtifact
- **`src/scenes/CombatManager.ts`**: Fenghuang ressurreição em `killEnemy`, Qilin invulnerabilidade, Pixiu roubo de consumível, BOSS_KINDS atualizado
- **`src/scenes/GameHUD.ts`**: boss bar suporte para sun_wukong (3 fases), jiangshi (2 fases), kun
- **`src/scenes/GameTypes.ts`**: `PendingAttack.kind` += `"eight_dir" | "wave"`
- **Testes**: 366 passando — spawnBoss.test.ts reescrito para ciclo 9-boss, floorTheme.test.ts atualizado para ciclo 15
- Arquivos: `floorTheme.ts`, `texKeys.ts`, `spriteRegistry.ts`, `Enemy.ts`, `spawnBoss.ts`, `spawnEnemies.ts`, `loot.ts`, `AISystem.ts`, `EnemyAI.ts`, `CombatManager.ts`, `GameHUD.ts`, `GameScene.ts`, `GameTypes.ts`, `Action.ts`, `gameConstants.ts`, `texMaps.ts`

---

## [2026-04-30] ingest | Fase 16 — Floor Themes polish (boss bar, intro message, map overlay temático)

- **GameHUD boss bar**: estendida para todos os 6 tipos de boss (goblin_king, orc_king, troll_king, ghost_king, lich, dragon) com cores e nomes próprios; Ghost King fase 1 exibe "(ETEREO)" para indicar invulnerabilidade
- **spawnBoss**: exporta `getBossDisplayName(depth)` — retorna nome do boss para qualquer profundidade do ciclo
- **GameScene**: mensagem de intro no log usa `getBossDisplayName` dinamicamente em vez de hardcode lich/dragon
- **MapRenderer**: `drawMapOverlay` aceita `FloorTheme?` opcional — wall/floor do overlay usam paleta do tema ativo; GameScene passa `getTheme(depth)`
- **Testes**: 357 passando, typecheck limpo
- Arquivos: `GameHUD.ts`, `spawnBoss.ts`, `GameScene.ts`, `MapRenderer.ts`

---

## [2026-04-30] ingest | Fase 16 — Floor Themes (paleta, ambient, inimigos temáticos, boss cycle)

- **`src/config/floorTheme.ts`** (novo): `ThemeId`, `FloorTheme`, `GOBLIN_CAVE`, `CATACOMBS`, `getTheme(depth)` — ciclo 10 andares (1-5=cave, 6-10=catacombs)
- **Tiles temáticos**: BootScene bake `tile_wall_{themeId}` / `tile_floor_{themeId}`; FloorBuilder seleciona por tema
- **FogRenderer**: `torchColor` parametrizado via construtor (default `COLOR.FOG_TORCH`); FloorBuilder passa `theme.torchColor`
- **SoundSystem**: `startAmbient(theme?)` usa `theme.ambientFreqs`/`ambientAmps` — CATACOMBS tem freqs frias [82,110,146,195]
- **GameHUD**: `HUDState.themeName` → exibe `"Caverna Goblin — Andar N"` / `"Catacumba dos Mortos — Andar N"` no depthText
- **Boss cycle realinhado**: cave-bosses em andares ímpares×5, catacombs-bosses em pares×5: depth 5→GoblinKing, 10→GhostKing, 15→OrcKing, 20→Lich, 25→TrollKing, 30→Dragon
- **Enemy pools temáticos**: `configsForDepth` usa `posInCycle = ((depth-1)%10)+1` — pos 1-5=goblins/orcs/trolls, pos 6-10=skeletons/ghosts/necromancers
- **Testes**: 357 passando (12 novos testes de floorTheme, 7 testes de spawnBoss atualizados para novo ciclo)
- Arquivos: `floorTheme.ts`, `texKeys.ts`, `BootScene.ts`, `FogRenderer.ts`, `FloorBuilder.ts`, `SoundSystem.ts`, `GameHUD.ts`, `GameScene.ts`, `spawnBoss.ts`, `spawnEnemies.ts`, `spawnBoss.test.ts`

---

## [2026-04-30] ingest | Fase 15.C — Balanceamento geral (XP, level-up, drop tiers)

- **XP scaling**: `LEVEL_XP_BASE` 10→15, `LEVEL_XP_SCALE` 1.5→1.4 — primeiros níveis ligeiramente mais lentos, alta progressão mais acessível
- **Level-up gains**: `hpGain` 5→7 — mais HP para sobreviver bosses com 160-500 HP escalados
- **`createProgress`**: `xpToNext` usa `xpToNext(1)` em vez de literal `10` — auto-sincroniza com a constante
- **`rollTier` ponderado**: substituiu distribuição uniforme por pesos `[50,25,15,7,3]` — itens de tier alto genuinamente raros mesmo em depth alto
- **Testes**: 345 passando (2 testes de PlayerProgress atualizados para novos valores)
- Arquivos: `PlayerProgress.ts`, `loot.ts`, `PlayerProgress.test.ts`

---

## [2026-04-29] ingest | Fase 15.B — 4 novos bosses (Goblin King, Orc King, Troll King, Ghost King)

- **6-boss cycle**: `spawnBoss` usa `((depth/5)-1) % 6` → depth 5→GoblinKing, 10→OrcKing, 15→TrollKing, 20→GhostKing, 25→Lich, 30→Dragon, 35+→repete
- **Novos tipos**: EnemyKind expandido com `goblin_king | orc_king | troll_king | ghost_king`
- **Novos Action kinds**: `rush` (Goblin King dash 4 tiles), `radial` (Troll King 8-neighbor), `haunt` (Ghost King AOE ao redor do player)
- **summon** atualizado: aceita `enemyKind?: EnemyKind` — Goblin King invoca goblins em vez de esqueletos
- **AI por boss**:
  - `decideGoblinKing`: fase1 = summon goblins; fase2 = rush 4 tiles ao player; cooldown=3
  - `decideOrcKing`: aoe radius 2 quando perto; fase2 = charge ao player; cooldown=3
  - `decideTrollKing`: melee normal; fase2 = radial 8 vizinhos; cooldown=3
  - `decideGhostKing`: haunt (radius 2) quando dist≤4; traversa paredes; cooldown=3
- **Ghost King invulnerabilidade**: fase 1 = invulnerável (invulnerableFor atualizado todo tick); fase 2 (HP≤60%) = materializa e teleporta
- **Sprites**: GoblinKing→Clawed Abomination, OrcKing→Pit Balor, TrollKing→Carcass Feeder, GhostKing→Floating Eye
- **scaleBossConfig** reestruturado: HP bases por tipo, escala a cada 30 andares por boss (1 aparição por ciclo)
- **Testes**: 345 passando (+26 vs 319 antes)
- Arquivos: `Enemy.ts`, `Action.ts`, `Colors.ts`, `texKeys.ts`, `spriteRegistry.ts`, `texMaps.ts`, `gameConstants.ts`, `AISystem.ts`, `spawnBoss.ts`, `EnemyAI.ts`, `EffectsSystem.ts`, `CombatManager.ts`, `GameTypes.ts`, `loot.ts`, `spawnBoss.test.ts`, `AISystem.test.ts`

---

## [2026-04-29] ingest | Sistema de sprites reais — inimigos e itens

- **Arquitetura registry**: `src/config/texKeys.ts` (TEX extraído do BootScene), `src/config/spriteRegistry.ts` (mapeamento central `TEX.key → SpriteDef`)
- **SpriteDef discriminated union**: `strip` (animation strip 16×16, escala 2×), `icon` (RPG Maker IconSet 32×32), `tile` (programático quadrado), `circle` (programático círculo)
- **BootScene refatorado**: `preload()` genérico carrega strips com prefixo `_strip_` (evita colisão de chave com `saveTexture`); `create()` loop sobre registry via switch
- **Helpers**: `makeSpriteTex` (origin 0,0 + setDisplaySize + rt.draw), `makeIconTex` (frame do IconSet)
- **11 inimigos mapeados para sprites reais**:
  - Undead: skeleton→Decrepit Bones, archer→Brittle Archer, ghost→Ghastly Eye, skeleton_triple→Bound Cadaver, skeleton_reaper→Grave Revenant, lich→Warp Skull, necromancer→Mutilated Stumbler
  - Demon: goblin→Grinning Gremlin, orc→Foul Gouger, troll→Antlered Rascal, dragon→Depraved Blackguard
- **8 itens mapeados para RPG Maker IconSet**: potion→0, helmet→3, chain→4, leather→7, sword→153, artifact_atk→160, artifact_def→161, artifact_hp→162
- **Bug fix**: loader key `_strip_{texKey}` separado da texKey final evita conflito no TextureManager
- Arquivos: `src/config/texKeys.ts` (novo), `src/config/spriteRegistry.ts` (novo), `src/scenes/BootScene.ts`, `src/scenes/texMaps.ts`, `src/scenes/GameScene.ts`, `src/scenes/EnemyAI.ts`, `src/scenes/EffectsSystem.ts`, `src/scenes/FloorBuilder.ts`
- 319 testes passando, zero erros de typecheck

---

## [2026-04-29] ingest | Fase 15.A — 5 novos inimigos (archer, ghost, skeleton_triple, skeleton_reaper, necromancer)

- **Goblin Arqueiro (archer)**: ranged, depth 2–4, rangedRange=5, hp=8, atk=3; drops flechas/poções; label "arqueiro"
- **Fantasma (ghost)**: ignora paredes (`ignoresWalls=true`), usa `floor.inBounds` para movimento, movimento diagonal direto via `decideGhost`; depth 4–8; hp=10, atk=3
- **Esqueleto Triplo (skeleton_triple)**: ranged, 3 projéteis em leque (central + 2 perpendiculares); depth 6–8; hp=14, atk=2
- **Ceifador (skeleton_reaper)**: ataque de foice diagonal telegrafado — `buildScytheTiles` gera diagonal + 2 hooks ortogonais; action `"scythe"` adicionada a `PendingAttack.kind` e `Action`; depth 7–9; hp=16, atk=5
- **Necromante (necromancer)**: revive cadáveres de goblin/orc/troll/archer num raio de `sightRange`; action `"revive"` carrega `enemyKind`; cooldown `NECROMANCER_SPECIAL_COOLDOWN=4`; depth 8+; hp=18, atk=3
- **Corpse tracking**: `GameScene.corpses[]` registra mortos revivíveis; `CombatManager.killEnemy` empurra para a lista via `REVIVABLE = new Set(["goblin","orc","troll","archer"])`; `EnemyAI.nearbyCorpse` busca o mais próximo livre/walkable; `EnemyAI.resolveRevive` remove da lista e spawna GO com fade-in
- **configsForDepth graduado**: 5 faixas de profundidade substituindo pool acumulado (evita inimigos fracos em andares altos)
- Arquivos: `src/entities/Enemy.ts`, `src/entities/loot.ts`, `src/entities/spawnEnemies.ts`, `src/core/Action.ts`, `src/systems/AISystem.ts`, `src/scenes/EnemyAI.ts`, `src/scenes/CombatManager.ts`, `src/scenes/GameScene.ts`, `src/scenes/GameTypes.ts`, `src/scenes/texMaps.ts`, `src/scenes/BootScene.ts`, `src/config/colors.ts`, `src/config/gameConstants.ts`
- 14 novos testes em `AISystem.test.ts` (decideGhost ×4, decideReaper ×5, decideNecromancer ×5)
- 319 testes passando, zero erros de typecheck

---

## [2026-04-29] ingest | Perf — FPS counter + otimizações de render

- **FPS counter**: `fpsText` adicionado em `GameHUD`, atualizado a cada 20 frames (~3x/s) para evitar churn de string. Posicionado canto inferior direito. `scene.game.loop.actualFps` via Phaser loop.
- **FogRenderer dirty tracking**: `prevColor: Uint32Array` + `prevAlpha: Uint8Array` rastreiam estado anterior por tile. `setFillStyle` só chamado quando cor ou alpha muda. Em frame estático = 0 chamadas vs 2160 anteriores. Redução ~90% no steady state.
- **FogRenderer torchLight**: substituído `Map<string,number>` por `Float32Array` (tamanho `WORLD_W × WORLD_H`). Evita alocação de Map + string keys a cada frame. Sentinela `-1` para "sem tocha".
- **Minimap throttle**: `drawMiniMap` agora chamado 1x a cada 4 frames (~15fps) via contador `minimapFrame`. Antes: full clear+redraw em 60fps desnecessário.
- **HUD hex indicator**: `playerHexTurns` adicionado em `HUDState`; exibe `HEX:N` no `depthText` quando controles invertidos.
- `src/scenes/FogRenderer.ts`, `src/scenes/GameHUD.ts`, `src/scenes/GameScene.ts`
- 305 testes passando, zero erros de typecheck

---

## [2026-04-29] ingest | 13.X.7 — Habilidades de boss incompletas (5 itens)

- **Dragon phase invulnerabilidade**: `invulnerableFor: number = 0` em `Enemy`; setado para `DRAGON_PHASE2_INVULN_S = 2.0s` na transição fase 1→2; decrementado por `dt` no tick; `CombatManager.performAttack` aborta silenciosamente se `defender.invulnerableFor > 0`
- **Dragon cone breath (90°)**: `buildBreathConeTiles` computa 3 linhas Bresenham — central + 45° CW + 45° CCW usando rotação de direção octil; handler `"breath"` em `EnemyAI` agora usa o cone
- **Dragon tail sweep**: nova action `{kind:"tail_sweep", target}` em `Action.ts`; `decideDragon` retorna tail_sweep quando player adjacente + fase 2 + cooldown 0; `buildTailSweepTiles` atinge 3 tiles perpendicularmente em cada lado; duração `DRAGON_TAIL_TELEGRAPH_S = 0.65s`
- **Lich bone barrier**: `PropKind` ganha `"bone_wall"`; `Prop` ganha campo `ttl?: number`; `decideLich` fase 1 retorna `{kind:"bone_barrier"}` quando `nearbyFree == null` (substitui spread fallback); `EnemyAI.resolveBoneBarrier` spawn up to 3 bone_walls nos 4 tiles ortogonais ao player com `BONE_WALL_TTL_S = 4s`; `propBlocksAt` inclui bone_wall; `PropsSystem.tickBoneWalls(dt)` chamado do final de `EnemyAI.tick()`
- **Lich hex (inversão de controles)**: nova action `{kind:"hex"}`; `decideLich` fase 2 retorna hex quando `dist <= 3 && LOS` (antes de curse); `BuffSystem.hexTurns` decrementado por `advanceHexTurn()` em `finishPlayerTurn`; `resolvePlayerAction` inverte `dx/dy` quando `buff.hexTurns > 0`
- Textura `TEX.BONE_WALL` adicionada em `BootScene`; entrada em `PROP_TEX_MAP`; cores `BONE_WALL_FILL/BORDER` em `colors.ts`
- Constantes: `DRAGON_PHASE2_INVULN_S`, `DRAGON_TAIL_TELEGRAPH_S`, `BONE_WALL_TTL_S`, `LICH_HEX_TURNS`
- 6 novos testes em `AISystem.test.ts` — 305 testes passando, zero erros de typecheck

---

## [2026-04-29] ingest | 13.9 — Sala de artefato dedicada

- **13.9 Sala exclusiva de artefato**: `artifactRoomIdx` adicionado ao `FloorBuilder` — sala separada (mínimo 4×4) sorteada quando `depth >= 5` e há salas suficientes (>7 salas no andar)
- 1 artefato garantido no centro da sala; sala entra nos `skipRooms` (sem inimigos) e `propsSkip` (sem tochas/caixas/armadilhas)
- Removida spawn de artefato de dentro de `spawnTreasureItems` — sala de tesouro agora tem apenas equipamentos e poções
- `src/scenes/FloorBuilder.ts`
- 299 testes passando, zero erros de typecheck

---

## [2026-04-29] ingest | 11.4 — Ranged AI mira posição anterior do player

- **11.4 Janela de desvio**: `AIContext` ganha campo opcional `playerPrev: Vec2`; ranged AI (skeleton, lich) mira `playerPrev` quando disponível — player pode esquivar se mover antes do projétil chegar
- LOS e verificação de distância continuam usando posição atual do player; apenas o alvo do tiro usa posição anterior
- `EnemyAI.ts` passa `ctx.player.prevGridPos` como `playerPrev` no `baseCtx`
- Sem `playerPrev` (testes): fallback para posição atual — zero regressão
- `src/systems/AISystem.ts`, `src/scenes/EnemyAI.ts`
- 2 novos testes em `AISystem.test.ts` — 299 passando, zero erros de typecheck

---

## [2026-04-29] ingest | 13.X.9 — Movimento sub-tile (velocidade variável por tipo)

- **13.X.9 Velocidade visual por inimigo**: cada tipo tem `moveSpeed` próprio no `EnemyConfig` — Goblin 14, Skeleton 11, Orc 8, Lich 7, Troll 4, Dragão 5. Lerp usa a velocidade por instância em vez de constante global
- **Colisão em trânsito**: `Entity` ganha `prevGridPos` e `inTransit`; `commitMove` salva posição anterior e seta flag; flag limpa quando `renderPos` chega a menos de 0.05 tile do destino
- `actorAt` em `GameScene` checa `prevGridPos` de entidades em trânsito — inimigo bloqueia tanto o tile de origem quanto o de destino durante a animação
- Sem mudança na lógica de combate ou pathfinding — `gridPos` continua sendo a verdade lógica
- `src/entities/Entity.ts`, `src/entities/Actor.ts`, `src/entities/Enemy.ts`, `src/entities/Player.ts`, `src/scenes/GameScene.ts`
- 297 testes passando, zero erros de typecheck

---

## [2026-04-28] manutencao | Refactoring GameScene — extração PropsSystem

### Contexto
GameScene.ts reduzido de 982 → 830 linhas por extração do cluster de props/shop/fountain.

### Sistema extraído
- **`src/scenes/PropsSystem.ts`** (196 linhas) — `propAt`, `propBlocksAt`, `destroyBox`, `checkTrapTrigger`, `checkSpecialProps`, `handleFountain`, `handleShop`, `useFountainHeal`, `useFountainBuff`, `closeFountain`, `grantShopPurchase`
- Contexto injetado via `PropsSystemContext`: player, progress, log, sounds, props, propGOs, shopItems, lootRng, overlay, buff, spawnParticles (lazy), shakeCamera, scheduleGameOver, spawnLootDrop, keys H/B/Esc/1/2/3
- `fountainMode` e `shopMode` como campos públicos (lidos por `anyOverlayOpen` e update loop de GameScene)
- `shopItems` passado por referência — mutações via `splice` refletem imediatamente
- Campos removidos de GameScene: `fountainMode`, `pendingFountain`, `shopMode`, `shopItems`
- Import removido de GameScene: `ShopItem`, `BUFF_SECONDS`, `TRAP_DAMAGE`, `PropKind`, `buildShopLines`

### Resultado
- 297 testes passando, zero erros de typecheck

---

## [2026-04-28] manutencao | Refactoring GameScene — extração CombatManager

### Contexto
GameScene.ts reduzido de 1087 → 982 linhas por extração de lógica de combate.

### Sistema extraído
- **`src/scenes/CombatManager.ts`** (180 linhas) — `performAttack`, `killEnemy`, `spawnLootDrop`, `applyEnemyCrit`, `applyTempShield`, `logAttack`
- Contexto injetado via `CombatManagerContext`: player, progress, enemies, log, sounds, lootRng, depth, entityLayer, enemyGOs, itemGOs, playerGO, buff, addItem (callback), spawnParticles (lazy closure), revealExit (lazy closure)
- Callers `destroyBox`, `checkArena`, `grantShopPurchase` redirecionados para `this.combat.spawnLootDrop`

### Resultado
- 297 testes passando, zero erros de typecheck
- GameScene.ts: 1087 → 982 linhas (−105)

---

## [2026-04-28] manutencao | Refactoring GameScene — extração BuffSystem

### Contexto
GameScene.ts reduzido de 1212 → 1087 linhas por extração de estado e lógica de buffs/poções.

### Sistema extraído
- **`src/scenes/BuffSystem.ts`** (139 linhas) — 6 campos de estado (`buffTurns`, `defBuffTurns`, `slowTurns`, `agilityTurns`, `tempHp`, `rollCooldownTurns`), getters `rollCooldownBase` e `actionCooldown`, todos os métodos `tryUse*Potion`, `absorbTempHp`, `applyAtkBuff`, `applyCurse`, `tick`, `advanceSlowTurn`, `advanceAgilityTurn`

### Resultado
- 297 testes passando, zero erros de typecheck
- GameScene.ts: 1212 → 1087 linhas (−125)

---

## [2026-04-28] manutencao | Refactoring GameScene — extração de sistemas (BowSystem, EnemyAI, EffectsSystem)

### Contexto
GameScene.ts reduzido de 2345 → 1212 linhas por extração de responsabilidades em sistemas dedicados.

### Sistemas extraídos
- **`src/systems/EnemyAI.ts`** (435 linhas) — tick loop de inimigos + decisões de AI
- **`src/systems/EffectsSystem.ts`** (305 linhas) — pending attacks, projéteis, burning tiles
- **`src/systems/BowSystem.ts`** (257 linhas) — toda lógica de arco/mira
- **`src/scenes/MapRenderer.ts`** (97 linhas) — desenho do mapa e minimapa
- **`src/systems/GameTypes.ts`** (31 linhas) — interfaces compartilhadas

### Estado
- 297 testes passando, zero erros de typecheck
- GameScene.ts em 1212 linhas — próximo candidato: métodos de buff/poção (~200 linhas) ou helpers de combate


## [2026-04-28] manutencao | Fase 4 refatoracao GameScene - EnemyAI, EffectsSystem, BowSystem

- **EnemyAI.ts** (`src/scenes/EnemyAI.ts`, 435 linhas): todo o loop `tickEnemies` + logica de IA (decideGoblin/Lich/Dragon wrappers, resolvers, telegraph) extraido. Contexto via `EnemyAIContext` com callbacks.
- **EffectsSystem.ts** (`src/scenes/EffectsSystem.ts`, 305 linhas): owns `pendingAttacks`, `projectiles`, `burningTiles`. Gerencia particles, slash, telegraph overlay, burning tiles. Arrays `readonly` - previne reassign mas permite push/splice.
- **BowSystem.ts** (`src/scenes/BowSystem.ts`, 257 linhas): aim mode, cursor, overlay, fire, consumeArrow, cycleArrow/WeaponMode, tickArtifactQuiver, findRangedTarget, performPlayerRangedAttack, poison, fireArrowSplash. Bug corrigido: `clearInput` via callback em vez de `player.clearInput?.()`.
- **GameTypes.ts** (`src/scenes/GameTypes.ts`, 31 linhas): interfaces compartilhadas `PendingAttack`, `Projectile`, `BurningTile`.
- **MapRenderer.ts** (`src/scenes/MapRenderer.ts`, 97 linhas): funcoes livres `drawMapOverlay`, `drawMiniMap`.
- GameScene.ts: 2345 → 1212 linhas (-1133 linhas nesta fase, -1451 total desde fase 1)
- Imports removidos: `WeaponMode`, `rangedAtkBonus`, `weaponAtkBonus`, `BOW_RANGE`, `ARROW_FIRE_SPLASH`, `ARROW_POISON_DMG/TURNS`, `hasLineOfSight`, `manhattan`, `bresenhamLine`
- Typecheck passando; 297 testes passando

## [2026-04-26] manutencao | Fase 3 refatoracao GameScene - EquipSystem e FogRenderer

- **EquipSystem.ts**: `tryEquipMelee/Ranged/Armor/Helmet/Boots` + `equipMelee/Ranged/Armor/Helmet/Boots` extraidos de GameScene para `src/systems/EquipSystem.ts`. Interface `EquipContext { equipped, stats, log }`. Zero Phaser, totalmente testavel.
- **FogRenderer.ts**: `recomputeFov` encapsulado em `src/scenes/FogRenderer.ts`. GameScene.recomputeFov vira delecao de 1 linha para o novo renderer.
- GameScene: 10 metodos equip viram wrappers de 1 linha; metodos mortos removidos; imports limpos
- `equipCtx` getter adicionado em GameScene para construir o contexto de equip
- `src/systems/EquipSystem.ts`, `src/scenes/FogRenderer.ts`, `src/scenes/GameScene.ts`
- `src/tests/systems/EquipSystem.test.ts` (17 testes)
- GameScene.ts reduziu de 2663 para 2345 linhas (-318 linhas total, 3 fases)
- Typecheck passando; 297 testes passando

## [2026-04-26] manutencao | Fase 2 refatoracao GameScene - extracao de constantes

- **gameConstants.ts**: todas as ~40 constantes numericas/string de GameScene movidas para `src/config/gameConstants.ts` (WORLD_W/H, ATTACK_TELEGRAPH_S, BUFF_ATK, BUFF_SECONDS, FURY_SECONDS, TANK_DEF/SECONDS, SHIELD_TEMP_HP, AGILITY_TURNS, BOW_RANGE, GAME_OVER_DELAY, ROLL_DISTANCE/COOLDOWN_TURNS, TORCH_LIGHT_RADIUS, ENEMY_CRIT_CHANCE/BONUS_MULT, camera, projectile, arrow, dragon, lich, AI)
- Mapas Record puros tambem movidos: `ENEMY_COOLDOWN_S`, `ENEMY_SCALE_MAP`, `ENEMY_PARTICLE_COLOR`, `ENEMY_LABEL`
- Permanecem em GameScene apenas mapas que dependem de `TEX.*` (camada Phaser): `ENEMY_TEX_MAP`, `ITEM_TEX_MAP`, `PROP_TEX_MAP`
- GameScene.ts reduziu de 2663 para 2482 linhas (-181 linhas)
- `src/config/gameConstants.ts`, `src/scenes/GameScene.ts`
- Typecheck passando; 280 testes passando

## [2026-04-26] manutencao | Fase 1 refatoracao GameScene - extracao de logica pura

- **EquipmentRating.ts**: extraido `equipmentScore`, `currentEquipmentScore`, `equipmentLabel`, `currentEquipmentLabel` de GameScene para `src/systems/EquipmentRating.ts` (zero Phaser, testavel)
- **InventoryLines.ts**: extraido `buildCompareLines`, `buildInventoryLines`, `buildShopLines` para `src/ui/InventoryLines.ts` (zero Phaser, testavel)
- **WeaponMode**: tipo movido de GameScene para `src/entities/PlayerProgress.ts` (camada pura)
- GameScene atualizado para importar e chamar as funcoes com parametros explicitamente passados
- 7 metodos privados removidos de GameScene.ts (~100 linhas)
- `src/systems/EquipmentRating.ts`, `src/ui/InventoryLines.ts`, `src/entities/PlayerProgress.ts`, `src/scenes/GameScene.ts`
- `src/tests/systems/EquipmentRating.test.ts` (20 testes), `src/tests/ui/InventoryLines.test.ts` (17 testes)
- Typecheck passando; 280 testes passando

## [2026-04-26] ingest | Melhorias urgentes restantes - Dragao, slash e tela

- **Ataque melee visual**: o ataque do player agora dispara um slash instantaneo no tile-alvo antes de aplicar dano, deixando claro que e um corte no bloco da frente
- **Dragao fase 2 aos 66% HP**: ao cair abaixo de 66%, o Dragao reposiciona para longe e agenda tres ondas de fogo na arena: colunas alternadas, linhas alternadas e xadrez
- **Charge do Dragao**: na fase 2, o especial em linha de visao distante vira voo rasante telegrafado em linha reta, causando dano se atravessar o player e reposicionando o boss
- **Lich fase 2**: quando o especial esta em cooldown, o Lich tambem tenta fugir do player em vez de ficar trocando hit parado
- **Responsividade**: canvas Phaser continua em escala FIT, agora centralizado automaticamente no viewport
- `src/core/Action.ts`, `src/systems/AISystem.ts`, `src/scenes/GameScene.ts`, `src/config/phaserConfig.ts`, `src/tests/systems/AISystem.test.ts`
- Typecheck passando; 243 testes passando

## [2026-04-26] ingest | Fase 14 finalizada - Equipamento, arco e artefatos

- **14.1 Comparacao de equipamento**: ao pisar em upgrade melhor que o atual, o jogo abre overlay com comparacao e permite equipar com Enter ou manter com Esc
- **14.2/14.4 Arco revisado**: arco agora tem tier, bonus ranged proprio, HUD/inventario exibem bonus e modo, e [V] alterna entre auto/melee/ranged
- **Disparo automatico**: em modo auto/ranged, mover na direcao de um inimigo visivel em linha de tiro dispara o arco sem entrar na mira manual
- **14.7 Artefatos finais**: Forca concede +20% ATK permanente; Aprimoramento sobe o tier da arma equipada; Aljava gera flecha especial a cada 5 turnos
- `src/entities/Item.ts`, `src/entities/PlayerProgress.ts`, `src/scenes/GameScene.ts`, `src/scenes/GameHUD.ts`, `src/tests/entities/Item.test.ts`
- Typecheck passando; 242 testes passando

## [2026-04-26] ingest | Fase 14.6 - Pocoes novas e doses P/M/G

- **14.6 Pocoes novas**: adicionadas `potion_shield` e `potion_agility`, com texturas, cores, loja, drops e contadores no progresso/HUD
- **Escudo**: concede 8 HP temporario; absorve dano de ataques, criticos, armadilhas e fogo persistente antes do HP real
- **Agilidade**: reduz o cooldown efetivo do rolamento por 3 acoes do player, acumulando com botas e respeitando minimo de 1 turno
- **Tanque/Furia**: tanque agora usa 5 s conforme roadmap; furia segue em 5 s; HUD/inventario exibem os novos consumiveis
- **Tamanhos P/M/G**: pocoes no chao usam doses de 1/2/3 via `quantity`; pickups adicionam a quantidade ao estoque
- `src/entities/Item.ts`, `src/entities/PlayerProgress.ts`, `src/entities/Shop.ts`, `src/entities/loot.ts`, `src/entities/spawnItems.ts`, `src/scenes/BootScene.ts`, `src/scenes/GameScene.ts`, `src/scenes/GameHUD.ts`, `src/config/colors.ts`, `src/tests/entities/Item.test.ts`, `src/tests/entities/shop.test.ts`, `src/tests/entities/loot.test.ts`
- 241 testes passando

## [2026-04-26] ingest | Fase 14.3 - Capacete e botas

- **14.3 Novos slots de equip**: adicionados `iron_helmet` e `swift_boots` como itens equipaveis com tier, textura, loja, sala de tesouro e drops
- **Capacete**: concede DEF por tier e reduz chance de critico inimigo; ataques inimigos agora podem critar, usando RNG deterministico da run
- **Botas**: reduzem o cooldown efetivo do rolamento, respeitando minimo de 1 turno
- Inventario e HUD passam a exibir capacete/botas, bonus de crit e reducao de roll
- `src/entities/Item.ts`, `src/entities/PlayerProgress.ts`, `src/entities/Shop.ts`, `src/entities/loot.ts`, `src/scenes/BootScene.ts`, `src/scenes/GameScene.ts`, `src/scenes/GameHUD.ts`, `src/config/colors.ts`, `src/tests/entities/Item.test.ts`, `src/tests/entities/shop.test.ts`
- 238 testes passando

## [2026-04-26] ingest | Fase 14.X.C/E - Saida de boss e padroes finais do Lich

- **14.X.C.6 Saida so apos boss**: em andares de boss, o tile `EXIT` deixa de existir logicamente no inicio; ao matar Lich/Dragao, o centro da arena vira `EXIT` com textura/particulas
- **14.X.E.6 Spread do Lich**: fase 1 ganha action `"spread"` com projeteis diagonais telegrafados por 0.8 s
- **14.X.E.7 Curse do Lich**: fase 2 ganha action `"curse"` com AOE de raio 5, dano telegrafado e lentidao no player por 3 acoes
- **14.X.E.9 Dragao agressivo**: cooldown base do Dragao em combate reduzido para 0.6 s, mantendo o folego como parada especial
- **14.X.B.2/B.3/B.4 confirmados**: caixas ja dropam apenas `potion_hp`, `potion_fury`, `potion_tank`; cura de `potion_hp` permanece fixa em 8 HP
- `src/core/Action.ts`, `src/scenes/GameScene.ts`, `src/scenes/GameHUD.ts`, `src/systems/AISystem.ts`, `src/tests/systems/AISystem.test.ts`
- 235 testes passando

## [2026-04-26] ingest | Fase 14.X.B/D/E — Loja, patrulha e bosses revisados (lote 1)

- **14.X.B.1 Proteção contra downgrade**: pickups de arma/armadura/arco não substituem equipamento igual ou melhor; o item é ignorado com aviso no log
- **14.X.B.5 Estoque múltiplo na loja**: consumíveis e flechas podem aparecer em pilhas de 2–3 unidades; compra adiciona a pilha ao estoque do player
- **14.X.D.6 Patrulha de inimigos**: inimigos comuns fora da visão/LOS do player caminham aleatoriamente dentro da própria sala
- **14.X.E.1/E.8 HP base elevado**: Lich usa 300 HP no depth 5 e escala ×1.5 por aparição; Dragão usa 500 HP no depth 10 e escala ×1.6 por aparição
- **14.X.E.2/E.3/E.4/E.5 Lich revisado parcial**: Lich teleporta ao entrar na fase 2, fase 1 invoca/foge do player, invocação dupla respeita limite de 10 esqueletos, fase 2 usa cooldown base 0.55 s
- **14.X.E.10 Fogo persistente do Dragão**: tiles do breath ficam em chamas por 10 s e causam 2 dano por segundo a quem atravessar/parar no tile
- `src/entities/Shop.ts`, `src/entities/spawnBoss.ts`, `src/scenes/GameScene.ts`, `src/systems/AISystem.ts`, `src/tests/entities/shop.test.ts`, `src/tests/entities/spawnBoss.test.ts`, `src/tests/systems/AISystem.test.ts`
- 233 testes passando

## [2026-04-26] ingest | Fase 14.X.A + 14.X.C.5 — HUD/visual e fonte pré-boss

- **14.X.C.5 Sala de boss com fonte garantida**: em andares de boss, a sala conectada antes da arena vira sala de fonte garantida; ela é reservada antes do sorteio de tesouro/mercador
- **14.X.A.1 Centralizar sprites de inimigos**: inimigos renderizam com `setOrigin(0.5)` e coordenada no centro do tile; summons também usam centro
- **14.X.A.2 Tocha ilumina área ao redor**: raio local aumentado para 3 tiles com falloff quente no fog
- **14.X.A.3 Minimapa permanente na HUD**: adicionado minimapa fixo no canto inferior-direito com tiles explorados/visíveis, player, inimigos visíveis e saída revelada
- **14.X.A.4 Buffs ativos em tempo real**: buffs ATK/DEF agora decrementam por `dt` no `update()` e HUD mostra segundos com 1 casa decimal
- **14.X.A.5 Diferenciação visual de entidades**: itens passam a usar textura circular (`makeCircleTile`); inimigos continuam com leitura quadrada
- `src/scenes/GameScene.ts`, `src/scenes/GameHUD.ts`, `src/scenes/BootScene.ts`
- 230 testes passando

## [2026-04-26] ingest | Fase 14.X.C.2–C.4 — Fonte, barraca e loot de chão

- **14.X.C.2 Fonte como lago 3×3**: sala de fonte agora gera 9 props `"fountain"` ao redor do centro; pisar em qualquer tile abre o overlay
- Usar a fonte consome/desativa todos os tiles do lago para impedir reutilização por outro tile
- **14.X.C.3 Comerciante em barraca 2×2**: adicionado prop decorativo `"merchant_tent"` com textura própria; interação continua no tile central do mercador
- Salas de fonte e comerciante não recebem props aleatórios para preservar a leitura visual da estrutura especial
- **14.X.C.4 Salas com mobs sem loot de chão**: `GameScene` não chama mais `spawnItems()` para espalhar itens em salas comuns; loot de chão fica concentrado em tesouro, arena, drops, caixas e loja
- `src/entities/Prop.ts`, `src/config/colors.ts`, `src/scenes/BootScene.ts`, `src/scenes/GameScene.ts`
- 230 testes passando

## [2026-04-26] ingest | Fase 12.5 + 14.X.C.1 — Sala exclusiva de boss e salas especiais limpas

- **12.5 Sala exclusiva de boss**: `generateDungeon({ bossRoom: true })` adiciona arena fixa 14×12 no lado direito, reservada contra sobreposição com salas comuns
- Sala de boss tem corredor único de entrada, não recebe pilares internos e usa o centro como tile EXIT; em andares de boss o EXIT continua oculto até o boss morrer pelo fluxo já existente
- `GameScene` ativa `bossRoom` em `depth % 5 === 0`; `spawnBoss` passa a preferir essa sala fixa por ser a maior não-entrada
- Itens de chão não aparecem mais na sala do boss porque `spawnItems` agora recebe `skipRoomIndices`
- **14.X.C.1 Salas especiais sem inimigos**: fonte, tesouro e mercador agora são escolhidos preferencialmente em salas 6×6+ e entram no `skipRooms` de inimigos/itens
- `src/world/DungeonGenerator.ts`, `src/scenes/GameScene.ts`, `src/tests/world/DungeonGenerator.test.ts`, `src/tests/entities/spawnBoss.test.ts`
- 230 testes passando

## [2026-04-26] ingest | Fase 11.5 — Rolamento do player

- **11.5 Rolamento [Z]**: player rola 2 tiles na direção atual/última direção válida
- Rolamento atravessa inimigos no primeiro tile, mas não atravessa paredes nem caixas; também não termina em tile ocupado por inimigo
- Cooldown de 3 turnos com feedback no log e contador na HUD
- Movimento por rolamento reutiliza o fluxo normal de turno: cooldown do player, decremento de buffs, FOV, pickup, props especiais, arena e saída
- `src/systems/RollSystem.ts` — regra pura para calcular destino do rolamento
- `src/tests/systems/RollSystem.test.ts` — 5 testes cobrindo distância, paredes, inimigos/landing e bloqueio por caixa
- Ajustes de typecheck: `BootScene` remove opção Phaser obsoleta `add`; partículas agora aplicam depth via `setDepth`
- 226 testes passando

## [2026-04-25] ingest | Fase 14.X — Balanceamento e melhorias urgentes (lote 1)

- **14.X.D.5 Pausa total nos overlays**: `tickEnemies`, `tickPendingAttacks` e `tickProjectiles` param enquanto inventário, mapa, fonte ou loja estão abertos — getter `anyOverlayOpen` centraliza a guarda
- **14.X.D.2 Cooldown inicial menor**: inimigos agem em 0.1–0.3 s ao aparecer (antes: até 1 ciclo completo staggered)
- **14.X.D.4 HP base aumentado**: goblin 6→10, orc 14→20, troll 20→30, skeleton 8→12
- **14.X.D.3 Scaling HP/ATK por andar**: +10% HP e +5% ATK a cada 3 andares via `scaleConfig()` em `spawnEnemies.ts`
- **14.X.D.1 Bump sem contra-ataque imediato**: ao atacar inimigo por colisão, cooldown do inimigo é resetado para o ciclo completo — elimina retaliação imediata no mesmo frame
- **14.X.B.2/3 Caixas só dropam poções**: pool ajustado para `[potion_hp (×3), potion_fury, potion_tank]`
- **14.X.C.6 Saída revelada ao matar boss**: em andares de boss o tile EXIT aparece como FLOOR; ao matar boss (`killEnemy`), `revealExit()` troca a textura para EXIT e spawna partículas douradas
- `src/entities/Enemy.ts` — HP base ajustado
- `src/entities/spawnEnemies.ts` — `scaleConfig()` adicionada
- `src/scenes/GameScene.ts` — `anyOverlayOpen`, cooldown inicial, destroyBox pool, bump cooldown reset, `exitGO`, `exitRevealed`, `revealExit()`
- 221 testes passando

## [2026-04-25] ingest | Fase 14.5 — Flechas especiais (fogo e veneno)

- **Flecha de fogo**: splash 3 dano fixo nos 4 tiles cardeais do alvo (ignora defesa); tecla [X] cicla tipo
- **Flecha venenosa**: aplica `poisonTurns=4` / `poisonDmg=2` ao inimigo; ticks no próprio timer do inimigo; morte por veneno concede XP/ouro normalmente
- **Extração `killEnemy()`**: lógica de morte (XP, ouro, level up, loot, partículas, fadeout) extraída de `performAttack` para método reutilizável; usado também pelo tick de veneno
- **`consumeArrow()`**: helper que consome o tipo selecionado com fallback automático para "normal" quando estoque acaba
- **`cycleArrow()`**: tecla [X] cicla normal → fogo → veneno → normal com feedback no log
- Flechas encontradas: drops de skeleton (30%), loot garantido de lich (`arrow_poison`) e dragon (`arrow_fire`); 3 unidades por pickup
- Shop inclui `arrow_fire` e `arrow_poison` a 10 de ouro cada
- `src/entities/Item.ts` — `ItemKind` + `ITEM_DISPLAY_NAMES` atualizados
- `src/entities/Enemy.ts` — campos `poisonTurns`, `poisonDmg` adicionados
- `src/entities/PlayerProgress.ts` — campos `arrowsFire`, `arrowsPoison` adicionados
- `src/entities/Shop.ts` — preços ajustados (+50%), arrows no pool
- `src/entities/loot.ts` — arrows em skeleton/lich/dragon
- `src/scenes/BootScene.ts` — TEX.ARROW_FIRE, TEX.ARROW_POISON
- `src/scenes/GameHUD.ts` — `selectedArrow` em HUDState, display de tipo/contagem no bowText
- `src/scenes/GameScene.ts` — `selectedArrow`, `keyX`, `consumeArrow`, `cycleArrow`, `fireArrowSplash`, `applyPoison`, poison tick em `tickEnemies`
- `docs/roadmap-futuro.md` — Fase 14.X adicionada (29 melhorias urgentes em 5 subsecções)
- 221 testes passando (0 novos, 0 quebrados)

## [2026-04-25] manutencao | Refactoring GameScene + Fase 14 (Inventário e Itens)

### Refactoring (pre-Fase 14)
- **GameScene.ts** reduzido de 1740 → 1448 linhas por extração de responsabilidades
- **`src/utils/grid.ts`** — `bresenhamLine` extraída (pura, sem Phaser)
- **`src/entities/Shop.ts`** — `SHOP_PRICES`, `generateShopItems`, `ShopItem` extraídos
- **`src/systems/AttackPatterns.ts`** — `buildAttackTiles` extraída (padrões goblin/orc/troll)
- **`src/scenes/GameHUD.ts`** — gerenciamento da HUD em classe própria com `HUDState`
- **`src/scenes/OverlayManager.ts`** — sobreposições (fonte, mercador, inventário)
- Magic numbers → constantes nomeadas (BUFF_ATK, BOSS_ZOOM_IN, PROJ_SPEED_TILES, etc.)
- Switch-case de lookup → `Record<EnemyKind/ItemKind/PropKind, V>` (ENEMY_COOLDOWN_S, ITEM_TEX_MAP, etc.)
- 26 novos testes criados (9 grid, 6 shop, 11 AttackPatterns) — 221 total

### Fase 14 (parcial)
- **14.4 Dual weapon**: `Equipped` agora tem `melee: MeleeKind|null` + `ranged: "bow"|null` (separados)
- **14.1 Inventário [I]**: overlay com equipamentos + contagem de poções; fecha com [I] ou [Esc]
- **14.6 Novas poções**: `potion_fury` (+3 ATK por 5 turnos, tecla [E]) e `potion_tank` (+2 DEF por 8 turnos, tecla [R])
- Novas texturas: `POTION_FURY` (laranja) e `POTION_TANK` (azul)
- `PlayerProgress`: campos `potionsFury`, `potionsTank` adicionados
- Shop e loot pool incluem novos tipos de poção

### Arquivos modificados
- `src/config/colors.ts` — cores POTION_FURY, POTION_TANK
- `src/entities/Item.ts` — ItemKind + potion_fury/tank, MeleeKind exportado
- `src/entities/PlayerProgress.ts` — Equipped reestruturado, potionsFury/Tank adicionados
- `src/entities/Shop.ts` — SHOP_PRICES e pool atualizados
- `src/scenes/BootScene.ts` — TEX.POTION_FURY/TANK + makeTile
- `src/scenes/OverlayManager.ts` — drawInventory()
- `src/scenes/GameHUD.ts` — HUDState ampliado, meleeText, layout atualizado
- `src/scenes/GameScene.ts` — chaves [I][E][R], equipMelee/equipRanged, tryUseFuryPotion/TankPotion

---

## [2026-04-25] ingest | Fase 13.B + 13.X — Salas especiais e melhorias de gameplay

### Fase 13.B — Salas especiais
- **13.7 Fonte**: sala com prop `"fountain"` (~); ao pisar exibe overlay [H] curar HP total | [B] +3 ATK por 10 turnos; uso único; buff decrementado a cada ação do player
- **13.8 Arena**: sala garantida com 3 inimigos (skeleton/orc/troll); ao limpar todos, recompensa (sword + chain_mail + potion) aparece no centro
- **13.6 Mercador**: prop `"merchant"` ($) em sala dedicada; overlay com 3 itens aleatórios; moeda = ouro ganho por kills (xpValue/2 por kill); teclas [1][2][3] para comprar

### Fase 13.X — Melhorias urgentes
- **13.X.1/13.X.6 Boss scaling**: HP do boss escala +50% por tier (depth/5); ATK +2/tier; DEF +1 a cada 2 tiers; cooldown de habilidades especiais reduzido em andares mais altos
- **13.X.2 IA preditiva**: Goblin mira na direção em que o player se movia; Orc faz sweep de 3 tiles perpendicular ao eixo de ataque; Troll ataca todos os 8 tiles ao redor
- **13.X.3 Props com contexto**: tochas nos cantos das salas; caixas agrupadas num canto; armadilhas em cluster de 1-2 tiles adjacentes
- **13.X.4 Saída bloqueada**: não permite descer enquanto boss (Lich/Dragão) estiver vivo
- **13.X.5 Sala da saída sem inimigos**: a sala contendo o tile EXIT é adicionada ao skipRooms de enemies
- **13.X.7 Lich teleporte**: quando HP < 30% e em fase 2, o Lich se teleporta para tile livre na boss room; nova action `"teleport"` em Action.ts + LichAIContext.teleportTarget
- **13.X.7 Dragão breath telegrafado**: fôlego do dragão vira PendingAttack de 0.9s (linha de tiles vermelhos) em vez de imediato; som e visual disparam ao resolver
- **13.X.8 Escala visual**: dragon 1.5×, troll 1.3×, lich 1.25×, orc 1.15× (setScale no GO)
- **Sistema de ouro**: `progress.gold` adicionado a `PlayerProgress`; cada kill += ceil(xpValue/2) ouro; exibido na HUD

### Arquivos modificados
- `src/core/Action.ts` — novo `"teleport"` action
- `src/entities/PlayerProgress.ts` — campo `gold`
- `src/config/colors.ts` — FOUNTAIN_FILL/BORDER, MERCHANT_FILL/BORDER
- `src/scenes/BootScene.ts` — TEX.FOUNTAIN (`~`), TEX.MERCHANT (`$`)
- `src/entities/Prop.ts` — PropKind + `"fountain"` | `"merchant"`
- `src/entities/spawnBoss.ts` — `scaleBossConfig()`, boss scaling por depth
- `src/entities/spawnProps.ts` — reescrito com placement contextual (corners/clusters)
- `src/systems/AISystem.ts` — `teleportTarget` em LichAIContext, teleport em `decideLich`
- `src/scenes/GameScene.ts` — todas as features acima

## [2026-04-25] ingest | Projéteis para inimigos ranged

- Skeleton e Lich agora disparam um projétil visível que viaja em linha reta até a posição do player no momento do disparo; dano aplica somente ao chegar — player pode desviar se mover antes do impacto
- Velocidade do projétil: 10 tiles/s (mínimo 120 ms); cor amarela para skeleton, roxa para lich
- Ataques melee (goblin, orc, troll) continuam usando o tile vermelho telegrafado (0.6 s) — sem mudança
- `src/scenes/GameScene.ts`: nova `interface Projectile`, campo `this.projectiles[]`, métodos `launchProjectile()` e `tickProjectiles()`, bloco `"attack"` em `tickEnemies` separado entre melee e ranged
- Projéteis cancelados ao descer de andar (`.go.destroy()` + limpeza do array)

## [2026-04-25] ingest | Fase 13 — Estruturas e Salas Especiais

- **13.4 Muros internos**: `DungeonGenerator` carva 1–2 pilares em salas com w≥6 e h≥6; eixo central da sala é preservado para corredores
- **13.3 Tochas**: prop `"torch"` — decorativa + expande FOV +1 em todos os 8 tiles adjacentes quando visível (`VisibilityMap.forceVisible`)
- **13.1 Caixas**: prop `"box"` — bloqueia passagem de player e inimigos; 1 ataque destrói; 40% de chance de dropar item; inclui animação de escala + fade
- **13.2 Armadilhas**: prop `"trap"` — invisível até FOV alcançar; 4 de dano fixo ao pisar; uso único (some ao disparar)
- **13.5 Sala de tesouro**: 1 sala aleatória por andar (exceto entrada e sala de boss) sem inimigos + 3 itens garantidos de tipos variados
- `src/entities/Prop.ts`: novo arquivo — tipo `PropKind`, interface `Prop`, constante `TRAP_DAMAGE`
- `src/entities/spawnProps.ts`: novo arquivo — `spawnProps()` com probabilidades por sala
- `src/world/Visibility.ts`: método público `forceVisible(x, y)` adicionado
- `src/scenes/BootScene.ts` + `colors.ts`: texturas e cores para BOX, TRAP, TORCH

## [2026-04-25] ingest | Fase 12 — Mapa e Geração

- **12.1 Mapa global [M]**: overlay com toda a planta do andar (tiles + inimigos vermelho + player azul). Tecla M abre/fecha; Esc também fecha. Jogo pausa (enemigos e telegrafes congelam) enquanto mapa está aberto
- **12.2 Salas maiores**: `roomMaxSize` 8 → 12 no `DungeonGenerator`
- **12.3 Saída aleatória**: exit agora sorteada entre qualquer sala exceto a entrada (`rng.pick(rooms.slice(1))`)
- **12.4 Pathfinding noise**: 20% de chance de desvio aleatório quando inimigo está a mais de 4 tiles do player; evita perseguição perfeita
- Tecla M era mute; mute movida para N. HUD atualizado (`(N) MUDO`)

## [2026-04-25] ingest | Sistema de combate real-time com ataques telegrafados

- `src/scenes/GameScene.ts`: removido `runEnemyTurns()` síncrono; substituído por `tickEnemies(dt)` com timers independentes por inimigo (Goblin 0.55 s, Orc 0.80 s, Troll 1.00 s, Skeleton 0.65 s, Lich 0.90 s, Dragão 1.10 s)
- Cooldowns iniciais staggered via `lootRng.next()` para evitar ação simultânea
- Interface `PendingAttack` + `tickPendingAttacks(dt)`: ataques ficam pendentes 0.6 s; player pode desviar movendo o personagem durante o telegraph
- `drawTelegraphs()`: tile vermelho com alpha crescente (0.15→0.70) + barra laranja de 4 px preenchendo na base; só renderiza em tiles visíveis (FOV)
- Ataques especiais de boss (AOE, fôlego, summon) continuam imediatos
- `scheduleGameOver()`: guard contra `endGame()` duplicado
- Flag `descending` cancela telegrafes ao descer de andar
- `CLAUDE.md`: seção de arquitetura atualizada para documentar o novo modelo real-time

## [2026-04-25] manutencao | Bug fixes + melhorias de código (sessão anterior)

- **Bug HP reset**: `PlayerProgress` agora persiste `hp/maxHp/attack/defense`; `buildFloor()` reconstrói player com stats salvos; `descend()` e `levelUp()` os atualizam
- **Bug menu centralizado**: `phaserConfig` → `autoCenter: NO_CENTER`; `TitleScene` Y offset ajustado
- **Magic numbers**: criados `src/config/colors.ts` (COLOR + TEXT_COLOR) e `src/config/ui.ts` (FONT_FAMILY, FOG_MAX_ALPHA, FOG_EXPLORED_ALPHA, PULSE_DURATION); todas as cenas atualizadas
- **Testes**: movidos para `src/tests/{entities,systems,ui,utils,world}/`; `vitest.config.ts` atualizado; imports relativos corrigidos
- **Reusabilidade**: `itemDisplayName()` extraído para `Item.ts`; método privado `itemTexKey()` criado em `GameScene`; `applyPulseAnimation` disponível via `src/config/ui.ts`
- **Roadmap**: criado `docs/roadmap-futuro.md` com Fases 11–17 estruturadas

## [2026-04-24] manutencao | Criação de CLAUDE.md e log.md

- `CLAUDE.md` criado com comandos de desenvolvimento e arquitetura de alto nível
- `log.md` criado como registro append-only de alterações
