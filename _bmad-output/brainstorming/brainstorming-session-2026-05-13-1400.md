---
stepsCompleted: [1, 2]
session_topic: Melhorar jogabilidade do roguelike
session_goals: Jogo com excelente feel — fluxo, profundidade, feedback, progressão
selected_approach: hybrid-ai-random-progressive
techniques_used: [what-if-scenarios, alien-anthropologist, reversal-inversion, scamper, solution-matrix]
ideas_generated: []
---

## Sessão de Brainstorming — 2026-05-13

**Tópico:** Melhorar jogabilidade do roguelike
**Metas:** Excelente feel — fluxo, profundidade, feedback, progressão

## Seleção de Técnicas

**Abordagem:** Híbrida (IA + Aleatório + Progressivo)

- **Fase 1 — Exploração:** What If Scenarios + Alien Anthropologist
- **Fase 2 — Diagnóstico:** Reversal Inversion
- **Fase 3 — Desenvolvimento:** SCAMPER Method
- **Fase 4 — Ação:** Solution Matrix

---

## Fase 1–3: Ideias Geradas (77 total)

### Diagnósticos
1. Controles Desconectados — mouse ignorado
2. Salas Vazias Sem Propósito
3. Combate por Encosto — mata agência
4. Inimigos Passivos — sem ameaça real
5. Feedback Ausente — jogador não sabe o que acontece
6. Combate Trinity (solução: dash+timing+posição)
7. Inimigos Descartáveis — 1 hit mata, comportamento desperdiçado
8. Comportamento Genérico — todos fazem a mesma coisa
9. Curva de Poder Quebrada — jogador escala > inimigos
10. Elite Redesign — elite = mini-boss, não buff
11. Boss como Tutorial Avançado
12. Fases com Lógica Visual Clara
13. Invulnerabilidade com Propósito (mecânica, não bug)
14. Barra de Invulnerabilidade de Boss
15. Gatilho Visual do Porquê (boss states)
16. Hit Feedback Trinity (shake+número+som)
17. Death Feel (slow-mo + partículas)
18. Inimigo Reage ao Hit (knockback+stagger)
19. Combo Visual (x2, x3 sem levar dano)
20. Roll com I-Frames (0.25s invulnerável)
21. Progressão Visível na Run (ícones na HUD)
22. Meta-Unlock com Contexto (cena narrativa)
23. Lore por Ambiente (props com texto)
24. Boss Deixa Fragmento de Lore
25. Arma Define Estilo de Combate
26. Sala com Regra Especial (modificador ambiental)
27. Inimigo Avisa Antes de Entrar na Sala
28. Mouse Define Direção de Tudo
29. Menus 100% Clicáveis
30. Mira Visual no Chão (tile destacado)
31. Ataque com Range Visual (hold = preview)
32. Scroll = Cicla Armas/Habilidades
33. Feedback de Input Visível (personagem treme)
34. Controles Mostrados Contextualmente
35. Arco com Mouse, Movimento Livre (fix crítico)
36. Poções em Hotbar Visual (4 slots, teclas 1-4)
37. Menu de Inventário Simplificado (3 abas, 8 itens)
38. Confirmação Visual ao Usar Item
39. Formas de Sala Variadas (L, T, U, estreita)
40. Props Temáticos Obrigatórios por Função de Sala
41. Camadas de Detalhe por Tema (caverna/catacumba/china)
42. Obstáculos Táticos Destrutíveis
43. Corredores com Caráter (cadáver, inscrição, armadilha)
44. Sala Secreta por Parede Falsa
45. Ícones em Toda HUD
46. Ícone de Inimigo no Radar/Minimapa
47. Item com Ícone Grande no Drop
48. Status Effects com Ícone + Timer
49. Splash de Ícone ao Ganhar Item
50. Visual de Classe na Seleção
51. Substituir melee-por-encosto por dash-ataque com mouse
52. Cooldown de movimento diminui com upgrades
53. Templates de sala pré-desenhados + geração mista
54. Número de dano com tamanho proporcional
55. Roll + ataque = counter-ataque com bônus
56. Mapa completo com inimigos visitados marcados
57. Lore + drops de boss combinados
58. Primeiro run com inimigos lentos + tooltips
59. Sala de upgrade pós-boss (estilo Hades)
60. Parry: apertar ataque no momento do hit
61. Item pedestal com escolha (estilo Isaac)
62. Tileset com variações visuais (3-4 sprites por tile)
63. Telegraph de boss ampliado para 1.0s
64. Inventário máx 8 itens por aba
65. Tela especial ao matar boss
66. 5 tipos de sala garantidos a cada 5 salas
67. Telegraph azul = range do jogador (hold ataque)
68. Sala não revelada: silhueta borrada de inimigo
69. Som distinto por tipo de inimigo antes de entrar
70. Elite modifier aplicado a bosses também
71. Eliminar cooldown de movimento no roll
72. Eliminar salas sem conteúdo
73. Eliminar toggle de mira do arco
74. Tooltips contextuais in-game (substituem tutorial)
75. Boss fica mais forte com o tempo (força agressividade)
76. Sala de treino no início da run
77. Spawn em ondas (não flood ao entrar)

---

## Fase 4: Solution Matrix

### FAZER PRIMEIRO — Alto Impacto, Baixo Esforço

| # | Ideia | Área | Por quê agora |
|---|-------|------|---------------|
| 35 | Arco com mouse direito, WASD livre | Controles | Bug crítico, 1 linha de mudança |
| 73 | Remover toggle de mira | Controles | Remove código, não adiciona |
| 71 | Roll sem cooldown de movimento | Combate | Remove restrição, feel imediato |
| 16 | Hit feedback: shake + número + som | Feedback | Máximo impacto de "juice", baixo custo |
| 54 | Número de dano proporcional ao valor | Feedback | Visual only, sem lógica |
| 36 | Hotbar de poções (slots 1-4) | Controles/UI | Elimina menu no combate |
| 33 | Personagem treme quando input bloqueado | Feedback | ~5 linhas de código |
| 20 | I-frames no roll (0.25s) | Combate | Transforma roll de fuga em mecânica |
| 49 | Splash de ícone ao pegar item | Feedback | UI simples, satisfação imediata |
| 72 | Toda sala tem ≥1 elemento | Mapa | Regra de geração, não novo sistema |

### ALTO IMPACTO, ESFORÇO MÉDIO — Próximo Sprint

| # | Ideia | Área | Impacto |
|---|-------|------|---------|
| 6 | Combate Trinity (dash+timing+posição) | Combate | Redesenha o core loop |
| 18 | Knockback + stagger ao acertar inimigo | Combate | Cria posicionamento tático |
| 14/15 | Barra + visual de invulnerabilidade de boss | Boss | Resolve frustração principal |
| 77 | Spawn em ondas por sala | Inimigos | Elimina flood caótico |
| 29 | Menus 100% clicáveis | Controles | Elimina fricção de UI |
| 40 | Props obrigatórios por tipo de sala | Mapa | Visual + function em 1 mudança |
| 48 | Status effects com ícone + timer | Feedback | Jogador gerencia estado |
| 59 | Sala de upgrade pós-boss (estilo Hades) | Progressão | Progressão sentida entre andares |

### ALTO IMPACTO, ALTO ESFORÇO — Planejar

| # | Ideia | Área | Quando |
|---|-------|------|--------|
| 7–10 | Redesenho de comportamento de inimigos | Inimigos | Após combate core resolvido |
| 11–13 | Boss com fases visuais + lógica clara | Boss | Após fix de invulnerabilidade |
| 39/53 | Salas com formas variadas + templates | Mapa | Sprint dedicado de geração |
| 9 | Scaling por composição (não stat) | Inimigos | Requer inimigos com comportamento |

### QUICK WINS — Baixo Esforço, Impacto Visível

| # | Ideia |
|---|-------|
| 62 | 3–4 variações de sprite por tile de parede |
| 74 | Tooltips contextuais no lugar de tutorial |
| 66 | Garantir 5 tipos de sala por andar |
| 45 | Ícones em toda HUD |
| 23 | Props com 1 linha de lore ao interagir |

### PRIORIDADE ABSOLUTA — Top 5 pra fazer esta semana

1. **Fix arco** — mouse direito + movimento livre (bug crítico)
2. **I-frames no roll** — transforma desvio em mecânica real
3. **Hit feedback** — shake + número flutuante + som
4. **Hotbar de poções** — combate sem abrir menu
5. **Barra de invulnerabilidade de boss** — elimina frustração #1

