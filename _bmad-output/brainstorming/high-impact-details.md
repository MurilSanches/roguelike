# Detalhamento — Itens de Alto Impacto

Referência: `brainstorming-session-2026-05-13-1400.md`
Data: 2026-05-13

---

## TIER 1 — Fazer Primeiro (Alto Impacto, Baixo Esforço)

### #35 + #73 — Arco com Mouse Direito, Movimento Livre
**Problema:** Teclas de movimento = teclas de mira. Usar arco = imobilizar completamente.
**O que fazer:** Mouse direito segurado = modo mira ativo. Cursor define direção da flecha. WASD continua movendo normalmente. Remover toggle de mira separado.
**Onde mexer:** `src/scenes/BowSystem.ts` — substituir input de direção de teclado por vetor mouse-personagem.
**Resultado esperado:** Arco vira arma viável. Kiting real possível.

---

### #71 — Roll Sem Cooldown de Movimento
**Problema:** Cooldown de movimento (0.22s) aplica durante/após roll. Personagem fica preso.
**O que fazer:** Durante roll e por 0.1s após, ignorar `PLAYER_TURN_COOLDOWN`. Movimento livre.
**Onde mexer:** `src/scenes/PlayerActionSystem.ts` — não aplicar cooldown quando `isRolling = true`.
**Resultado esperado:** Roll sente fluido. Jogador usa ativamente em combate.

---

### #20 — I-Frames no Roll (0.25s Invulnerável)
**Problema:** Roll só muda posição, não tem recompensa de timing. Não tem motivo pra rolar DENTRO do ataque.
**O que fazer:** Durante roll: `invulnerableFor = 0.25`. Dano não aplica. Flash branco no sprite durante i-frame.
**Onde mexer:** `src/scenes/PlayerActionSystem.ts` (trigger) + `src/scenes/CombatManager.ts` (check antes de aplicar dano).
**Resultado esperado:** Desvio vira mecânica de habilidade. Roguelike com timing real.

---

### #16 — Hit Feedback Trinity (Shake + Número + Som)
**Problema:** Acertar inimigo não sente impactante. Sem reação visual/sonora satisfatória.
**O que fazer:**
- Screen shake: 2px por 0.1s ao acertar
- Número flutuante: cor por tipo (branco=físico, amarelo=crítico, vermelho=veneno)
- Som: crocante ao acertar carne, metálico ao acertar armado, osso ao acertar esqueleto
**Onde mexer:** `src/scenes/CombatManager.ts` → `performAttack`, `src/scenes/EffectsSystem.ts`.
**Resultado esperado:** Combate sente satisfatório mesmo antes de redesenho de mecânicas.

---

### #54 — Número de Dano Proporcional
**Problema:** Todo dano mostra número igual. Crítico de 50 e normal de 5 aparecem iguais.
**O que fazer:** Tamanho da fonte do número flutuante = `base + dano * 0.3`. Cap em 3x o tamanho base. Crítico: fonte em negrito + cor amarela.
**Onde mexer:** `src/scenes/EffectsSystem.ts` — onde números flutuantes são criados.
**Resultado esperado:** Jogador sente poder dos críticos visualmente.

---

### #36 — Hotbar de Poções (Slots 1–4)
**Problema:** Usar poção exige abrir menu durante combate. Paralisa o jogador.
**O que fazer:** HUD tem 4 slots fixos de consumível visíveis sempre. Teclas 1/2/3/4 usam direto. Ícone grande + quantidade. Arrastar do inventário para slot pra equipar.
**Onde mexer:** `src/scenes/GameHUD.ts` (render slots) + `src/scenes/InventorySystem.ts` (lógica de slot).
**Resultado esperado:** Poções usadas reflexivamente em combate. Sem pausar pra abrir menu.

---

### #33 — Input Bloqueado: Personagem Treme
**Problema:** Jogador aperta movimento durante cooldown. Jogo ignora. Parece bug.
**O que fazer:** Se input recebido durante cooldown: mover sprite 2px na direção do input e voltar em 0.05s. Visual de "quero mas não posso ainda."
**Onde mexer:** `src/scenes/PlayerActionSystem.ts` — no handler de input quando cooldown > 0.
**Resultado esperado:** Elimina sensação de "o jogo não respondeu." Jogador entende que o comando foi recebido.

---

### #49 — Splash de Ícone ao Pegar Item
**Problema:** Pegar item não tem confirmação visual. Jogador não sabe o que pegou sem abrir inventário.
**O que fazer:** Ao coletar item: ícone do item aparece no centro-baixo da tela por 0.6s com nome abaixo, depois fade out. Não bloqueia gameplay.
**Onde mexer:** `src/scenes/InventorySystem.ts` + `src/scenes/EffectsSystem.ts`.
**Resultado esperado:** Cada coleta de item é um micro-momento satisfatório.

---

### #72 — Toda Sala Tem ≥1 Elemento
**Problema:** Salas vazias sem conteúdo. Espaço desperdiçado que dilui o ritmo.
**O que fazer:** No gerador: após criar sala, garantir mínimo de 1 entre: inimigo, item no chão, prop interativo (tocha/caixa/fonte), ou fragmento de lore. Sala 100% vazia = bug de geração.
**Onde mexer:** `src/scenes/FloorBuilder.ts` — validação pós-geração de sala.
**Resultado esperado:** Toda sala tem motivo de existir. Exploração sempre recompensa.

---

## TIER 2 — Próximo Sprint (Alto Impacto, Esforço Médio)

### #6 — Combate Trinity (Dash-Ataque + Timing + Posição)
**Problema:** Atacar = encostar no inimigo. Sem agência, sem profundidade.
**O que fazer (3 camadas):**
1. **Dash-ataque:** Apertar ataque = personagem avança 1 tile na direção do cursor, golpeia, sem trava de movimento pós-ataque. Combina com #71.
2. **Janela de counter:** Atacar durante telegraph ativo (tile vermelho) = dano x1.5 + jogador não leva dano. Janela de 0.2s. Som e flash dourado distintos.
3. **Bônus posicional:** Acertar pela lateral/costas = crítico automático. Inimigo tem sprite com direção clara.
**Onde mexer:** `src/scenes/PlayerActionSystem.ts`, `src/scenes/CombatManager.ts`, `src/scenes/EnemyAI.ts` (direção do inimigo).
**Resultado esperado:** Combate tem profundidade emergente. Casual usa camada 1. Expert domina as 3.

---

### #18 — Knockback + Stagger ao Acertar Inimigo
**Problema:** Inimigo não reage ao ser acertado. Parece que o ataque não conecta.
**O que fazer:** Acertar inimigo: empurra 0.5 tile na direção do ataque (lerp rápido 0.1s). Se bater em parede: stagger — inimigo fica 0.4s sem agir. Flash de cor no sprite.
**Onde mexer:** `src/scenes/CombatManager.ts` → `performAttack`, `src/entities/Enemy.ts` (adicionar `staggerFor` field).
**Resultado esperado:** Cada hit sente impactante. Empurrar inimigo contra parede vira tática emergente.

---

### #14 + #15 — Barra e Visual de Invulnerabilidade de Boss
**Problema:** Boss fica invulnerável sem indicação de duração ou motivo. Parece bug.
**O que fazer:**
- Barra separada (cor branca/azul) aparece abaixo da barra de HP do boss quando `invulnerableFor > 0`. Vai diminuindo até zerar.
- Visual por motivo: carregando especial = partículas acumulando. Transição de fase = flash + slow-mo 0.3s.
- Corrigir bug: garantir que `invulnerableFor` decrementa corretamente em `tickEnemies(dt)`.
**Onde mexer:** `src/scenes/GameHUD.ts` (barra) + `src/scenes/EnemyAI.ts` (decremento correto) + `src/scenes/BossActions.ts` (visual por tipo).
**Resultado esperado:** Invulnerabilidade vira mecânica aprendível, não frustração.

---

### #77 — Spawn em Ondas por Sala
**Problema:** Entrar na sala = todos os inimigos aparecem de uma vez. Caótico, sem ritmo.
**O que fazer:** Sala com N inimigos: spawna ceil(N/2) imediatamente. Quando esses morrem (ou timer de 8s): spawna o restante. Boss room: boss aparece após 1s de delay com animação de entrada.
**Onde mexer:** `src/scenes/FloorBuilder.ts` / `src/scenes/FloorSpawner.ts` — lógica de spawn por onda.
**Resultado esperado:** Combate tem ritmo. Jogador não é sobrecarregado imediatamente.

---

### #29 — Menus 100% Clicáveis
**Problema:** Alguns menus só funcionam por teclado. Mouse fica ignorado durante UI.
**O que fazer:** Adicionar hitbox de click em todo elemento interativo de UI: itens de inventário, opções de loja, diálogos de NPC, botões de upgrade. Hover = highlight. Click = ação.
**Onde mexer:** `src/scenes/OverlayManager.ts`, `src/scenes/InventorySystem.ts`, `src/ui/InventoryLines.ts`.
**Resultado esperado:** Jogador nunca precisa adivinhar qual tecla usa — clica no que vê.

---

### #40 — Props Obrigatórios por Tipo de Sala
**Problema:** Salas visualmente idênticas independente do conteúdo. Sem identidade.
**O que fazer:** Ao gerar sala, verificar tipo e colocar props mínimos:
- Combate: 2–3 obstáculos destrutíveis (barris/caixas) + torcha nas paredes
- Descanso: fogueira central (regenera HP ao ficar perto)
- Tesouro: pedestal iluminado no centro
- Perigo: tiles de armadilha visíveis no chão
- Segredo: entrada disfarçada de parede comum
**Onde mexer:** `src/scenes/FloorBuilder.ts` + `src/scenes/PropsSystem.ts`.
**Resultado esperado:** Jogador lê o tipo da sala pelo visual antes de ler o conteúdo.

---

### #48 — Status Effects com Ícone + Timer
**Problema:** Jogador tem buff/debuff mas não sabe duração. Não gerencia estado.
**O que fazer:** Abaixo da barra de HP do jogador: linha de ícones de status ativos. Cada ícone tem número regressivo em segundos. Máx 4 ícones simultâneos (mais recentes prevalecem).
**Onde mexer:** `src/scenes/GameHUD.ts` + `src/scenes/BuffSystem.ts` (expor estado de buffs).
**Resultado esperado:** Jogador gerencia buffs ativamente. Toma decisões baseadas em duração restante.

---

### #59 — Sala de Upgrade Pós-Boss (Estilo Hades)
**Problema:** Matar boss = cai no próximo andar direto. Progressão não é sentida entre andares.
**O que fazer:** Após matar boss: sala especial com 3 pedestais de upgrade (escolhe 1). Categorias: combate / defesa / utilidade. Visual distinto da sala normal. Após escolher: portal para próximo andar.
**Onde mexer:** Nova cena/overlay `UpgradeChoiceOverlay` ou adaptar `UpgradeShopScene.ts`. `src/scenes/FloorBuilder.ts` sinaliza sala pós-boss.
**Resultado esperado:** Cada boss morto = momento de decisão gratificante. Progressão sentida concretamente.

---

## TIER 3 — Planejar (Alto Impacto, Alto Esforço)

### #7–10 — Redesenho de Comportamento de Inimigos
**Problema:** Todos os inimigos fazem a mesma coisa (caminhar + atacar). Timer diferente não é personalidade.
**Visão:** Cada inimigo tem regra comportamental única e legível:
- **Goblin:** nunca ataca de frente, sempre flanqueia. Força jogador a se mover.
- **Orc:** absorve 1 hit (shield visual). Precisa acertar 2x seguido ou pela lateral.
- **Esqueleto:** se divide em 2 ao morrer. Matar 1 = criar 2 problemas menores.
- **Lich:** mantém distância mínima, recua se aproximado, atira ao recuar.
- **Troll:** regenera HP quando parado. Força agressividade do jogador.
- **Dragon:** padrão de movimento em arco, nunca linha reta.
**Onde mexer:** `src/systems/AISystem.ts` — refatorar `decideX()` por inimigo. `src/entities/Enemy.ts` — adicionar campos de estado comportamental.
**Pré-requisito:** Combate Trinity (#6) funcionando primeiro.

---

### #11–13 — Boss com Fases Visuais e Lógica Clara
**Problema:** Bosses bugados, fases não comunicadas visualmente, comportamento genérico.
**Visão:**
- Fase 1: cor normal, padrão base.
- Fase 2 (50% HP): cor muda, novo padrão introduzido com animação de transição (0.5s flash + slow-mo).
- Fase 3 (25% HP): cor mais intensa, padrão agressivo.
- Cada boss ensina mecânica específica (GoblinKing = posicionamento, OrcKing = timing, Lich = distância).
- Invulnerabilidade = mecânica intencional com visual claro (ver #14/#15).
**Onde mexer:** `src/scenes/BossActions.ts`, `src/entities/Enemy.ts` (phase field), `src/scenes/EnemyAI.ts`.
**Pré-requisito:** Fix de invulnerabilidade (#14/#15) primeiro.

---

### #39 + #53 — Salas Variadas com Templates
**Problema:** Todas as salas são quadradas. Geração puramente procedural cria layouts sem identidade.
**Visão:** Biblioteca de 15–20 templates de sala por tema (desenhados à mão em JSON/matriz). Gerador escolhe aleatoriamente e conecta. Formas: L, T, U, longa, estreita, circular aproximada. Props automáticos por forma (sala estreita = sem obstáculos centrais, sala larga = obstáculos táticos).
**Onde mexer:** `src/scenes/FloorBuilder.ts`, `src/config/roomRegistry.ts` (já existe como arquivo novo).
**Pré-requisito:** Props obrigatórios (#40) funcionando.

---

### #9 — Scaling por Composição (Não Stat Inflation)
**Problema:** Andares avançados: jogador forte demais, inimigos continuam fracos proporcionalmente.
**Visão:** Em vez de +HP por andar, andares avançados combinam inimigos de formas desafiadoras:
- Goblin + Lich: goblin flanqueia enquanto lich atira de longe
- Orc + Esqueleto: orc absorve, esqueleto se multiplica atrás
- Troll + Goblin: troll regenera enquanto goblin distrai
Dificuldade emerge de composição, não de números maiores.
**Onde mexer:** `src/scenes/FloorSpawner.ts` — tabelas de composição por profundidade. `src/config/gameConstants.ts`.
**Pré-requisito:** Comportamentos individuais de inimigos (#7–10) funcionando.

---

## Resumo de Dependências

```
Fix arco (#35/#73)           → independente, fazer agora
I-frames roll (#71/#20)      → independente, fazer agora
Hit feedback (#16/#54)       → independente, fazer agora
Hotbar poções (#36)          → independente, fazer agora
Input feedback (#33)         → independente, fazer agora
Pegar item splash (#49)      → independente, fazer agora
Salas com conteúdo (#72)     → independente, fazer agora

Fix invulnerabilidade (#14)  → pré-requisito para Boss Fases (#11-13)
Combate Trinity (#6)         → pré-requisito para Enemy Redesign (#7-10)
Enemy Redesign (#7-10)       → pré-requisito para Scaling Composição (#9)
Props Obrigatórios (#40)     → pré-requisito para Salas Variadas (#39/53)
```
