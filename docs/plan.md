# Plano de Desenvolvimento — Combat Overhaul + Balance

Ordem de execução: Fase 1 → 1.5 → 1.6 → 2 → 2B → 6 → 3 → 4 → 5

---

## FASE 1 — Combat Rhythm

**Objetivo**: mudar o feeling fundamental — cada ação tem peso.

### 1.1 Player Action Weight
- `src/entities/Player.ts` — `PLAYER_TURN_COOLDOWN`: 0.12 → 0.22s
- `src/scenes/PlayerActionSystem.ts` — adicionar `meleeAttackLock: number = 0`
  - Ao atacar melee: `meleeAttackLock = 0.30s`
  - Durante lock: pode mover mas NÃO pode atacar

### 1.2 Enemy Recovery State
- `src/entities/Enemy.ts` — novo campo `recoveryCooldown: number = 0`
- `src/config/gameConstants.ts` — nova constante `ENEMY_RECOVERY_S: Record<EnemyKind, number>`
  ```
  goblin: 0.35, orc: 0.55, troll: 0.80, skeleton: 0.45,
  archer: 0.40, ghost: 0.30, skeleton_triple: 0.55,
  skeleton_reaper: 0.65, necromancer: 0.50,
  goblin_king: 0.25, orc_king: 0.35, troll_king: 0.50, ghost_king: 0.25,
  lich: 0.30, dragon: 0.40,
  long: 0.45, fenghuang: 0.35, qilin: 0.55, pixiu: 0.50,
  nine_tail_fox: 0.30, nian: 0.60, nine_head_bird: 0.45,
  sun_wukong: 0.25, jiangshi: 0.30, kun: 0.50,
  ```
- `src/scenes/EffectsSystem.ts` — após ataque resolver: `attacker.recoveryCooldown = ENEMY_RECOVERY_S[kind]`
- `src/scenes/EnemyAI.ts` — se `enemy.recoveryCooldown > 0`: decrementa e skip ação
  - Tint visual: `go.setTint(0x888888)` durante recovery, limpar quando = 0
- `src/scenes/CombatManager.ts` — se `defender.recoveryCooldown > 0` e attacker é player → dano +25%

### 1.3 Telegraph Duration
- `src/config/gameConstants.ts` — `ATTACK_TELEGRAPH_S`: 0.60 → 0.75s

### 1.4 Visual Weight
- Player recebe hit: `shakeCamera` magnitude +20%
- Enemy recebe hit fatal: zoom 1.0 → 1.05 → 1.0 em 200ms
- Melee hit: `enemy.go.setTint(0xff4444)` por 0.15s

**Verificação Fase 1**:
- `npm run typecheck` zero erros
- `npm run test:run` todos passando
- Jogar 5 andares: mover+atacar tem peso perceptível
- Enemy fica cinza brevemente após atacar
- Ataque em recovery window faz dano maior

---

## FASE 1.5 — Anti-Correria

### 1.5.1 Room Lock
**Arquivo**: `src/scenes/GameScene.ts` (~linha 637)

No bloco `if (checkExit && floor.getTile(x,y) === Tile.EXIT)`:
```typescript
const exitRoom = this.floor.rooms.find(r => roomContains(r, x, y));
const alive = exitRoom
  ? this.enemies.filter(e => !e.isDead && roomContains(exitRoom, e.gridPos.x, e.gridPos.y))
  : [];
if (alive.length > 0) {
  this.log.push("Derrote os inimigos para sair!", "bad");
  return;
}
```
Visual: exit tile tint vermelho enquanto bloqueado, limpa ao matar último inimigo.

### 1.5.2 Enemy Spread
**Arquivo**: `src/systems/AISystem.ts`

Ao calcular próximo tile de movimento, filtrar tiles com ally:
```typescript
const candidates = adjacentPassable(pos, walkable)
  .filter(t => !ctx.enemies.some(e => e.gridPos.x === t.x && e.gridPos.y === t.y))
  .sort((a, b) => manhattan(a, playerPos) - manhattan(b, playerPos));
const step = candidates[0] ?? bestStep;
```

### 1.5.3 Spawn Rebalancing
**Arquivo**: `src/entities/spawnEnemies.ts`

| Fix | Mudança |
|-----|---------|
| Densidade | `depth 1-4: 0-2` / `5-9: 1-3` / `10-14: 1-4` / `15+: 2-5` |
| Mix de tipos | Se ≥3 inimigos: sortear 2 tipos e distribuir |
| ATK scaling | `+5%/tier` → `+10%/tier` |
| DEF scaling | DEF estava 0 → `+8%/tier` |
| Elite chance | Flat 12% → escala `8% + 2%/5floors`, cap 25% |

Testes: criar `src/tests/entities/spawnEnemies.test.ts`

### 1.5.4 Economy Fix
- `src/entities/Shop.ts:71` — multiplicador de preço: `1 + tier*0.5` → `1 + min(tier,4)*0.35` (cap 2.4×)
- `src/entities/loot.ts` + `Shop.ts` — variantes de poção por depth:
  - depth 1-7: `potion_hp` (base)
  - depth 8-14: `potion_hp_2` (cura ×1.8)
  - depth 15+: `potion_hp_3` (cura ×2.8)
- `src/entities/PlayerProgress.ts` — `MAX_POTIONS = 5`
- `src/entities/Shop.ts:70` — stack chance: 45% → 20%, maxStack: 4 → 2

**Verificação Fase 1.5**:
- Sala com inimigos → tentar exit → log aparece
- 4 goblins: chegam por lados diferentes
- depth 15: sala tem 3-5 inimigos de 2 tipos
- `npm run typecheck` + `npm run test:run`

---

## FASE 1.6 — Salas Especiais

**2 novos tipos de sala**, 1 de cada por floor:

| Tipo | Depth | Conteúdo | Recompensa |
|------|-------|----------|-----------|
| Elite Room | 5+ | 1 elite garantido + 1 comum | +50% gold drop |
| Density Room | 8+ | max enemies para tier | chest com item garantido |

`spawnEnemies` recebe parâmetro `roomKind: "normal" | "elite" | "density"`.

**Arquivos**:
- `src/entities/spawnEnemies.ts` — parâmetro `roomKind`
- `src/scenes/FloorBuilder.ts` — selecionar salas especiais por `rng.int`
- `src/scenes/MapRenderer.ts` — ícone de porta diferente (crânio / chamas)

---

## FASE 2 — Enemy Behavioral Uniqueness

### 2.1 Novos Action Kinds (`src/core/Action.ts`)
```typescript
| "dash_attack"    | "knockback_slam" | "ground_stomp"
| "bone_spear"     | "wail"           | "suppression"
| "curse_hex"
```

### 2.2 Novos Tile Builders (`src/systems/AttackPatterns.ts`)
- `buildDashAttackTiles(pos, dir, dist=2)`
- `buildKnockbackSlamTiles(pos, target)`
- `buildGroundStompTiles(pos)` — 8 vizinhos
- `buildBoneSpearTiles(pos, dir, len=3)`
- `buildWailTiles(pos, radius=2)`
- `buildSuppressionTiles(pos, target)`

### 2.3 Comportamentos por inimigo (`src/systems/AISystem.ts`)

| Inimigo | Novo comportamento |
|---------|--------------------|
| Goblin | `dash_attack` (dist 2-3, cd=4) + packBonus ATK+1 se ally adjacente |
| Orc | nova `decideOrc`: `knockback_slam` adjacente (cd=3) |
| Troll | nova `decideTroll`: `ground_stomp` se HP<50% (cd=5) |
| Skeleton | retreat se player adjacente; `bone_spear` dist 3-5 (cd=4) |
| Archer | retreat se dist 1-2; `suppression` dist 3-5 (cd=4) |
| Ghost | `wail` dist≤3 (cd=5) |
| Necromancer | `curse_hex` dist≤4 (cd=7) alternando com revive |

### 2.4 Resolvers (`src/scenes/EnemyAI.ts`)
- `resolveDashAttack` — enemy.gridPos muda antes do PendingAttack
- `resolveKnockbackSlam` — knockback player em EffectsSystem
- `resolveGroundStomp`, `resolveBoneSpear`, `resolveWail`, `resolveSuppression`
- `applyKnockback(direction)` em `PlayerActionSystem.ts`

**Testes**: `src/tests/systems/AISystem.test.ts` — casos para cada novo `decide*`

---

## FASE 2B — Boss Overhaul

**Objetivo**: cada boss com 5-10 ataques distintos, 3 fases com mecânicas novas por fase.

### Novos Tile Builders necessários (`src/systems/AttackPatterns.ts`)

| Builder | Descrição |
|---------|-----------|
| `buildArcTiles(pos, dir, width=3)` | Arco frontal |
| `buildBounceLineTiles(pos, dir, len, bounces=1)` | Linha que ricocheia |
| `buildSquareTiles(pos, radius)` | N×N centrado |
| `buildParallelLinesTiles(pos, dir, count=3, gap=1)` | Linhas paralelas |
| `buildTsunamiTiles(room, dir)` | Largura total da sala |
| `buildDeathCoilTiles(pos, t1, t2)` | 2 pontos separados |
| `buildMineFieldTiles(pos, count, rng, room)` | Tiles aleatórios |
| `buildScatterTiles(room, coverage, rng)` | % da sala random |

### Novos Status Effects (`src/scenes/BuffSystem.ts`)

| Status | Efeito |
|--------|--------|
| `stunned` | Player não age por N turns |
| `feared` | Player forçado a mover AWAY |
| `rigidity` | Próximo move custa 2 turns |
| `burning_tile` | Tile dano se pisado (ambiental) |
| `rubble_tile` | Tile bloqueia movimento (ambiental) |

---

### GOBLIN KING (depth 5) — 3 fases, 9 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-60% | Melee, Summon, Rush, **Rock Throw**, **War Cry** |
| 2 | 60-30% | + **Double Strike**, **Mine Field** |
| 3 | 30-0% | + **Frenzy**, **Sacrifice** |

- **Rock Throw**: ranged 5 tiles, cria rubble por 4s
- **War Cry**: instant, buffa ATK+2 de todos goblins vivos por 3 turns
- **Double Strike**: 2 PendingAttacks no mesmo tile com 0.3s gap
- **Mine Field**: 3 bomb tiles aleatórios, explodem 2s após player pisar (radius 1)
- **Frenzy**: CD base → 0.25s por 4 turns, sem CD especial
- **Sacrifice**: mata goblin adjacente + cura 20 HP (precisa minion vivo)

---

### GHOST KING (depth 10) — 3 fases, 9 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-60% | Haunt, **Soul Drain**, **Poltergeist** |
| 2 | 60-30% | + **Wail AoE**, **Spirit Split**, **Possession** |
| 3 | 30-0% | + **Wraithform**, **Banshee Shriek** |

- **Soul Drain**: ranged 4 tiles, cura Ghost King em 50% do dano
- **Poltergeist**: lança prop em linha 5 tiles; sem prop → debris voador
- **Wail AoE**: radius 3, aplica slow 2 turns
- **Spirit Split**: 2 clones espectrais por 3 turns (só original toma dano)
- **Possession**: revive 1 inimigo morto na sala por 5s
- **Wraithform**: invulnerável 2.5s + teleporta + próximo Haunt ×2. Flag `wraithCharged`
- **Banshee Shriek**: AoE radius 5, telegraph 0.4s (curto) — shake de câmera como aviso

---

### SUN WUKONG (depth 15) — 3 fases (KEEP), 10 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-66% | Melee, Summon, **Staff Spin**, **Cloud Step** |
| 2 | 66-33% | Rush, Teleport, **Staff Extend**, **72 Clones** |
| 3 | 33-0% | Transform, **Havoc**, **Golden Staff Slam** |

- **Staff Spin**: radial radius 1, CD=4. Força player manter distância
- **Cloud Step**: teleporta + deixa cloud dano radius 1 por 2s no tile de origem
- **Staff Extend**: linha 6 tiles, telegraph 0.45s (rápido), CD=3
- **72 Clones**: 3 clones independentes por 4 turns; só o original toma dano (tint sutil ao ser acertado)
- **Havoc**: 4 Staff Extends simultâneos em 4 direções cardinais
- **Golden Staff Slam**: AoE radius 4, telegraph 1.8s, dano 3× base, shake máximo

---

### ORC KING (depth 20) — 3 fases, 11 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-60% | Melee, AoE, **Hurl Boulder**, **Battle Cry**, **Summon Orcs** |
| 2 | 60-30% | Charge, **Cleave Arc**, **Ground Shatter**, **Adrenaline Rush** |
| 3 | 30-0% | + **Rampage**, **Call to Arms** |

- **Hurl Boulder**: ranged 5 tiles, cria rubble por 5s (bloqueia LOS)
- **Battle Cry**: instant, ATK+3 por 3 turns
- **Summon Orcs**: spawna 1-2 orcs, CD=5
- **Cleave Arc**: arco 3 tiles frontal (`buildArcTiles`), CD=3
- **Ground Shatter**: 5 tiles aleatórios próximos, explodem sequencialmente 0.8s + 0.2s gap
- **Adrenaline Rush**: once-per-fight — cura 25 HP quando HP < 40%
- **Rampage**: melee em TODOS adjacentes, repete no próximo turn. 2 telegraph bars
- **Call to Arms**: 3 orcs + 1 elite orc, ativa 1× apenas

---

### LICH (depth 25) — 3 fases (era 2), 13 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-60% | Spread, Summon, Barrier, **Frost Nova**, **Soul Rip** |
| 2 | 60-30% | Teleport, Hex, Curse, **Necro Surge**, **Death Coil** |
| 3 | 30-0% | AoE, **Triple Cast**, **Bone Prison**, **Phylactery** |

- **Frost Nova**: AoE radius 3, dano + slow forte 2 turns
- **Soul Rip**: ranged 6 tiles, cura Lich em 50% do dano
- **Necro Surge**: levanta 2 últimos inimigos mortos na sala (3 turns). Requer `recentDeaths[]` em GameScene
- **Death Coil**: ricochete — atinge tile A e tile B não adjacentes (buildDeathCoilTiles)
- **Triple Cast**: 3 PendingAttacks simultâneos (Spread + Curse + Summon), CD=6
- **Bone Prison**: walls 3×3 ao redor do player, TTL=3s, destruíveis (1 hit cada)
- **Phylactery**: tile spawna no canto da sala ao iniciar fight. Se player destruiu → Lich morre normal. Se não destruiu → Lich revive 1× com 30 HP + invulnerável 2s

---

### JIANGSHI (depth 30) — 3 fases, 12 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-60% | Melee, Jump, **Qi Drain**, **Rigidity Aura**, **Hop Combo** |
| 2 | 60-30% | + **Blood Missile**, **Summon Jiangshi**, **Curse Defense** |
| 3 | 30-0% | + **Undying**, **Blood Nova**, **Stiffness Field** |

- **Qi Drain**: melee adjacente + cura 3 HP. Tint azul no hit
- **Rigidity Aura**: passivo — player adjacente gasta 2 turns no próximo move. Flag `rigidityActive`
- **Hop Combo**: 3 jumps consecutivos, último = ataque. buildJiangshiHopCombo
- **Blood Missile**: ranged 5 tiles direto, dano alto, CD=3
- **Summon Jiangshi**: spawna 1 jiangshi menor, CD=5
- **Curse Defense**: DEF player -2 por 3 turns
- **Undying**: ao atingir 0 HP → revive 1× com 20 HP + invulnerável 1.5s. Flag `usedUndying`
- **Blood Nova**: AoE radius 4, telegraph 0.5s (curto)
- **Stiffness Field**: todos moves do player custam 2 turns por 4 turns

---

### TROLL KING (depth 35) — 3 fases, 12 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-60% | Melee, Radial, **Rock Throw**, **Tree Smash**, Regen passivo |
| 2 | 60-30% | + **Earthquake**, **Boulder Roll**, **War Cry** |
| 3 | 30-0% | + **Earth Spike Floor**, **Giant Stomp**, Regen 2× |

- **Rock Throw**: ranged 6 tiles, cria rubble (mesmo builder Orc King / Goblin King)
- **Tree Smash**: linha 3 tiles (`buildLineTiles(pos, dir, 3)`), CD=3
- **Earthquake**: 35% de tiles da sala ficam "unstable" por 1s — dano leve se pisar. CD=6
- **Boulder Roll**: linha 8 tiles que ricocheia 1× na parede (`buildBounceLineTiles`)
- **War Cry**: ATK+2 de todos inimigos vivos na sala
- **Earth Spike Floor**: 60% da sala coberta por 2s. Safe tiles = adjacentes ao Troll (inversão: ficar perto protege)
- **Giant Stomp**: 3×3 AoE (`buildSquareTiles(pos, 1)`), dano massivo, telegraph 1.2s

---

### DRAGON (depth 40) — 3 fases (era 2), 13 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-66% | Melee, Breath, **Wing Gust**, **Claw Rake** |
| 2 | 66-33% | Charge, TailSweep, ArenaWaves, **Fire Trail**, **Inferno** |
| 3 | 33-0% | + **Dragon Roar**, **Multi-Breath**, **Meteor Rain** |

- **Wing Gust**: knockback player 2 tiles, sem dano. Disruptivo
- **Claw Rake**: arco 3 tiles frontal (`buildArcTiles`), CD=3
- **Fire Trail**: passivo fase 2 — tiles por onde Dragon passou ficam burning 3s
- **Inferno**: AoE radius 5, telegraph 1.5s, CD=6. Maior AoE do jogo
- **Dragon Roar**: stun player 1 turn (único stun do jogo), instant, CD=5
- **Multi-Breath**: 3 breath cones simultâneos (frente + ±45°), CD=5
- **Meteor Rain**: 3 meteoros sequenciais em tiles aleatórios, radius 2, telegraph 1.2s com 0.4s gap, CD=6

---

### KUN (depth 45) — 3 fases, 13 ataques

| Fase | HP% | Ataques |
|------|-----|---------|
| 1 | 100-60% | Melee, Wave, **Tidal Pressure**, **Whirlpool**, **Deep Current** |
| 2 | 60-30% | + **Sea Surge**, **Summon Sea Creatures**, **Crushing Depth**, **Tsunami** |
| 3 | 30-0% | + **Void Wave**, **Abyssal Pull**, **Tidal Apocalypse** |

- **Tidal Pressure**: AoE radius 3, knockback radial para fora do centro
- **Whirlpool**: 3 tiles aleatórios marcados, após 1s puxam player 1 tile se adjacente
- **Deep Current**: 3 linhas paralelas, gap de 1 tile entre elas — player passa pelo gap. `buildParallelLinesTiles`
- **Sea Surge**: checkerboard sala, alterna offset a cada uso
- **Summon Sea Creatures**: spawna 2 long/fenghuang
- **Crushing Depth**: DEF player -2 por 4 turns
- **Tsunami**: largura total da sala em linha, telegraph 2s. Safe: tile ao lado de Kun. `buildTsunamiTiles`
- **Void Wave**: linha cruzando sala inteira, telegraph 0.35s (mais rápido do jogo). CD=4
- **Abyssal Pull**: puxa player 3 tiles → Kun + melee imediato
- **Tidal Apocalypse**: 80% da sala, safe spots destacados em verde, telegraph 2s. Padrão muda a cada uso

---

## Arquivos Críticos Fase 2B

| Arquivo | Mudança |
|---------|---------|
| `src/systems/AISystem.ts` | Reescrever todos `decideBoss*` — 3 fases, 5-10 ataques |
| `src/scenes/BossActions.ts` | ~20 novos resolvers |
| `src/systems/AttackPatterns.ts` | 8 novos builders |
| `src/core/Action.ts` | ~35 novos action kinds |
| `src/config/gameConstants.ts` | Cooldowns e HP thresholds por boss |
| `src/scenes/BuffSystem.ts` | `stunned`, `feared`, `rigidity`, `burning_tile`, `rubble_tile` |
| `src/scenes/EnemyAI.ts` | Integrar novos resolvers + tile effects ambientais |
| `src/scenes/GameScene.ts` | `recentDeaths[]`, `dragonFireTrail`, `phylacteryTile` |

---

## FASE 3 — Class Identity

| Classe | Mecânica | Implementação |
|--------|----------|---------------|
| Guerreiro | Block: mover INTO inimigo telegrafando → absorve 60% dano + reflete 1 | PlayerActionSystem: blockMode |
| Arqueiro | Kite Shot: mover away + ranged no mesmo turno sem custo extra | PlayerActionSystem: auto-fire |
| Mago | Spell Combo: cada skill +1 comboStack (max 4), próximo dano ×(1 + stack×0.25) | AbilitySystem: comboStack |
| Samurai | Iaijutsu: primeiro ataque ao entrar sala → dano ×2 | GameScene: iaidoReady flag |
| Bardo | Cadência: atacar em ritmo fixo (N±1 turns) → próximo ATK+3 | CombatManager: lastAttackTurn |
| Bandoleiro | Sombra: 2+ turns parado → inimigos param de aggrear | EnemyAI: shadowMode skip |

---

## FASE 4 — Quest Agency

Novos tipos em `src/entities/Quest.ts`:
```typescript
| "no_damage"     // clear floor sem tomar dano
| "speed_floor"   // saída em ≤ N turns
| "weapon_only"   // N kills com melee/ranged específico
| "pacifist_room" // entrar e sair sem atacar
| "elite_hunt"    // matar 1 elite qualquer
```

`src/systems/QuestSystem.ts`:
- `notifyDamageTaken()`, `notifyTurnCount()`, `notifyWeaponKill()`, `notifyRoomCleared()`, `notifyEliteKill()`

---

## FASE 5 — Meta Mechanics

Novos upgrades em `src/systems/MetaProgress.ts`:

| ID | Label | Custo | Efeito |
|----|-------|-------|--------|
| `unlock_parry` | Aparada | 200 | Guerreiro: block reflete 2 dmg |
| `unlock_kite_range` | Kite Longo | 150 | Arqueiro: +1 tile de distância |
| `unlock_combo_cap` | Combo Letal | 300 | Mago: comboStack max 4→6 |
| `unlock_shadow_turns` | Sombra Profunda | 150 | Bandoleiro: shadow após 1 turn (era 2) |
| `unlock_relic_shop` | Mercado de Relíquias | 500 | Relíquias vendidas por 80g |
| `unlock_portal_early` | Portal Prematuro | 250 | Portal a partir de depth 5 (era 8) |

`src/scenes/UpgradeShopScene.ts`: seção "Mecânicas" separada de "Atributos".

---

## FASE 6 — Save System

`src/systems/SaveSystem.ts` (novo):
```typescript
interface RunSave { seed: number; depth: number; progress: PlayerProgress; timestamp: number }
export function saveRun(seed, depth, progress): void
export function loadRun(): RunSave | null
export function deleteSave(): void
export function hasSave(): boolean
```

- `src/scenes/GameScene.ts` — `descend()`: chamar `saveRun()`; `endGame()`: chamar `deleteSave()`
- `src/scenes/TitleScene.ts` — se `hasSave()`: adicionar `[C] Continuar` no menu
- `src/scenes/ClassSelectScene.ts` — se `continuing: true`: skip seleção, carrega `loadRun()`

---

## Mapa Completo de Arquivos

| Arquivo | Fases |
|---------|-------|
| `src/scenes/GameScene.ts` | 1, 1.5.1, 2B, 3, 4, 6 |
| `src/systems/AISystem.ts` | 1.5.2, 2, 2B |
| `src/entities/spawnEnemies.ts` | 1.5.3, 1.6 |
| `src/entities/Shop.ts` | 1.5.4 |
| `src/entities/loot.ts` | 1.5.4 |
| `src/entities/PlayerProgress.ts` | 1.5.4 |
| `src/scenes/FloorBuilder.ts` | 1.6 |
| `src/scenes/MapRenderer.ts` | 1.6 |
| `src/entities/Enemy.ts` | 1, 2 |
| `src/scenes/EnemyAI.ts` | 1, 2, 2B |
| `src/scenes/EffectsSystem.ts` | 1 |
| `src/scenes/CombatManager.ts` | 1, 3, 4 |
| `src/scenes/PlayerActionSystem.ts` | 1, 2, 3 |
| `src/config/gameConstants.ts` | 1, 1.5.3, 2, 2B |
| `src/systems/AttackPatterns.ts` | 2, 2B |
| `src/core/Action.ts` | 2, 2B |
| `src/scenes/BossActions.ts` | 2B |
| `src/scenes/BuffSystem.ts` | 2B, 3 |
| `src/entities/PlayerClass.ts` | 3 |
| `src/scenes/AbilitySystem.ts` | 3 |
| `src/systems/MetaProgress.ts` | 5 |
| `src/systems/QuestSystem.ts` | 4 |
| `src/entities/Quest.ts` | 4 |
| `src/scenes/UpgradeShopScene.ts` | 5 |
| `src/scenes/TitleScene.ts` | 6 |
| `src/scenes/ClassSelectScene.ts` | 6 |
| `src/systems/SaveSystem.ts` | 6 (NOVO) |
