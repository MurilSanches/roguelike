import { describe, expect, it } from "vitest";
import { getTheme } from "../../config/floorTheme";

describe("getTheme", () => {
  it("depth 1 → goblin_cave",               () => expect(getTheme(1).id).toBe("goblin_cave"));
  it("depth 5 → goblin_cave",               () => expect(getTheme(5).id).toBe("goblin_cave"));
  it("depth 6 → catacombs",                 () => expect(getTheme(6).id).toBe("catacombs"));
  it("depth 10 → catacombs",                () => expect(getTheme(10).id).toBe("catacombs"));
  it("depth 11 → china",                    () => expect(getTheme(11).id).toBe("china"));
  it("depth 15 → china",                    () => expect(getTheme(15).id).toBe("china"));
  it("depth 16 → goblin_cave (ciclo 2)",    () => expect(getTheme(16).id).toBe("goblin_cave"));
  it("depth 20 → goblin_cave",              () => expect(getTheme(20).id).toBe("goblin_cave"));
  it("depth 21 → catacombs (ciclo 2)",      () => expect(getTheme(21).id).toBe("catacombs"));
  it("depth 25 → catacombs",                () => expect(getTheme(25).id).toBe("catacombs"));
  it("depth 26 → china (ciclo 2)",          () => expect(getTheme(26).id).toBe("china"));
  it("depth 31 → goblin_cave (ciclo 3)",    () => expect(getTheme(31).id).toBe("goblin_cave"));

  it("nome da caverna correto",  () => expect(getTheme(1).name).toBe("Caverna Goblin"));
  it("nome catacumba correto",   () => expect(getTheme(6).name).toBe("Catacumba dos Mortos"));

  it("torchColor diferente entre temas", () => {
    expect(getTheme(1).torchColor).not.toBe(getTheme(6).torchColor);
  });
});
