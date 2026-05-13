import * as Phaser from "phaser";
import { COLOR } from "../config/colors";
import { FOG_MAX_ALPHA, FOG_EXPLORED_ALPHA } from "../config/ui";
import { WORLD_W, WORLD_H, TORCH_LIGHT_RADIUS } from "../config/gameConstants";
import { SIGHT_RADIUS, VIS, type VisibilityMap } from "../world/Visibility";
import type { Floor } from "../world/Floor";
import type { Prop } from "../entities/Prop";

export class FogRenderer {
  // Dirty-tracking: skip setFillStyle when state unchanged
  private readonly prevColor: Uint32Array;
  private readonly prevAlpha: Uint8Array;
  // Flat torchLight buffer — avoids Map + string key per frame
  private readonly torchBuf: Float32Array;

  constructor(
    private readonly fogGOs: Phaser.GameObjects.Rectangle[],
    private readonly torchColor: number = COLOR.FOG_TORCH,
  ) {
    const n = fogGOs.length;
    // Sentinel value 0xff on prevAlpha forces first-frame draw
    this.prevColor = new Uint32Array(n);
    this.prevAlpha = new Uint8Array(n).fill(0xff);
    this.torchBuf  = new Float32Array(WORLD_W * WORLD_H);
  }

  render(
    px: number,
    py: number,
    visibility: VisibilityMap,
    floor: Floor,
    props: Prop[],
    sightRadius = SIGHT_RADIUS,
  ): void {
    visibility.computeFov(px, py, sightRadius, (cx, cy) => !floor.isWalkable(cx, cy));

    // Reset torchBuf (-1 = no torch influence)
    this.torchBuf.fill(-1);
    for (const prop of props) {
      if (!prop.alive || prop.kind !== "torch") continue;
      if (visibility.get(prop.pos.x, prop.pos.y) !== VIS.VISIBLE) continue;
      for (let dy = -TORCH_LIGHT_RADIUS; dy <= TORCH_LIGHT_RADIUS; dy++) {
        for (let dx = -TORCH_LIGHT_RADIUS; dx <= TORCH_LIGHT_RADIUS; dx++) {
          const dist = Math.abs(dx) + Math.abs(dy);
          if (dist > TORCH_LIGHT_RADIUS) continue;
          const tx = prop.pos.x + dx;
          const ty = prop.pos.y + dy;
          if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) continue;
          visibility.forceVisible(tx, ty);
          const alpha = dist <= 1 ? 0 : 0.18 + (dist / TORCH_LIGHT_RADIUS) * 0.42;
          const bidx = ty * WORLD_W + tx;
          const prev = this.torchBuf[bidx]!;
          if (prev < 0 || alpha < prev) this.torchBuf[bidx] = alpha;
        }
      }
    }

    for (let ty = 0; ty < WORLD_H; ty++) {
      for (let tx = 0; tx < WORLD_W; tx++) {
        const idx = ty * WORLD_W + tx;
        const vis = visibility.get(tx, ty);
        let color: number;
        let alpha: number;

        if (vis === VIS.VISIBLE) {
          const torchAlpha = this.torchBuf[idx]!;
          const dist = Math.abs(tx - px) + Math.abs(ty - py);
          const playerAlpha = dist <= 3
            ? 0
            : Math.min(((dist - 3) / (sightRadius - 3)) * FOG_MAX_ALPHA, FOG_MAX_ALPHA);
          if (torchAlpha >= 0) {
            color = this.torchColor;
            alpha = Math.min(playerAlpha, torchAlpha);
          } else if (dist <= 3) {
            color = COLOR.FOG_HIDDEN;
            alpha = 0;
          } else {
            color = this.torchColor;
            alpha = playerAlpha;
          }
        } else if (vis === VIS.EXPLORED) {
          color = COLOR.FOG_HIDDEN;
          alpha = FOG_EXPLORED_ALPHA;
        } else {
          color = COLOR.FOG_HIDDEN;
          alpha = 1;
        }

        // Dirty check — skip if unchanged
        const alphaInt = Math.round(alpha * 255);
        if (this.prevColor[idx] !== color || this.prevAlpha[idx] !== alphaInt) {
          this.prevColor[idx] = color;
          this.prevAlpha[idx] = alphaInt;
          this.fogGOs[idx]!.setFillStyle(color, alpha);
        }
      }
    }
  }
}
