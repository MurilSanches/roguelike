export const VIS = { HIDDEN: 0, EXPLORED: 1, VISIBLE: 2 } as const;
export type VisState = (typeof VIS)[keyof typeof VIS];

export const SIGHT_RADIUS = 7;

export class VisibilityMap {
  private readonly data: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new Uint8Array(width * height);
  }

  get(x: number, y: number): VisState {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return VIS.HIDDEN;
    return this.data[y * this.width + x] as VisState;
  }

  forceVisible(x: number, y: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.data[y * this.width + x] = VIS.VISIBLE;
  }

  private set(x: number, y: number, v: VisState): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.data[y * this.width + x] = v;
  }

  // Mark all VISIBLE cells as EXPLORED before recomputing
  private resetVisible(): void {
    for (let i = 0; i < this.data.length; i++) {
      if (this.data[i] === VIS.VISIBLE) this.data[i] = VIS.EXPLORED;
    }
  }

  // Symmetric shadowcasting (octant-based) - classic roguelike FOV
  computeFov(
    ox: number,
    oy: number,
    radius: number,
    isOpaque: (x: number, y: number) => boolean,
  ): void {
    this.resetVisible();
    this.set(ox, oy, VIS.VISIBLE);

    for (let oct = 0; oct < 8; oct++) {
      this.castOctant(ox, oy, radius, 1, 1.0, 0.0, oct, isOpaque);
    }
  }

  private castOctant(
    ox: number,
    oy: number,
    radius: number,
    row: number,
    startSlope: number,
    endSlope: number,
    octant: number,
    isOpaque: (x: number, y: number) => boolean,
  ): void {
    if (startSlope < endSlope) return;
    let newStart = 0;
    let blocked = false;

    for (let dist = row; dist <= radius && !blocked; dist++) {
      for (let dx = -dist; dx <= 0; dx++) {
        const dy = -dist;
        const [cx, cy] = transformOctant(dx, dy, octant);
        const wx = ox + cx;
        const wy = oy + cy;

        const lSlope = (dx - 0.5) / (dy + 0.5);
        const rSlope = (dx + 0.5) / (dy - 0.5);

        if (startSlope < rSlope) continue;
        if (endSlope > lSlope) break;

        if (dx * dx + dy * dy <= radius * radius) {
          this.set(wx, wy, VIS.VISIBLE);
        }

        if (blocked) {
          if (isOpaque(wx, wy)) {
            newStart = rSlope;
          } else {
            blocked = false;
            startSlope = newStart;
          }
        } else if (isOpaque(wx, wy) && dist < radius) {
          blocked = true;
          this.castOctant(ox, oy, radius, dist + 1, startSlope, lSlope, octant, isOpaque);
          newStart = rSlope;
        }
      }
    }
  }
}

// Maps octant index to (dx, dy) transform
const transformOctant = (dx: number, dy: number, oct: number): [number, number] => {
  switch (oct) {
    case 0: return [ dx, -dy];  // N→E top-right
    case 1: return [-dy,  dx];
    case 2: return [ dy,  dx];
    case 3: return [ dx,  dy];
    case 4: return [-dx,  dy];
    case 5: return [ dy, -dx];
    case 6: return [-dy, -dx];
    case 7: return [-dx, -dy];
    default: return [dx, dy];
  }
};
