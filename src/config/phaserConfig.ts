import * as Phaser from "phaser";
import { BootScene } from "../scenes/BootScene";
import { ClassSelectScene } from "../scenes/ClassSelectScene";
import { CreditsScene } from "../scenes/CreditsScene";
import { GameOverScene } from "../scenes/GameOverScene";
import { GameScene } from "../scenes/GameScene";
import { HighScoresScene } from "../scenes/HighScoresScene";
import { OptionsScene } from "../scenes/OptionsScene";
import { TitleScene } from "../scenes/TitleScene";
import { UpgradeShopScene } from "../scenes/UpgradeShopScene";
import { VictoryScene } from "../scenes/VictoryScene";
import { AchievementsScene } from "../scenes/AchievementsScene";

export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;
export const TILE_SIZE = 32;

export const phaserConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#0a0a0a",
  scene: [BootScene, TitleScene, ClassSelectScene, UpgradeShopScene, GameScene, GameOverScene, VictoryScene, HighScoresScene, AchievementsScene, OptionsScene, CreditsScene],
  pixelArt: true,
  roundPixels: true,
  parent: "app",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
};
