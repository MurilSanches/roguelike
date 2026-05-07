import cursedGroundUrl from "../assets/tilesets/cursed_ground.png?url";
import undeadGroundUrl from "../assets/tilesets/undead_ground.png?url";

export type ThemeId = "goblin_cave" | "catacombs" | "china";

export interface TilesheetConfig {
  url: string;
  cols: number;
  floorFrame: number;
  wallFrame: number;
}

export interface FloorTheme {
  id: ThemeId;
  name: string;
  wallFill: number;
  wallBorder: number;
  floorFill: number;
  floorBorder: number;
  torchColor: number;
  ambientFreqs: readonly number[];
  ambientAmps: readonly number[];
  tilesheet?: TilesheetConfig;
}

const GOBLIN_CAVE: FloorTheme = {
  id: "goblin_cave",
  name: "Caverna Goblin",
  wallFill:   0x3a342a,
  wallBorder: 0x1a140a,
  floorFill:   0x161616,
  floorBorder: 0x222222,
  torchColor: 0x1a0800,
  ambientFreqs: [55, 110, 165, 220],
  ambientAmps:  [0.50, 0.32, 0.18, 0.08],
  tilesheet: {
    url: cursedGroundUrl,
    cols: 40,
    floorFrame: 83,
    wallFrame:  1748,
  },
};

const CATACOMBS: FloorTheme = {
  id: "catacombs",
  name: "Catacumba dos Mortos",
  wallFill:   0x1a1a2e,
  wallBorder: 0x0a0a1a,
  floorFill:   0x0d0d18,
  floorBorder: 0x1a1a2a,
  torchColor: 0x060618,
  ambientFreqs: [82, 110, 146, 195],
  ambientAmps:  [0.45, 0.28, 0.14, 0.06],
  tilesheet: {
    url: undeadGroundUrl,
    cols: 26,
    floorFrame: 54,
    wallFrame:  527,
  },
};

const CHINA_MYTHOLOGY: FloorTheme = {
  id: "china",
  name: "Mitologia Chinesa",
  wallFill:   0x2a1a0a,
  wallBorder: 0x660000,
  floorFill:   0x0f0e0a,
  floorBorder: 0x1a1508,
  torchColor: 0x1a0500,
  ambientFreqs: [110, 220, 330, 440],
  ambientAmps:  [0.40, 0.25, 0.15, 0.07],
};

export const FLOOR_THEMES: Record<ThemeId, FloorTheme> = {
  goblin_cave: GOBLIN_CAVE,
  catacombs:   CATACOMBS,
  china:       CHINA_MYTHOLOGY,
};

// 15-floor cycle: depths 1-5 = cave, 6-10 = catacombs, 11-15 = china, repeats
export function getTheme(depth: number): FloorTheme {
  const posInCycle = ((depth - 1) % 15) + 1;
  if (posInCycle <= 5)  return GOBLIN_CAVE;
  if (posInCycle <= 10) return CATACOMBS;
  return CHINA_MYTHOLOGY;
}
