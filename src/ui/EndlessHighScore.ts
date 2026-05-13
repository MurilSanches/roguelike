import type { ClassId } from "../entities/PlayerClass";
import type { ScoreStorage } from "./HighScoreManager";

export interface EndlessScore {
  depth: number;
  kills: number;
  score: number;
  classId: ClassId | undefined;
  date: string;
}

const KEY_PREFIX = "roguelike_hs_endless_";
const GLOBAL_KEY = "roguelike_hs_endless";
const MAX = 10;

const classKey = (classId: ClassId | undefined): string =>
  classId !== undefined ? `${KEY_PREFIX}${classId}` : GLOBAL_KEY;

export class EndlessHighScoreManager {
  constructor(private readonly store: ScoreStorage) {}

  load(classId: ClassId | undefined): EndlessScore[] {
    try {
      const raw = this.store.getItem(classKey(classId));
      return raw ? (JSON.parse(raw) as EndlessScore[]) : [];
    } catch {
      return [];
    }
  }

  loadAll(): EndlessScore[] {
    try {
      const raw = this.store.getItem(GLOBAL_KEY);
      return raw ? (JSON.parse(raw) as EndlessScore[]) : [];
    } catch {
      return [];
    }
  }

  submit(entry: Omit<EndlessScore, "date">): { scores: EndlessScore[]; rank: number } {
    try {
      const newScore: EndlessScore = { ...entry, date: new Date().toLocaleDateString("pt-BR") };
      const scores = this.load(entry.classId);
      scores.push(newScore);
      scores.sort((a, b) => b.score !== a.score ? b.score - a.score : b.depth - a.depth);
      const rank = scores.indexOf(newScore) + 1;
      const trimmed = scores.slice(0, MAX);
      this.store.setItem(classKey(entry.classId), JSON.stringify(trimmed));
      // also update global list
      const global = this.loadAll();
      global.push(newScore);
      global.sort((a, b) => b.score !== a.score ? b.score - a.score : b.depth - a.depth);
      this.store.setItem(GLOBAL_KEY, JSON.stringify(global.slice(0, MAX)));
      return { scores: trimmed, rank };
    } catch {
      return { scores: [], rank: -1 };
    }
  }

  clear(classId?: ClassId): void {
    if (classId !== undefined) {
      this.store.removeItem(classKey(classId));
    } else {
      this.store.removeItem(GLOBAL_KEY);
    }
  }
}
