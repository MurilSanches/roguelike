export type MessageTone = "info" | "combat" | "death" | "good" | "bad";

export interface LogEntry {
  readonly text: string;
  readonly tone: MessageTone;
  readonly turn: number;
}

const DEFAULT_CAPACITY = 50;

export class MessageLog {
  private readonly capacity: number;
  private readonly entries: LogEntry[] = [];
  private turn = 0;

  constructor(capacity: number = DEFAULT_CAPACITY) {
    if (capacity <= 0) throw new Error("MessageLog capacity must be > 0");
    this.capacity = capacity;
  }

  get size(): number {
    return this.entries.length;
  }

  get currentTurn(): number {
    return this.turn;
  }

  advanceTurn(): void {
    this.turn += 1;
  }

  push(text: string, tone: MessageTone = "info"): LogEntry {
    const entry: LogEntry = { text, tone, turn: this.turn };
    this.entries.push(entry);
    if (this.entries.length > this.capacity) {
      this.entries.splice(0, this.entries.length - this.capacity);
    }
    return entry;
  }

  recent(n: number): LogEntry[] {
    if (n <= 0) return [];
    return this.entries.slice(-n);
  }

  all(): readonly LogEntry[] {
    return this.entries;
  }

  clear(): void {
    this.entries.length = 0;
    this.turn = 0;
  }
}
