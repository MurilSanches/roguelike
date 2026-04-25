export interface HighScore {
  depth: number;
  kills: number;
  turns: number;
  level: number;
  seed: number;
  date: string;
}

export interface ScoreStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const KEY = "roguelike_hs";
const MAX = 10;

export class HighScoreManager {
  constructor(private readonly store: ScoreStorage) {}

  load(): HighScore[] {
    try {
      const raw = this.store.getItem(KEY);
      return raw ? (JSON.parse(raw) as HighScore[]) : [];
    } catch {
      return [];
    }
  }

  submit(entry: Omit<HighScore, "date">): { scores: HighScore[]; rank: number } {
    try {
      const scores = this.load();
      const newScore: HighScore = { ...entry, date: new Date().toLocaleDateString("pt-BR") };
      scores.push(newScore);
      scores.sort((a, b) => b.depth !== a.depth ? b.depth - a.depth : b.kills - a.kills);
      const rank = scores.indexOf(newScore) + 1;
      const trimmed = scores.slice(0, MAX);
      this.store.setItem(KEY, JSON.stringify(trimmed));
      return { scores: trimmed, rank };
    } catch {
      return { scores: [], rank: -1 };
    }
  }

  clear(): void {
    this.store.removeItem(KEY);
  }
}
