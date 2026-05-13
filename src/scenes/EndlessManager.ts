import { calcEndlessScore } from "../systems/EndlessScaling";
import { EndlessHighScoreManager } from "../ui/EndlessHighScore";
import type { ClassId } from "../entities/PlayerClass";

export class EndlessManager {
  private readonly highScores = new EndlessHighScoreManager(window.localStorage);

  constructor(readonly active: boolean) {}

  calcScore(depth: number, kills: number, classId: ClassId | undefined): number {
    return calcEndlessScore(depth, kills, classId);
  }

  submitScore(depth: number, kills: number, classId: ClassId | undefined): void {
    this.highScores.submit({
      depth,
      kills,
      score: this.calcScore(depth, kills, classId),
      classId,
    });
  }
}
