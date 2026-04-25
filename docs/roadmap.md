# Roguelike — Roadmap Completo (Phaser 3)

## Stack Técnica
- **Engine**: Phaser 3 (WebGL + Canvas)
- **Linguagem**: TypeScript (strict mode)
- **Build**: Vite
- **Testes**: Vitest (lógica pura — sem canvas/DOM)
- **RNG**: Mulberry32 (seeded, reproduzível)
- **Movimento**: Grid-locked com lerp visual (gridPos = verdade lógica, renderPos = float interpolado)
- **Combate**: Turn-based por ação (bump melee; ranged nas Fases 6+)
- **Saves**: Apenas high scores + settings em localStorage

---

## ✅ Fase 0 — Bootstrap
TypeScript + Vite + Vitest. Quadrado azul em grid, game loop fixo 60Hz com accumulator.

## ✅ Fase 1 — Geração de Dungeon + Câmera
Floor, DungeonGenerator (BFS, quartos, corredores L), Camera com lerp, Player walkability.

## ✅ Fase 2 — Combate Melee + Goblins
Stats, Actor, CombatSystem, AISystem (BFS), Enemy, MessageLog, HUD básico.
Intent pattern: Player retorna `Action`, Game resolve. 132 testes passando.

## 🔄 Fase M — Migração Phaser 3

### O que fica intocado (lógica pura)
`math`, `rng`, `Tile`, `Room`, `Floor`, `DungeonGenerator`, `Stats`, `PlayerProgress`,
`Actor`, `spawnEnemies`, `CombatSystem`, `AISystem`, `MessageLog`, `Action`

### O que é deletado (Phaser substitui)
| Arquivo | Substituído por |
|---|---|
| `GameLoop.ts` | `Scene.update()` do Phaser |
| `InputHandler.ts` | `PhaserInputAdapter` |
| `Camera.ts` | `this.cameras.main` nativa |
| `Renderer.ts`, `ColorRectStrategy.ts` | GameObjects Phaser |
| `HUDRenderer.ts` | Phaser Text/Rectangle + DOM |
| `tileVisuals.ts` | Tilemap + texturas |

### Novos arquivos
```
src/config/phaserConfig.ts
src/input/PhaserInputAdapter.ts   (implementa DirectionProvider)
src/scenes/BootScene.ts           (cria texturas placeholder)
src/scenes/TitleScene.ts
src/scenes/GameScene.ts           (porta Game.ts)
src/scenes/GameOverScene.ts
```

### Renderização Fase M (sem sprites ainda)
- Tilemap estático gerado de `Floor` data via `this.make.tilemap({ data: array2D })`
- Texturas geradas programaticamente via `Graphics` → `generateTexture`
- Player/Enemy: `Phaser.GameObjects.Rectangle` em coordenadas de mundo
- Camera: `this.cameras.main.startFollow(playerGO)`

## Fase 3 — MVP (Phaser Scenes)
- Transição de andares: `EXIT` tile → `this.scene.restart({ depth })`
- `TitleScene`: tela inicial com seed opcional
- `GameOverScene`: depth/kills/turns + "Jogar de novo"
- XP + level up (`PlayerProgress` já implementado)
- Inventário básico: poção de cura (pickup auto, tecla Q)
- Scaling de inimigos: `maxPerRoom = 1 + floor(depth × 0.7)`
- HUD Phaser: barra de HP animada, log de mensagens, nível

## Fase 4 — Art + Tilemap
- Tileset pixel art (player, goblin, wall, floor, exit, items)
- Phaser Tilemaps com tileset real
- Spritesheet + `AnimationManager` para player (idle/walk/attack)
- Goblin: animação idle/hurt
- Fog of war: tiles mascarados por distância do player

## Fase 5 — Novos Inimigos + Combate Profundo
- Orc (HP alto, lento, defesa 2)
- Esqueleto (ranged, arremessa osso)
- Troll (regenera 1 HP/turno)
- Boss Fase 1: Goblin King (HP 40, 3 fases por HP threshold)
- HP bar do boss acima do sprite

## Fase 6 — Tiro + Projéteis
- Arco/cajado como weapons equipáveis
- Projétil: `Phaser.Tweens` para trajetória ~100ms
- Colisão com paredes e inimigos
- Partículas Phaser no impacto
- Linha de visão destacada ao mirar

## Fase 7 — Weapons + Equipamento
- Slots: weapon, armor, accessory
- Items: espada, adaga, cajado, arco, armadura, anel de velocidade
- Altar de upgrades no dungeon
- Scrolls: teleporte, bola de fogo, identificação
- Loot drop por tipo de inimigo

## Fase 8 — Áudio
- `Phaser.Sound.WebAudioSoundManager`
- SFX: ataque, hit, morte, passos, coleta de item
- Música ambiente dungeon (loop)
- Música boss
- Volume configurável

## Fase 9 — Boss Fights Elaborados
- Boss Fase 2: Lich (multi-fase, invoca esqueletos, AOE de gelo)
- Boss Fase 3: Dragão Ancião (multi-tile 2×2, breath attack em linha)
- Cutscene de entrada: camera zoom + tween
- HP bar multi-fase com cores por threshold

## Fase 10 — Polish + High Scores
- Screen shake em hits pesados
- Hit flash sprite (tween de alpha)
- Phaser 2D Lighting (tochas, player emite luz)
- Partículas: morte, level-up, poção
- High scores localStorage (top 10: seed, depth, kills)
- Menu completo: Start, Opções, High Scores, Créditos
- Animação de intro

---

## Arquivos de lógica com testes (nunca tocam em Phaser)
```
src/utils/math.test.ts
src/utils/rng.test.ts
src/world/Room.test.ts
src/world/Floor.test.ts
src/world/DungeonGenerator.test.ts
src/world/Camera.test.ts          ← vai ser deletado junto com Camera.ts
src/entities/Stats.test.ts
src/entities/Player.test.ts
src/entities/PlayerProgress.test.ts
src/entities/spawnEnemies.test.ts
src/systems/CombatSystem.test.ts
src/systems/AISystem.test.ts
src/ui/MessageLog.test.ts
```
