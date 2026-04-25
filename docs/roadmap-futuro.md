# Roadmap Futuro — Fases 11–17

Estado atual: Fases 0–10 concluídas. 195 testes passando.

---

## Fase 11 — Refino do Combate

> Muda o loop central do jogo. Precisa vir primeiro — todos os novos inimigos dependem desse sistema.

| # | Feature | Detalhe |
|---|---------|---------|
| 11.1 | **Ataque telegrafado (melee)** | Todo ataque melee ocorre em 2 turnos: turno 1 = tile-alvo fica vermelho (preview); turno 2 = dano aplicado. Colisão direta mantém dano imediato como fallback para não remover o ritmo atual. |
| 11.2 | **Padrões por tipo de inimigo** | Goblin: 1 tile (prediz próximo passo do player). Orc: 3 tiles em linha horizontal. Troll: 8 tiles ao redor — acerta aliados também. |
| 11.3 | **Ataque telegrafado nos bosses** | Dragão: toda a linha de tiles à sua frente. Lich: AOE já existente vira telegrafado. |
| 11.4 | **Ranged AI revisada** | Esqueletos e Lich passam a atirar na **posição anterior** do player (não a atual), dando 1 turno de janela para desviar. |
| 11.5 | **Rolamento do player** (tecla Z) | Move 2 casas na direção atual. Atravessa inimigos mas não paredes. Cooldown de 3 turnos. |

---

## Fase 12 — Mapa e Geração

> QoL e geração mais rica. Pode ser desenvolvida em paralelo com Fase 11.

| # | Feature | Detalhe |
|---|---------|---------|
| 12.1 | **Mapa global** (tecla M) | Overlay que exibe o andar inteiro independente da fog. Fecha com M ou Esc. |
| 12.2 | **Salas maiores** | Aumentar `roomMaxSize` de 8 para 12. Ajustar margem de geração se necessário. |
| 12.3 | **Exit aleatória** | A saída do andar pode aparecer em qualquer sala — não apenas à direita do mapa. |
| 12.4 | **AI de pathfinding menos previsível** | Adicionar ruído ocasional ao BFS para que inimigos tomem rotas alternativas. Evita o "perseguição perfeita". |
| 12.5 | **Sala exclusiva de boss** | Em andares de boss (depth % 5 === 0): sala especial de tamanho fixo, entrada por corredor único, sem outros inimigos. |

---

## Fase 13 — Estruturas e Salas Especiais

> Enriquece a exploração sem mudar combate. Depende de Fase 12 para sala de boss estar pronta.

### 13.A — Estruturas nas salas

| # | Estrutura | Comportamento |
|---|-----------|---------------|
| 13.1 | **Caixas** | Destrutíveis em 1 ataque. Chance de dropar item ou nada. Bloqueiam passagem como parede até destruídas. |
| 13.2 | **Armadilhas** | Piso de espinhos ou lava visível com iluminação próxima. Dano fixo ao pisar. |
| 13.3 | **Tochas** | Decorativas + ampliam raio de visibilidade local em +1 tile ao redor. |
| 13.4 | **Muros internos** | Pilares ou paredes curtas dentro das salas — criam cobertura tática. |

### 13.B — Salas especiais

| # | Sala | Detalhe |
|---|------|---------|
| 13.5 | **Sala de tesouro** | Sem inimigos. 2–3 itens garantidos. Aparece 1× por andar (aleatoriamente). |
| 13.6 | **Sala de comerciante** | NPC oferece 3 itens. Moeda = kills acumuladas na run. |
| 13.7 | **Sala de fonte** | Cura total HP **ou** concede buff de 5 turnos (escolha ao entrar). |
| 13.8 | **Sala de arena** | Entradas fecham ao entrar. Abre após eliminar todos os inimigos da sala. Recompensa garantida no centro. |
| 13.9 | **Sala de artefato** | 1 artefato garantido. Aparece a partir de depth 5. |

---

## Fase 13.X — Melhorias Urgentes de Gameplay

> Ajustes de qualidade identificados durante o desenvolvimento das Fases 11–13. Devem vir antes do inventário pois afetam a base do loop de combate e geração.

| # | Feature | Detalhe |
|---|---------|---------|
| 13.X.1 | **Scaling dos bosses** | HP e dano dos bosses deve escalar por depth — um boss no andar 15 precisa ser substancialmente mais difícil que no andar 5. Criar tabela de multiplicadores por depth. |
| 13.X.2 | **IA de ataque preditiva** | Inimigos miram onde o player **estará** (predict da direção atual) em vez de onde ele está. Goblin: tile à frente do player. Orc: sweep de 3 tiles perpendicular ao eixo de ataque. Troll: radial de 8 tiles. |
| 13.X.3 | **Spawn de props com contexto** | Tochas nos cantos das salas; armadilhas em grupo para criar zonas de perigo; caixas empilhadas nos cantos — não distribuição aleatória uniforme. |
| 13.X.4 | **Saída bloqueada com boss vivo** | Não permitir descer de andar enquanto o boss (Lich/Dragão) estiver vivo. Tile de saída fica inacessível ou exibe mensagem de aviso. |
| 13.X.5 | **Sala da saída sem inimigos** | A sala onde fica o tile de saída não gera inimigos, facilitando identificação visual. Adicionar indicador visual mais claro para a saída (efeito de brilho/partículas). |
| 13.X.6 | **Dificuldade progressiva dos bosses** | Além do scaling de stats (13.X.1), ajustar cadência de ataques especiais e cooldowns de habilidades conforme depth aumenta. |
| 13.X.7 | **Novas habilidades de boss** | Lich: invocar barreira de ossos (bloqueia tiles por N turnos), maldição (inverte controles do player por 2 turnos), teletransporte para centro da sala. Dragão: fôlego em cone de 90° (3 linhas), cauda (sweep lateral telegrafado), invulnerabilidade de fase (2 s imune ao entrar em fase 2). |
| 13.X.8 | **Variação visual de props e inimigos** | Tamanhos ou cores ligeiramente diferentes por tipo para facilitar leitura rápida — ex: Troll maior que Goblin, caixas com borda colorida por conteúdo estimado. |
| 13.X.9 | **Movimento sub-tile (velocidade variável)** | Movimentação contínua em vez de grid-a-grid: entidades se deslocam a velocidades fracionárias (ex: Goblin rápido, Troll lento). Requer refatoração de `commitMove` + ajuste de colisão para posições intermediárias. |

---

## Fase 14 — Inventário e Sistema de Itens

> Dependência: Fase 13 aumenta a quantidade de itens — inventário precisa vir junto ou logo após.

| # | Feature | Detalhe |
|---|---------|---------|
| 14.1 | **Inventário** (tecla I) | Overlay com slots: arma melee, arco, armadura, capacete, botas + consumíveis. Permite comparar antes de trocar. |
| 14.2 | **Tiers de equipamento** | Bronze → Prata → Ouro → Diamante → Obsidiana. Cada tier aumenta bônus de stat e muda cor do item. |
| 14.3 | **Novos slots de equip** | Capacete (+DEF, reduz chance de dano crítico inimigo). Botas (+cooldown de rolamento). |
| 14.4 | **Arma dual (melee + arco)** | Player pode ter os dois equipados simultaneamente. Alternância automática por distância ou seleção manual. |
| 14.5 | **Tipos de flecha** | Normal, Venenosa (dano por turno ×3), Flamejante (splash de 1 tile no impacto). Consumíveis com contagem. |
| 14.6 | **Novas poções** | Fúria (+ATK por 5 turnos), Escudo (HP temporário fixo), Agilidade (reduz cooldown de rolamento por 3 turnos), Tanque (+DEF por 5 turnos). Tamanhos P/M/G com doses diferentes. |
| 14.7 | **Artefatos** | Encontrados na sala de artefato (Fase 13.9). Exemplos: +20% ATK permanente; upgrade de tier na arma equipada; dispara 1 flecha aleatória a cada 5 turnos do player. Limite de 2 ativos por run. |

---

## Fase 15 — Novos Inimigos, Bosses e Balanceamento

> Dependência: Fase 11 (telegrafagem) deve estar pronta para que os novos ataques sejam consistentes.

### 15.A — Novos inimigos

| Inimigo | Comportamento | Depth mínimo |
|---------|--------------|-------------|
| **Goblin Arqueiro** | Atira em linha reta; cadência menor e dano menor que Esqueleto | 2 |
| **Ghost** | Move-se em linha reta atravessando paredes; dano apenas por colisão | 4 |
| **Esqueleto Triple** | Dispara em 3 direções ao mesmo tempo | 6 |
| **Esqueleto Ceifador** | Ataque telegrafado em diagonal, 3 tiles | 7 |
| **Necromante** | Ressuscita cadáveres próximos de inimigos (exceto Esqueleto e Ghost) | 8 |

### 15.B — Novos bosses

| Boss | Mecânica principal | Depth |
|------|-------------------|-------|
| **Goblin King** | Invoca goblins; rush telegrafado de 4 tiles | 5 |
| **Orc King** | AOE de 3 tiles + charge de 5 tiles telegrafado | 5 ou 10 |
| **Troll King** | Regen muito alta + ataque radial completo ao redor | 10 |
| **Ghost King** | Atravessa paredes; invulnerável a melee em fases alternadas | 10 |

### 15.C — Balanceamento geral

- Revisar `LEVEL_XP_BASE` e `LEVEL_XP_SCALE` com os novos tiers de equip em mente.
- Ajustar `hpGain` (5) e `atkGain` (1) por nível vs HP dos novos bosses.
- Escalar drop rates por tier de acordo com depth.

---

## Fase 16 — Temas de Andar

> Dependência: Fases 14 e 15 precisam estar concluídas para que inimigos e itens temáticos existam.

| Andares | Tema | Inimigos do pool | Boss |
|---------|------|-----------------|------|
| 1–5 | **Caverna Goblin** | Goblin, Goblin Arqueiro, Orc, Troll | Goblin King *ou* Orc King *ou* Troll |
| 6–10 | **Catacumba dos Mortos** | Esqueleto, Esqueleto Triple, Ceifador, Necromante, Ghost | Lich *ou* Ghost King |
| 11–15 | **Mitologia Chinesa** | *(ver Fase 17)* | Sun Wukong, Jiangshi *ou* Kun |

Cada tema altera: paleta de cores dos tiles, música ambiente, nome do andar na HUD, pool de spawn disponível.

---

## Fase 17 — Expansão: Mitologia Chinesa (Andares 11–15)

> Maior escopo. Assets visuais podem começar em paralelo com Fase 16, mas lógica depende do motor de temas.

### Novos inimigos

| Inimigo | Inspiração | Comportamento |
|---------|------------|---------------|
| **Long (Dragão Chinês)** | Lóng | Move-se em curva (padrão L); ao morrer tem chance de dropar item raro |
| **Fênix (Fenghuang)** | Fenghuang | Ressuscita 1× com metade do HP quando morta |
| **Qilin** | Qilin | Invulnerável enquanto player tiver artefato ativo |
| **Pixiu** | Pixiu | Ao acertar, rouba 1 item consumível do inventário |
| **Raposa de Nove Caudas** | Jiǔwěihú | Cria 2 clones falsos no mapa; apenas 1 tem HP real |
| **Nian** | Nian | Recua de tiles fortemente iluminados (tochas); faz charge quando no escuro |
| **Ave de Nove Cabeças** | Jiǔtóuniǎo | Ataca em 8 direções simultaneamente (telegrafado) |

### Novos bosses

| Boss | Mecânicas | Depth |
|------|-----------|-------|
| **Sun Wukong** | 3 fases: bastão de ouro (melee longo), nuvem (teleporte pelo mapa), 72 transformações (copia stats do player por 3 turnos) | 15 |
| **Jiangshi** | Salta 3 tiles por turno; para completamente e fica paralisado sob luz intensa de tocha | 15 |
| **Kun** | Arena com tiles de água; ondas em linha telegrafadas; imune a flechas normais | 15 |

### Novos itens temáticos

| Item | Tipo | Efeito |
|------|------|--------|
| **Pérola Flamejante** | Artefato | Projéteis do player ganham splash de 1 tile no impacto |
| **Espelho Yin-Yang** | Artefato | Inverte dano recebido em cura, 1× por combate |
| **Espada do Dragão Verde** | Arma (Obsidiana) | Ataque em L de 2 tiles; ignora 1 ponto de DEF do inimigo |
| **Leque de Ferro** | Arma | AOE em cone de 3 tiles à frente do player |
| **Cabaça do Imortal** | Poção especial | Cura total + concede 1 extra vida na sessão |
| **Espelho de Bronze** | Consumível | Revela inimigos invisíveis e destrói clones falsos (Raposa) |
| **Arco de Hou Yi** | Arco (Obsidiana) | Flecha atravessa múltiplos inimigos em linha |

---

## Ordem de implementação sugerida

```
Fase 11 ──► Fase 12 ──► Fase 13
                              │
                              ▼
                         Fase 14 (inventário + itens)
                              │
                              ▼
                         Fase 15 (inimigos + bosses + balance)
                              │
                              ▼
                         Fase 16 (temas de andar)
                              │
                              ▼
                         Fase 17 (expansão China)
```

Fases 11 e 12 não têm dependência entre si e podem rodar em paralelo. Fase 13 depende de 12 (sala de boss). A partir da Fase 14 as dependências são em cascata.
