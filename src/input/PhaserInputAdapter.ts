import * as Phaser from "phaser";
import type { DirectionProvider } from "../entities/Player";

interface Dir {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

type KeyName = "left" | "right" | "up" | "down";

const KEY_DIR: Record<KeyName, Dir> = {
  left:  { x: -1, y:  0 },
  right: { x:  1, y:  0 },
  up:    { x:  0, y: -1 },
  down:  { x:  0, y:  1 },
};

export class PhaserInputAdapter implements DirectionProvider {
  private readonly keys: Phaser.Types.Input.Keyboard.CursorKeys &
    Record<"w" | "s" | "a" | "d", Phaser.Input.Keyboard.Key>;
  private pressOrder: KeyName[] = [];

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = {
      ...kb.createCursorKeys(),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    } as typeof this.keys;

    this.setupListeners(scene);
  }

  private setupListeners(scene: Phaser.Scene): void {
    const add = (name: KeyName, key: Phaser.Input.Keyboard.Key) => {
      key.on("down", () => {
        if (!this.pressOrder.includes(name)) this.pressOrder.push(name);
      });
      key.on("up", () => {
        const idx = this.pressOrder.indexOf(name);
        if (idx >= 0) this.pressOrder.splice(idx, 1);
      });
    };
    add("left",  this.keys.left);
    add("right", this.keys.right);
    add("up",    this.keys.up);
    add("down",  this.keys.down);
    add("left",  this.keys.a);
    add("right", this.keys.d);
    add("up",    this.keys.w);
    add("down",  this.keys.s);

    scene.events.on(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.pressOrder = [];
    });
  }

  peekDirection(): Dir | null {
    if (this.pressOrder.length === 0) return null;
    return KEY_DIR[this.pressOrder[this.pressOrder.length - 1]!] ?? null;
  }

  clear(): void {
    this.pressOrder = [];
  }
}
