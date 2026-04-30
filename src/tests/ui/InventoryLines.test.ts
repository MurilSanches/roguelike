import { describe, expect, it } from "vitest";
import { buildCompareLines, buildInventoryLines, buildShopLines } from "../../ui/InventoryLines";
import { createProgress } from "../../entities/PlayerProgress";
import type { ShopItem } from "../../entities/Shop";
import type { Item } from "../../entities/Item";

const makeItem = (kind: Item["kind"], tier = 0): Item => ({
  kind, tier, quantity: 1, pos: { x: 0, y: 0 }, collected: false,
});

describe("buildCompareLines", () => {
  it("retorna 4 linhas", () => {
    const progress = createProgress();
    const item = makeItem("dagger", 1);
    const lines = buildCompareLines(item, progress.equipped);
    expect(lines).toHaveLength(4);
  });

  it("primeira linha é cabeçalho de comparação", () => {
    const item = makeItem("dagger", 0);
    const lines = buildCompareLines(item, createProgress().equipped);
    expect(lines[0]!.text).toContain("COMPARAR");
  });

  it("mostra (vazio) para slot sem item equipado", () => {
    const item = makeItem("sword", 0);
    const lines = buildCompareLines(item, createProgress().equipped);
    expect(lines[1]!.text).toContain("(vazio)");
  });

  it("mostra label do item novo na terceira linha", () => {
    const item = makeItem("bow", 0);
    const lines = buildCompareLines(item, createProgress().equipped);
    expect(lines[2]!.text).toContain("ATK ranged");
  });
});

describe("buildInventoryLines", () => {
  it("retorna 11 linhas com inventário vazio", () => {
    const progress = createProgress();
    const lines = buildInventoryLines(progress, 3, "auto");
    expect(lines).toHaveLength(11);
  });

  it("primeira linha é cabeçalho INVENTÁRIO", () => {
    const lines = buildInventoryLines(createProgress(), 3, "auto");
    expect(lines[0]!.text).toContain("INVENTÁRIO");
  });

  it("linha de botas mostra (vazio) sem botas equipadas", () => {
    const lines = buildInventoryLines(createProgress(), 3, "auto");
    const bootsLine = lines.find(l => l.text.startsWith("Botas:"));
    expect(bootsLine?.text).toContain("(vazio)");
  });

  it("linha de botas mostra rollCooldownBase quando equipadas", () => {
    const progress = createProgress();
    progress.equipped.boots = "swift_boots";
    progress.equipped.bootsTier = 0;
    const lines = buildInventoryLines(progress, 4, "auto");
    const bootsLine = lines.find(l => l.text.startsWith("Botas:"));
    expect(bootsLine?.text).toContain("4");
  });

  it("linha de arco mostra weaponMode quando equipado", () => {
    const progress = createProgress();
    progress.equipped.ranged = "bow";
    progress.equipped.rangedTier = 0;
    const lines = buildInventoryLines(progress, 3, "ranged");
    const rangedLine = lines.find(l => l.text.startsWith("Ranged:"));
    expect(rangedLine?.text).toContain("ranged");
  });

  it("mostra contagem de poções HP", () => {
    const progress = createProgress();
    progress.potions = 3;
    const lines = buildInventoryLines(progress, 3, "auto");
    const potLine = lines.find(l => l.text.includes("Poções HP"));
    expect(potLine?.text).toContain("3");
  });
});

describe("buildShopLines", () => {
  const shopItems: ShopItem[] = [
    { kind: "potion_hp", tier: 0, price: 6, quantity: 2 },
    { kind: "dagger",    tier: 1, price: 20, quantity: 1 },
  ];

  it("retorna cabeçalho + ouro + itens + fechar", () => {
    const lines = buildShopLines(50, shopItems);
    expect(lines.length).toBe(2 + shopItems.length + 1);
  });

  it("exibe ouro do jogador no cabeçalho", () => {
    const lines = buildShopLines(42, shopItems);
    expect(lines[1]!.text).toContain("42");
  });

  it("item acessível aparece em cor clara", () => {
    const lines = buildShopLines(50, shopItems);
    const itemLine = lines[2]!;
    expect(itemLine.color).toBe("#cccccc");
  });

  it("item caro demais aparece em cor escura", () => {
    const lines = buildShopLines(5, shopItems);
    const itemLine = lines[2]!;
    expect(itemLine.color).toBe("#555555");
  });

  it("exibe quantidade quando > 1", () => {
    const lines = buildShopLines(50, shopItems);
    expect(lines[2]!.text).toContain("x2");
  });

  it("não exibe quantidade quando é 1", () => {
    const lines = buildShopLines(50, shopItems);
    expect(lines[3]!.text).not.toContain("x1");
  });

  it("última linha é Fechar", () => {
    const lines = buildShopLines(50, shopItems);
    expect(lines.at(-1)!.text).toContain("Fechar");
  });
});
