# Log do Vault

> Append-only. Nunca deletar entradas. Novas entradas sempre no topo.
> Prefixo: `## [YYYY-MM-DD] tipo | descrição`
> Tipos: `ingest`, `query`, `lint`, `decisao`, `manutencao`

---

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
