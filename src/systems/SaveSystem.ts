import type { PlayerProgress } from "../entities/PlayerProgress";
import type { FloorPlan } from "../world/FloorPlan";

const SAVE_KEY = "roguelike_save";

export interface RunSave {
  seed: number;
  depth: number;
  progress: PlayerProgress;
  floorPlan?: FloorPlan;
  timestamp: number;
}

export function saveRun(seed: number, depth: number, progress: PlayerProgress, floorPlan?: FloorPlan): void {
  const save: RunSave = {
    seed,
    depth,
    progress,
    ...(floorPlan !== undefined ? { floorPlan } : {}),
    timestamp: Date.now(),
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

export function loadRun(): RunSave | null {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RunSave;
  } catch {
    return null;
  }
}

export function deleteSave(): void {
  localStorage.removeItem(SAVE_KEY);
}

export function hasSave(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null;
}
