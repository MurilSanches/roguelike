import {
  checkAchievements, saveAchievements, ACHIEVEMENT_DEFS,
  type AchievementData, type AchievementCheckInput,
} from "../systems/AchievementSystem";
import type { GameHUD } from "./GameHUD";

export class AchievementTracker {
  constructor(
    private readonly data: AchievementData,
    private readonly hud: GameHUD,
  ) {}

  /** Checks achievements, persists, and shows toast for each newly unlocked. */
  check(input: AchievementCheckInput): void {
    const newly = checkAchievements(this.data, input);
    if (newly.length === 0) return;
    saveAchievements(this.data);
    for (const id of newly) {
      const def = ACHIEVEMENT_DEFS.find(d => d.id === id);
      if (def) this.hud.showAchievement(def.label);
    }
  }

  /** Victory-only check: persists but shows no toast (victory scene handles display). */
  checkVictory(input: AchievementCheckInput): void {
    const newly = checkAchievements(this.data, input);
    if (newly.length > 0) saveAchievements(this.data);
  }
}
