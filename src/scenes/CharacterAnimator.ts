import * as Phaser from "phaser";

export class CharacterAnimator {
  private baseScales = new WeakMap<Phaser.GameObjects.Image, number>();

  constructor(private scene: Phaser.Scene) {}

  startIdle(go: Phaser.GameObjects.Image, phaseMs = 0): void {
    const base = go.scaleX;
    this.baseScales.set(go, base);
    this.scene.tweens.add({
      targets: go,
      scaleX: base * 0.96,
      scaleY: base * 1.04,
      duration: 1000 + Math.random() * 600,
      ease: "Sine.easeInOut",
      yoyo: true,
      repeat: -1,
      delay: phaseMs,
    });
  }

  playAttack(go: Phaser.GameObjects.Image): void {
    const base = this.baseScales.get(go) ?? go.scaleX;
    this.scene.tweens.killTweensOf(go);
    this.scene.tweens.add({
      targets: go,
      scaleX: base * 1.3,
      scaleY: base * 1.3,
      duration: 80,
      ease: "Back.easeOut",
      yoyo: true,
      onComplete: () => this._resumeIdle(go),
    });
  }

  playHurt(go: Phaser.GameObjects.Image): void {
    const base = this.baseScales.get(go) ?? go.scaleX;
    go.setTint(0xff2222);
    this.scene.tweens.killTweensOf(go);
    this.scene.tweens.add({
      targets: go,
      scaleX: base * 0.8,
      scaleY: base * 1.2,
      duration: 70,
      ease: "Quad.easeOut",
      yoyo: true,
      onComplete: () => {
        if (go.active) go.clearTint();
        this._resumeIdle(go);
      },
    });
  }

  playDeath(go: Phaser.GameObjects.Image, onComplete: () => void): void {
    const base = this.baseScales.get(go) ?? go.scaleX;
    this.scene.tweens.killTweensOf(go);
    this.scene.tweens.add({
      targets: go,
      scaleX: base * 1.5,
      scaleY: 0,
      alpha: 0,
      duration: 380,
      ease: "Quad.easeIn",
      onComplete,
    });
  }

  private _resumeIdle(go: Phaser.GameObjects.Image): void {
    if (!go.active) return;
    const base = this.baseScales.get(go) ?? go.scaleX;
    go.setScale(base);
    this.startIdle(go, 0);
  }
}
