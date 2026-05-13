# Fix: Adversarial Review Findings

Origem: revisão adversarial do diff de 42 arquivos modificados + 13 novos.  
Total de problemas válidos: **13** (1 falso positivo descartado, 1 padrão existente aceito).

---

## P0 — Bugs funcionais (corrigir primeiro)

### Bug 1 — `extractEssence("ranged")` não desconta ATK de `stats`

**Arquivo:** `src/systems/CraftingSystem.ts`, linhas 103–107

**Problema:**  
O case `"melee"` subtrai `weaponAtkBonus(...)` de `stats.attack` ao destruir a arma.  
O case `"armor"` subtrai `armorDefBonus(...)` de `stats.defense` ao destruir a armadura.  
O case `"ranged"` **não faz nada com `stats.attack`** — destrói o arco mas deixa o bônus permanentemente aplicado.

**Código atual (bug):**
```typescript
case "ranged": {
  equipped.ranged = null;
  equipped.rangedTier = 0;
  progress.essenceRanged++;
  log.push(`Essência extraída! Arco destruído. Essências arco: ${progress.essenceRanged}.`, "info");
  return true;
}
```

**Correção:**
```typescript
case "ranged": {
  stats.attack = Math.max(1, stats.attack - rangedAtkBonus(equipped.ranged!, equipped.rangedTier));
  equipped.ranged = null;
  equipped.rangedTier = 0;
  progress.essenceRanged++;
  log.push(`Essência extraída! Arco destruído. Essências arco: ${progress.essenceRanged}.`, "info");
  return true;
}
```

**Teste a adicionar** em `src/tests/systems/CraftingSystem.test.ts` (describe `extractEssence`):
```typescript
it("remove bonus de ATK ao extrair arco", () => {
  const p = createProgress();
  p.equipped.ranged = "bow";
  p.equipped.rangedTier = 1;
  const stats = mkStats(8);
  const { log } = mkLog();
  extractEssence(p, "ranged", stats, log);
  expect(stats.attack).toBeLessThan(8);
});
```

---

### Bug 2 — `all_bosses` conta kills duplicados no Endless

**Arquivo:** `src/systems/AchievementSystem.ts`, linha 76

**Problema:**  
`defeatedBossDepths.length >= 12` conta entradas no array sem verificar unicidade.  
No Endless (depth > 60), GoblinKing aparece novamente no depth 65, 125, etc. — matar o mesmo boss duas vezes satisfaz 2 das 12 contagens necessárias.

**Correção — `AchievementCheckInput` em `AchievementSystem.ts`:**  
Renomear `defeatedBossDepths: number[]` → `defeatedBossKinds: string[]`  
Condição muda de:
```typescript
all_bosses: (_, i) => i.defeatedBossDepths.length >= 12,
```
Para:
```typescript
all_bosses: (_, i) => new Set(i.defeatedBossKinds).size >= 12,
```

**Atualizar `GameScene.ts`:**  
Onde `defeatedBossDepths.push(depth)` é chamado após matar um boss, trocar para  
`defeatedBossKinds.push(enemy.kind)` (ou manter ambos se depth for usado em outro lugar).

**Teste a adicionar** em `src/tests/systems/AchievementSystem.test.ts`:
```typescript
it("não desbloqueia all_bosses com o mesmo boss morto 12 vezes", () => {
  const data = emptyData();
  // 12 entradas, todas o mesmo boss kind
  const kinds = Array.from({ length: 12 }, () => "goblin_king");
  const newly = checkAchievements(data, baseInput({ defeatedBossKinds: kinds }));
  expect(newly).not.toContain("all_bosses");
});

it("desbloqueia all_bosses com 12 kinds únicos", () => {
  const data = emptyData();
  const kinds = [
    "goblin_king","ghost_king","sun_wukong","midgard_serpente",
    "orc_king","lich","jiangshi","thor",
    "troll_king","dragon","kun","loki",
  ];
  const newly = checkAchievements(data, baseInput({ defeatedBossKinds: kinds }));
  expect(newly).toContain("all_bosses");
});
```

---

### Bug 3 — `LOKI_CONFIG` tem `isCloneSource: true` errado

**Arquivo:** `src/entities/Enemy.ts` — seção `LOKI_CONFIG`

**Problema:**  
`isCloneSource` é o flag da Nine-tail Fox para spawnar clones falsos via lógica genérica.  
Loki tem seu próprio resolver `resolveSpawnLokiClones` chamado explicitamente — não usa esse flag.  
Manter `isCloneSource: true` no Loki pode fazer código de Nine-tail-Fox disparar acidentalmente.

**Correção:**  
Remover a linha `isCloneSource: true,` de `LOKI_CONFIG`.

---

## P1 — Problemas de design (importantes mas não quebram imediatamente)

### Design 4 — `checkAchievements` muta o input sem sinalizar

**Arquivo:** `src/systems/AchievementSystem.ts:91`

**Problema:**  
A função parece ser uma query (retorna IDs novos), mas também muta `data.classesWon` e `data.unlocked`.  
Quem chamar sem saber que precisa fazer `saveAchievements(data)` em seguida vai perder o estado.

**Correção mínima — adicionar JSDoc:**
```typescript
/**
 * Verifica conquistas e desbloqueia as que foram cumpridas.
 * @mutates data.unlocked e data.classesWon em place.
 * Chamador deve persistir `data` após a chamada.
 * @returns IDs de conquistas recém-desbloqueadas.
 */
export function checkAchievements(
  data: AchievementData,
  input: AchievementCheckInput,
): AchievementId[] {
```

---

### Design 5 — `decideHealer` ignora o campo `cooldown` do companion

**Arquivo:** `src/entities/Companion.ts:88-97`

**Problema:**  
`CompanionState` tem `cooldown: 5.0` para o healer, mas `decideHealer` retorna `{ kind: "heal" }` toda vez que as condições são satisfeitas — sem checar cooldown. Se o chamador (`GameScene`) não faz gate de cooldown antes de chamar a função, o healer cura todo tick.

**Verificar em `GameScene.ts`:** Confirmar que o tick do companion só chama `decideHealer` quando `companion.cooldown <= 0`. Se não estiver fazendo isso, adicionar:
```typescript
// só decide quando cooldown zerou
if (this.companionState.cooldown > 0) {
  this.companionState.cooldown -= dt;
  return;
}
const action = decideHealer(...);
if (action.kind === "heal") {
  // aplica cura
  this.companionState.cooldown = COMPANION_BASE[this.companionState.kind].cooldown;
}
```

**Adicionar comentário em `Companion.ts`:**
```typescript
/**
 * Decide ação do healer. Não verifica cooldown — responsabilidade do chamador.
 * Chamador deve invocar apenas quando companionState.cooldown <= 0.
 */
export function decideHealer(...)
```

---

### Design 6 — `double_breath` usa `elapsed: -0.35` como convenção implícita

**Arquivo:** `src/scenes/GameTypes.ts` (interface `PendingAttack`) + `src/scenes/EnemyAI.ts`

**Problema:**  
`{ elapsed: -0.35 }` é um hack não documentado para atrasar o segundo fogo.  
`EffectsSystem` já trata `elapsed < 0` corretamente (linhas 153 e 362), mas qualquer mantenedor novo vai achar esse valor confuso.

**Correção — adicionar campo opcional `startDelay` a `PendingAttack`:**
```typescript
// src/scenes/GameTypes.ts
export interface PendingAttack {
  attacker: Enemy;
  targetTiles: Vec2[];
  elapsed: number;
  duration: number;
  isRanged: boolean;
  kind?: string;
  startDelay?: number; // atraso inicial em segundos; EffectsSystem inicializa elapsed = -(startDelay ?? 0)
}
```

**Em `EnemyAI.ts`, trocar:**
```typescript
// antes
{ elapsed: -0.35, duration: ATTACK_TELEGRAPH_S, ... }

// depois
{ elapsed: 0, startDelay: 0.35, duration: ATTACK_TELEGRAPH_S, ... }
```

**Em `EffectsSystem.ts`**, onde pending attacks são criados, aplicar:
```typescript
elapsed: -(pa.startDelay ?? 0)
```

---

### Design 7 — `isShadow?` opcional nas interfaces de AI context

**Arquivo:** `src/systems/AISystem.ts:164, 172`

**Problema:**  
`isShadow?: boolean` é opcional — convenção implícita "ausente = false".  
Um dev que cria uma sombra e esquece o campo vai obter comportamento normal sem nenhum aviso.

**Correção mínima — documentar a convenção:**
```typescript
export interface LichAIContext extends AIContext {
  // ...
  /** Omitir ou false = Lich normal. true = Shadow Lich (blink imediato). */
  isShadow?: boolean;
}

export interface DragonAIContext extends AIContext {
  // ...
  /** Omitir ou false = Dragon normal. true = Shadow Dragon (double_breath). */
  isShadow?: boolean;
}
```

---

## P2 — Qualidade de testes

### Teste 8 — `unlockedCount` "retorna 20" testa nada

**Arquivo:** `src/tests/systems/AchievementSystem.test.ts:271-283`

**Problema:**  
O teste afirma `expect(unlockedCount(data)).toBeGreaterThan(0)` — o comentário admite que não consegue desbloquear todos 20 em uma chamada. Esse assert passa com apenas 1 conquista desbloqueada.

**Correção — cobrir todos 20 em múltiplas chamadas:**
```typescript
it("retorna 20 quando todas desbloqueadas", () => {
  const data = emptyData();

  // 1ª call: conquistas baseadas em gameplay
  checkAchievements(data, baseInput({
    kills: 100, depth: 15, level: 10, gold: 500,
    relicsCount: 3,
    defeatedBossKinds: [
      "goblin_king","ghost_king","sun_wukong","midgard_serpente",
      "orc_king","lich","jiangshi","thor",
      "troll_king","dragon","kun","loki",
    ],
    isVictory: true,
    companionRescued: true, equippedAllSlots: true,
    eliteKills: 5, shadowKills: 1, forgeUses: 5,
    potionsUsed: 0, classId: "guerreiro",
  }));

  // 2ª call: endless
  checkAchievements(data, baseInput({ endless: true, depth: 80, isVictory: false }));

  // 6 vitórias com classes diferentes para all_classes
  for (const cls of ["arqueiro","mago","samurai","bardo","bandoleiro"]) {
    checkAchievements(data, baseInput({ isVictory: true, classId: cls }));
  }

  expect(unlockedCount(data)).toBe(20);
});
```

---

### Teste 9 — sem teste para `extractEssence("ranged")` decrementar ATK

Descrito em **Bug 1** acima. Adicionar junto com a correção do bug.

---

## P3 — Refatoração e polimento

### Refactor 10 — `calcEndlessScore` retorna 0 com 0 kills

**Arquivo:** `src/systems/EndlessScaling.ts:43-49`

**Problema:**  
`depth * kills * mult` — depth 200, kills 0 = score 0. Indistinguível de "nunca jogou".

**Correção:**
```typescript
export const calcEndlessScore = (
  depth: number,
  kills: number,
  classId: ClassId | undefined,
): number => {
  const mult = classId !== undefined ? (CLASS_SCORE_MULT[classId] ?? 1.0) : 1.0;
  const floorBonus = depth * 10;
  return Math.floor(floorBonus + depth * kills * mult);
};
```

**Atualizar testes em `EndlessScaling.test.ts`** para a nova fórmula.

---

### Refactor 11 — `GameScene.ts` tem 1246 linhas (máximo: 500)

**Arquivo:** `src/scenes/GameScene.ts`

**Extrair três novos arquivos:**

#### `src/scenes/CompanionSystem.ts` (~100 linhas)
Responsabilidade: state tick do companion, spawn/destroy do GO, lerp de renderização.  
Interface mínima:
```typescript
export class CompanionSystem {
  constructor(scene: Phaser.Scene, ctx: CompanionSystemContext) {}
  buildFloor(state: CompanionState | null, entrance: Vec2): void
  tick(dt: number, player: Player, enemies: Enemy[]): void
  destroy(): void
}
```

#### `src/scenes/AchievementTracker.ts` (~60 linhas)
Responsabilidade: chamar `checkAchievements`, exibir toast, persistir.  
Interface mínima:
```typescript
export class AchievementTracker {
  constructor(data: AchievementData, log: MessageLog) {}
  check(input: AchievementCheckInput): void  // chama checkAchievements + save + toast
}
```

#### `src/scenes/EndlessManager.ts` (~50 linhas)
Responsabilidade: flag endless, calcular score, integrar `EndlessHighScoreManager`.  
Interface mínima:
```typescript
export class EndlessManager {
  readonly active: boolean
  calcScore(depth: number, kills: number, classId: ClassId | undefined): number
  saveScore(score: number): void
}
```

`GameScene` passa a instanciar esses três via composição, igual ao padrão de `CombatManager`, `EnemyAI`, `BuffSystem`.

---

### Refactor 12 — Verificar sprites dos inimigos nórdicos

**Arquivos:** `src/config/spriteRegistry.ts`, `src/scenes/texMaps.ts`

**Verificar** que existem entradas para todos 8 kinds nórdicos:  
`viking`, `valkyrie`, `ice_jotun`, `undead_berserker`, `fenrir_wolf`, `midgard_serpente`, `thor`, `loki`

Se algum estiver faltando em `ENEMY_TEX_MAP` (`texMaps.ts`), adicionar entrada apontando para  
a textura programática fallback `TEX.ENEMY` ou o sprite correspondente importado em `spriteRegistry.ts`.  
Verificar também que `spriteRegistry.ts` importa os PNGs corretos para esses kinds.

---

### Refactor 13 — `VictoryScene` e `AchievementsScene` sem cobertura

**Arquivos:** `src/scenes/VictoryScene.ts`, `src/scenes/AchievementsScene.ts`

**Ação:**  
São cenas Phaser — sem unit test possível para lógica de render.  
Verificar que `VictoryData` e qualquer tipo de dados passado a `AchievementsScene` fazem o typecheck  
(`npm run typecheck` deve passar limpo após as mudanças).  
Adicionar comentário de cabeçalho em cada arquivo:
```typescript
// Cena Phaser — cobertura por playtest manual.
// Tipos verificados via tsc; nenhum unit test aplicável aqui.
```

---

## Ordem de execução recomendada

| Passo | O que fazer | Arquivos |
|-------|-------------|----------|
| 1 | Escrever testes que **falham** antes das correções (bugs 1-2) | `CraftingSystem.test.ts`, `AchievementSystem.test.ts` |
| 2 | Corrigir Bug 1 — ranged extract | `CraftingSystem.ts` |
| 3 | Corrigir Bug 2 — all_bosses dedup | `AchievementSystem.ts`, `GameScene.ts` |
| 4 | Corrigir Bug 3 — Loki isCloneSource | `Enemy.ts` |
| 5 | Design 4-7 — documentação e design fixes | `AchievementSystem.ts`, `Companion.ts`, `GameTypes.ts`, `EnemyAI.ts`, `AISystem.ts` |
| 6 | Teste 8 — fortalecer unlockedCount test | `AchievementSystem.test.ts` |
| 7 | Refactor 10 — calcEndlessScore | `EndlessScaling.ts`, `EndlessScaling.test.ts` |
| 8 | Refactor 11 — split GameScene | `GameScene.ts` + 3 novos arquivos |
| 9 | Refactor 12 — sprites nórdicos | `spriteRegistry.ts`, `texMaps.ts` |
| 10 | Refactor 13 — comentários VictoryScene/AchievementsScene | `VictoryScene.ts`, `AchievementsScene.ts` |

## Verificação final

```bash
npm run typecheck   # zero erros (especialmente após renomear defeatedBossDepths)
npm run test:run    # todos os testes passam; novos testes dos bugs 1-2 em verde
```
