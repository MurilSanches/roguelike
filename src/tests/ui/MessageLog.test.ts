import { describe, expect, it } from "vitest";
import { MessageLog } from "../../ui/MessageLog";

describe("MessageLog", () => {
  it("inicia vazio", () => {
    const log = new MessageLog();
    expect(log.size).toBe(0);
    expect(log.recent(5)).toEqual([]);
  });

  it("push adiciona entry com tone default 'info'", () => {
    const log = new MessageLog();
    log.push("hello");
    expect(log.size).toBe(1);
    expect(log.recent(1)[0]!.text).toBe("hello");
    expect(log.recent(1)[0]!.tone).toBe("info");
  });

  it("push respeita tone explicito", () => {
    const log = new MessageLog();
    log.push("died", "death");
    expect(log.recent(1)[0]!.tone).toBe("death");
  });

  it("recent(n) retorna ultimas n entries em ordem", () => {
    const log = new MessageLog();
    log.push("a");
    log.push("b");
    log.push("c");
    const r = log.recent(2);
    expect(r.map((e) => e.text)).toEqual(["b", "c"]);
  });

  it("recent(n) com n > size retorna tudo", () => {
    const log = new MessageLog();
    log.push("a");
    log.push("b");
    expect(log.recent(10).map((e) => e.text)).toEqual(["a", "b"]);
  });

  it("recent(0) retorna array vazio", () => {
    const log = new MessageLog();
    log.push("a");
    expect(log.recent(0)).toEqual([]);
  });

  it("respeita capacidade (FIFO) quando excede", () => {
    const log = new MessageLog(3);
    log.push("a");
    log.push("b");
    log.push("c");
    log.push("d");
    expect(log.size).toBe(3);
    expect(log.all().map((e) => e.text)).toEqual(["b", "c", "d"]);
  });

  it("advanceTurn incrementa e marca turn nas entries posteriores", () => {
    const log = new MessageLog();
    log.push("before");
    log.advanceTurn();
    log.advanceTurn();
    log.push("after");
    expect(log.recent(2)[0]!.turn).toBe(0);
    expect(log.recent(2)[1]!.turn).toBe(2);
  });

  it("clear reseta entries e turn", () => {
    const log = new MessageLog();
    log.push("x");
    log.advanceTurn();
    log.clear();
    expect(log.size).toBe(0);
    expect(log.currentTurn).toBe(0);
  });

  it("rejeita capacidade <= 0", () => {
    expect(() => new MessageLog(0)).toThrow();
    expect(() => new MessageLog(-3)).toThrow();
  });
});
