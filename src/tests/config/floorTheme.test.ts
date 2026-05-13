import { describe, expect, it } from "vitest";
import { getTheme } from "../../config/floorTheme";

describe("getTheme", () => {
  it("depth 1 → goblin_cave",              () => expect(getTheme(1).id).toBe("goblin_cave"));
  it("depth 5 → goblin_cave",              () => expect(getTheme(5).id).toBe("goblin_cave"));
  it("depth 6 → catacombs",               () => expect(getTheme(6).id).toBe("catacombs"));
  it("depth 10 → catacombs",              () => expect(getTheme(10).id).toBe("catacombs"));
  it("depth 11 → china",                  () => expect(getTheme(11).id).toBe("china"));
  it("depth 15 → china",                  () => expect(getTheme(15).id).toBe("china"));
  it("depth 16 → nordic",                 () => expect(getTheme(16).id).toBe("nordic"));
  it("depth 20 → nordic",                 () => expect(getTheme(20).id).toBe("nordic"));
  it("depth 21 → goblin_cave (ciclo 2)",  () => expect(getTheme(21).id).toBe("goblin_cave"));
  it("depth 25 → goblin_cave",            () => expect(getTheme(25).id).toBe("goblin_cave"));
  it("depth 26 → catacombs (ciclo 2)",    () => expect(getTheme(26).id).toBe("catacombs"));
  it("depth 30 → catacombs",             () => expect(getTheme(30).id).toBe("catacombs"));
  it("depth 31 → china (ciclo 2)",        () => expect(getTheme(31).id).toBe("china"));
  it("depth 35 → china",                  () => expect(getTheme(35).id).toBe("china"));
  it("depth 36 → nordic (ciclo 2)",       () => expect(getTheme(36).id).toBe("nordic"));
  it("depth 40 → nordic",                 () => expect(getTheme(40).id).toBe("nordic"));
  it("depth 41 → goblin_cave (ciclo 3)",  () => expect(getTheme(41).id).toBe("goblin_cave"));

  it("nome caverna correto",  () => expect(getTheme(1).name).toBe("Caverna Goblin"));
  it("nome catacumba correto", () => expect(getTheme(6).name).toBe("Catacumba dos Mortos"));
  it("nome nordico correto",   () => expect(getTheme(16).name).toBe("Terras Nórdicas"));

  it("torchColor diferente entre temas", () => {
    expect(getTheme(1).torchColor).not.toBe(getTheme(6).torchColor);
    expect(getTheme(6).torchColor).not.toBe(getTheme(16).torchColor);
  });
});
