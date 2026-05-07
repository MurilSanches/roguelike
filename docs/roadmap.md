# Roguelike — Roadmap (Fases 18–30)

Estado atual: Fases 0–19 concluídas. 383 testes passando.

---

## Fase 18 — Classes do Player

> Pré-requisito para tudo que envolve habilidades ativas. Deve vir antes da Fase 22.

| # | Feature | Detalhe |
|---|---------|---------|
| 18.1 | **Menu de seleção de classe** | Tela entre Title e GameScene — mostra as 6 classes com stats base, ícone e descrição. Seleção persiste na run atual. |
| 18.2 | **Guerreiro** | HP 15, ATK 4, DEF 2. Começa com espada bronze. Bônus: +1 DEF ao equipar armadura. |
| 18.3 | **Arqueiro** | HP 10, ATK 3, DEF 0. Começa com arco bronze + 15 flechas normais. Bônus: alcance de arco +1 tile. |
| 18.4 | **Mago** | HP 8, ATK 5, DEF 0. Sem arma melee equipada de início. Bônus: dano de feitiços e projéteis +50%. |
| 18.5 | **Samurai** | HP 12, ATK 4, DEF 1. Começa com espada bronze. Bônus: crítico do player ativa em 20% (base 0%). |
| 18.6 | **Bardo** | HP 10, ATK 2, DEF 1. Começa com adaga bronze. Bônus: cada kill concede +1 s nos buffs ativos. |
| 18.7 | **Bandoleiro** | HP 11, ATK 3, DEF 0. Começa com adaga bronze + 5 flechas venenosas. Bônus: cooldown de rolamento −1 turno base. |

---

## Fase 19 — Meta-Progressão (Loja de Upgrades Permanentes)

> Motivação para repetir runs. Independente de classe — upgrades valem para todas.

| # | Feature | Detalhe |
|---|---------|---------|
| 19.1 | **Moeda de meta-progressão** | `lifetimeKills` acumulado em localStorage; não reseta entre runs. |
| 19.2 | **Loja de upgrades** | Acessível pelo TitleScene. Upgrades custam kills crescentes (ex: 1º nível = 50 kills, 2º = 120, 3º = 250). |
| 19.3 | **Árvore de upgrades** | HP inicial (+2 por nível, até +10), ATK inicial (+1, até +3), DEF inicial (+1, até +2), XP ganho (+10% por nível, até +30%), Ouro ganho (+15%, até +45%), Cooldown inicial de inimigos (+0.2 s, até +0.6 s). |
| 19.4 | **Sinergia com classes** | Upgrades somam sobre os stats base da classe selecionada. |

---

## Fase 20 — Ícones e UI Polish

| # | Feature | Detalhe |
|---|---------|---------|
| 20.1 | **Ícones da pasta `icons/`** | Mapear cada arquivo da pasta para ItemKind/PropKind correspondente. Substituir texturas geradas programaticamente onde ícone existir. |
| 20.2 | **Ícones de classe no menu** | Cada classe usa ícone próprio na tela de seleção (18.1). |
| 20.3 | **Ícones de upgrade na loja meta** | Cada slot de upgrade (19.3) exibe ícone relevante. |
| 20.4 | **HUD tooltips** | Ao pausar sobre slot de equip no inventário [I], exibe tooltip com stats completos do item (1 s de hover). |

---

## Fase 21 — Relíquias Passivas

> Itens que modificam regras do jogo — encontrados em salas de artefato e como drop raro de boss.

| # | Relíquia | Efeito |
|---|---------|--------|
| 21.1 | **Amuleto de Sangue** | Cada kill restaura 1 HP (máx HP). |
| 21.2 | **Anel do Vento** | Rolamento tem +1 tile de distância (3 tiles total) e cooldown −1. |
| 21.3 | **Escudo de Espinhos** | Ao tomar dano melee, reflete 1 dano fixo ao atacante. |
| 21.4 | **Olho do Predador** | Revela posição de todos os inimigos no minimapa independente de FOV. |
| 21.5 | **Sola de Chumbo** | Sem cooldown de movimento (remove `PLAYER_TURN_COOLDOWN`). Compensação: sem rolamento. |
| 21.6 | **Manto do Assassino** | Primeiro ataque em cada sala causa dano duplo. |
| 21.7 | **Coração de Pedra** | Imune a veneno e efeitos de lentidão. Mas -2 HP base. |
| 21.8 | **Amuleto da Ressurreição** | 1× por run: ao chegar a 0 HP fica com 1 HP em vez de morrer. Amuleto some após ativar. |
| **Sistema** | **Limite e UI** | Máximo 3 relíquias ativas por run. Exibidas no inventário abaixo dos artefatos. |

---

## Fase 22 — Habilidades Ativas por Classe

> Depende de Fase 18. Cada classe tem 2 habilidades com cooldown próprio.

| Classe | Habilidade 1 | Habilidade 2 |
|--------|-------------|-------------|
| **Guerreiro** | **Golpe de Escudo** [Q]: empurra inimigo 1 tile (atordoa 1 turno, cd 4) | **Berserker** [F]: +4 ATK por 3 s, -2 DEF durante (cd 15 s) |
| **Arqueiro** | **Tiro Múltiplo** [Q]: dispara em 3 direções simultâneas (cd 5) | **Armadilha de Flecha** [F]: coloca trap de dano no tile atual (cd 8) |
| **Mago** | **Bola de Fogo** [Q]: AOE 3×3, dano 6 fixo (cd 5) | **Piscar** [F]: teleporta 3 tiles na direção atual, atravessa inimigos (cd 10) |
| **Samurai** | **Iado** [Q]: ataque telegrafado instantâneo em linha de 3 tiles (cd 4) | **Concentração** [F]: próximo ataque é crítico garantido (cd 8) |
| **Bardo** | **Canção de Cura** [Q]: +5 HP para player e aliados adjacentes (cd 12 s) | **Provocação** [F]: força inimigos em raio 3 a mirar no player por 2 s (cd 20 s) |
| **Bandoleiro** | **Bomba de Fumaça** [Q]: cria neblina 3×3 por 3 s — inimigos não ativam ataque dentro (cd 8) | **Facada nas Costas** [F]: dano triplo se inimigo estiver atacando outro alvo (cd 5) |

---

## Fase 23 — Inimigos Elite e Modificadores

> Adiciona variedade sem novos sprites — elites usam o sprite base com efeito visual.

| # | Feature | Detalhe |
|---|---------|---------|
| 23.1 | **Chance de elite** | 12% de qualquer inimigo ser "elite" ao spawnar (depth 3+). Elites têm borda dourada no sprite. |
| 23.2 | **Stats de elite** | HP ×2, ATK +2, DEF +1. Drop de ouro ×2, XP ×1.5. |
| 23.3 | **Modificadores de elite** | Cada elite recebe 1 modificador aleatório: `Veloz` (cooldown −30%), `Blindado` (imune a projéteis normais), `Explosivo` (morre com AOE 1 tile de raio), `Regenerador` (+1 HP a cada 3 s), `Espinhoso` (reflete 1 dano melee). |
| 23.4 | **Aviso no log** | Ao entrar em sala com elite, log exibe "Há um [inimigo] ELITE na sala!" |

---

## Fase 24 — Bioma Nórdico (Andares 16–20)

> Extensão do ciclo de 15 andares — ciclo passa para 20 (1-5 Goblin, 6-10 Catacumba, 11-15 China, 16-20 Nórdico).

### Novos inimigos

| Inimigo | Comportamento | Depth |
|---------|--------------|-------|
| **Viking** | Melee agressivo; a cada 5 ataques entra em "frenesi" (+2 ATK por 3 s) | 16–18 |
| **Valquíria** | Voa (ignora paredes como Ghost); ataca em 2 tiles de distância com lança telegrafada | 17–19 |
| **Jotun de Gelo** | Grande (2×2 tiles lógicos); AOE de 2 tiles ao redor ao atacar; lento | 18–20 |
| **Berserker Morto-Vivo** | Só morre quando HP ≤ 0 E atacado por melee — projéteis o atordoam mas não matam | 18–20 |
| **Lobo de Fenrir** | Move-se 2 tiles por tick; ataca em pack (buff +1 ATK para cada lobo adjacente) | 16–19 |

### Novos bosses

| Boss | Mecânicas | Depth |
|------|-----------|-------|
| **Midgard Serpente** | Arena com bordas de veneno; ataque de onda em linha; fase 2 envolve a arena inteira | 20 |
| **Thor** | Martelo telegrafado (3 tiles em cruz); raio em linha reta da posição (instantâneo); fase 2 invoca Valquírias | 25 |
| **Loki** | Cria 3 clones idênticos (como Raposa); troca de lugar com clone ao levar dano; hex nos controles | 30 |

### Novos itens

| Item | Tipo | Efeito |
|------|------|--------|
| **Martelo de Trolls** | Arma (Obsidiana) | Ataque melee em cruz (4 tiles cardeais) |
| **Runa de Odin** | Relíquia | Revela o mapa completo do andar ao entrar |
| **Hidromel Guerreiro** | Poção especial | +5 ATK e +3 DEF por 8 s; após efeito, player fica com 1 HP por 2 s |

---

## Fase 25 — Sistema de Crafting (Forja)

| # | Feature | Detalhe |
|---|---------|---------|
| 25.1 | **Sala de Forja** | Nova sala especial (depth 4+); contém prop `"forge"` — NPC ferreiro. |
| 25.2 | **Upgrade de tier** | Entregar 2 itens do mesmo tipo e tier → recebe 1 item do tier seguinte. Custo: 20 ouro. |
| 25.3 | **Combinação de relíquias** | 2 relíquias comuns → 1 relíquia rara (tabela de combinações fixa, seed-independente). |
| 25.4 | **Extração de essência** | Sacrificar um item equipável → recebe "Essência" do tipo (melee/ranged/armor). Essência usada para reforçar item existente (+1 ATK/DEF sem mudar tier). |

---

## Fase 26 — Eventos de Dungeon

> Cada andar rola 1–2 eventos aleatórios ao gerar. Adiciona narrativa e escolhas sem telas novas.

| Evento | Trigger | Efeito |
|--------|---------|--------|
| **Altar Amaldiçoado** | Prop especial | Escolhe: pegar item garantido mas -3 HP max até próximo andar, ou ignorar. |
| **Comerciante Fugindo** | Sala sem inimigos | NPC com 1 item de tier alto por preço normal — some após 3 ações do player. |
| **Bênção do Andar** | Passivo | 1 floor-wide buff: "Bênção da Velocidade" (cooldown de ação −15%), "Bênção do Escudo" (+1 DEF todos), "Bênção Arcana" (dano mágico +25%). |
| **Maldição do Andar** | Passivo | 1 floor-wide debuff: "Trevas" (FOV −2 tiles), "Maldição de Sangue" (+1 dano de armadilhas e fogo), "Confusão" (5% chance de ação falhar). |
| **Portal de Sangue** | Sala especial | Luta com boss do ciclo anterior em versão reduzida (HP 40%). Recompensa: 1 relíquia garantida. |

---

## Fase 27 — Boss Shadows (Revanches)

| # | Feature | Detalhe |
|---|---------|---------|
| 27.1 | **Shadow spawn** | Boss derrotado em depth N reaparece como "Sombra" em depth N+10 — mesma sala de boss, HP ×1.5, velocidade de ataques +20%. |
| 27.2 | **Novos padrões** | Cada Shadow tem 1 habilidade exclusiva: Lich Shadow ganha teleporte instantâneo sem telegraph; Dragon Shadow faz dois ataques de arena em sequência. |
| 27.3 | **Recompensa escalada** | Matar Shadow garante relíquia + ouro ×3 + item de tier máximo disponível no ciclo. |

---

## Fase 28 — Modo Endless (Pós-Claro)

| # | Feature | Detalhe |
|---|---------|---------|
| 28.1 | **Ativação** | Após completar o ciclo completo (depth 20+), opção "Continuar" aparece na tela de Game Over por vitória. |
| 28.2 | **Scaling agressivo** | A cada 5 andares no Endless: HP inimigos ×1.3, ATK inimigos +2, cooldown boss −0.1 s (mínimo 0.3 s). |
| 28.3 | **Multiplicador de score** | Score = depth × kills × multiplicador de classe (varia por dificuldade de classe). |
| 28.4 | **Leaderboard local** | Top 10 por classe em localStorage. Exibido na tela de High Scores separado do modo normal. |

---

## Fase 29 — Conquistas e Desbloqueáveis

| # | Feature | Detalhe |
|---|---------|---------|
| 29.1 | **Sistema de conquistas** | 30 conquistas rastreadas em localStorage — ex: "Primeiro boss morto", "Completar andar sem tomar dano", "Matar 5 elites em 1 run", "Usar rolamento 50×". |
| 29.2 | **Recompensas visuais** | Conquistas desbloqueiam: paletas de cor alternativas para tiles (ex: tileset "dungeon de cristal"), cor do player, cor de projéteis. |
| 29.3 | **Desafios diários** | Seed fixa por data (hash da data ISO); todos os jogadores do dia jogam a mesma dungeon. Score postado no leaderboard local com data. |
| 29.4 | **Modo Desafio** | 3 condições especiais pré-configuradas: "Sem poções", "Sem arco", "Apenas melee". Pontuação multiplica ×1.5/×2/×2.5. |

---

## Fase 30 — Companion / Aliado Temporário

| # | Feature | Detalhe |
|---|---------|---------|
| 30.1 | **Resgate de aliado** | 1× por andar (depth 5+), uma sala pode conter NPC aprisionado. Interagir com [E] liberta e recruta. |
| 30.2 | **Tipos de companion** | `Escudeiro` (melee, segue e ataca inimigo mais próximo), `Curandeiro` (restaura 1 HP/5 s ao player), `Arqueiro Aliado` (atira em inimigos na linha de visão do companion). |
| 30.3 | **Morte permanente** | Companion morre ao chegar a 0 HP — não ressuscita. Substituto aparece no andar seguinte se sorteado. |
| 30.4 | **Progressão do companion** | Companion ganha +1 ATK a cada 3 kills. Stats exibidos no inventário [I]. |

---

## Ordem de implementação sugerida

```
Fase 18 (classes) ──► Fase 19 (meta) ──► Fase 20 (ícones)
       │
       ▼
Fase 22 (habilidades ativas — depende de classes)
       │
       ├──► Fase 21 (relíquias — paralelo)
       ├──► Fase 23 (elites — paralelo)
       └──► Fase 24 (nórdico — paralelo após 22)
                    │
                    ▼
             Fase 25 (crafting)
                    │
                    ├──► Fase 26 (eventos — paralelo)
                    ├──► Fase 27 (shadows — paralelo)
                    └──► Fase 28 (endless — paralelo)
                                 │
                                 ▼
                          Fase 29 (conquistas)
                                 │
                                 ▼
                          Fase 30 (companions)
```
