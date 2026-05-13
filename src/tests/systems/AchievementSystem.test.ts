import { describe, it, expect } from "vitest";
import {
  checkAchievements,
  unlockedCount,
  ACHIEVEMENT_DEFS,
  type AchievementData,
  type AchievementCheckInput,
} from "../../systems/AchievementSystem";

function emptyData(): AchievementData {
  return { unlocked: {}, classesWon: [] };
}

function baseInput(overrides: Partial<AchievementCheckInput> = {}): AchievementCheckInput {
  return {
    kills: 0,
    depth: 1,
    level: 1,
    gold: 0,
    relicsCount: 0,
    defeatedBossKinds: [],
    isVictory: false,
    endless: false,
    companionRescued: false,
    equippedAllSlots: false,
    eliteKills: 0,
    shadowKills: 0,
    forgeUses: 0,
    potionsUsed: 0,
    classId: undefined,
    ...overrides,
  };
}

describe("AchievementSystem", () => {
  describe("ACHIEVEMENT_DEFS", () => {
    it("has 20 achievements", () => {
      expect(ACHIEVEMENT_DEFS).toHaveLength(20);
    });

    it("all ids are unique", () => {
      const ids = ACHIEVEMENT_DEFS.map(d => d.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe("checkAchievements — kill milestones", () => {
    it("unlocks first_kill on kills=1", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ kills: 1 }));
      expect(newly).toContain("first_kill");
      expect(data.unlocked.first_kill).toBe(true);
    });

    it("unlocks kill_50 on kills=50", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ kills: 50 }));
      expect(newly).toContain("first_kill");
      expect(newly).toContain("kill_50");
    });

    it("unlocks kill_100 on kills=100", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ kills: 100 }));
      expect(newly).toContain("kill_100");
    });

    it("does not double-unlock already-unlocked achievements", () => {
      const data = emptyData();
      data.unlocked.first_kill = true;
      const newly = checkAchievements(data, baseInput({ kills: 1 }));
      expect(newly).not.toContain("first_kill");
    });
  });

  describe("checkAchievements — depth milestones", () => {
    it("unlocks depth_10", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ depth: 10 }));
      expect(newly).toContain("depth_10");
    });

    it("unlocks depth_30", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ depth: 30 }));
      expect(newly).toContain("depth_30");
    });

    it("unlocks depth_60 on isVictory", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ isVictory: true, depth: 60 }));
      expect(newly).toContain("depth_60");
    });

    it("does not unlock depth_60 without isVictory", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ depth: 60, isVictory: false }));
      expect(newly).not.toContain("depth_60");
    });
  });

  describe("checkAchievements — boss achievements", () => {
    it("unlocks boss_slayer on first boss defeat", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ defeatedBossKinds: ["goblin_king"] }));
      expect(newly).toContain("boss_slayer");
    });

    it("unlocks all_bosses on 12 unique boss kinds", () => {
      const data = emptyData();
      const kinds = [
        "goblin_king","ghost_king","sun_wukong","midgard_serpente",
        "orc_king","lich","jiangshi","thor",
        "troll_king","dragon","kun","loki",
      ];
      const newly = checkAchievements(data, baseInput({ defeatedBossKinds: kinds }));
      expect(newly).toContain("all_bosses");
    });

    it("does not unlock all_bosses with fewer than 12", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ defeatedBossKinds: ["goblin_king", "ghost_king", "sun_wukong"] }));
      expect(newly).not.toContain("all_bosses");
    });

    it("não desbloqueia all_bosses com o mesmo boss morto 12 vezes", () => {
      const data = emptyData();
      const kinds = Array.from({ length: 12 }, () => "goblin_king");
      const newly = checkAchievements(data, baseInput({ defeatedBossKinds: kinds }));
      expect(newly).not.toContain("all_bosses");
    });

    it("desbloqueia all_bosses com 12 kinds únicos", () => {
      const data = emptyData();
      const kinds = [
        "goblin_king","ghost_king","sun_wukong","midgard_serpente",
        "orc_king","lich","jiangshi","thor",
        "troll_king","dragon","kun","loki",
      ];
      const newly = checkAchievements(data, baseInput({ defeatedBossKinds: kinds }));
      expect(newly).toContain("all_bosses");
    });
  });

  describe("checkAchievements — collection", () => {
    it("unlocks full_relic on 3 relics", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ relicsCount: 3 }));
      expect(newly).toContain("full_relic");
    });

    it("unlocks gold_500 on gold >= 500", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ gold: 500 }));
      expect(newly).toContain("gold_500");
    });

    it("unlocks level_10 on level 10", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ level: 10 }));
      expect(newly).toContain("level_10");
    });
  });

  describe("checkAchievements — combat special", () => {
    it("unlocks shadow_slayer on shadowKills >= 1", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ shadowKills: 1 }));
      expect(newly).toContain("shadow_slayer");
    });

    it("unlocks elite_5 on eliteKills >= 5", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ eliteKills: 5 }));
      expect(newly).toContain("elite_5");
    });
  });

  describe("checkAchievements — endless", () => {
    it("unlocks endless_start when endless=true", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ endless: true, depth: 61 }));
      expect(newly).toContain("endless_start");
    });

    it("unlocks endless_80 when endless=true and depth>=80", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ endless: true, depth: 80 }));
      expect(newly).toContain("endless_80");
    });

    it("does not unlock endless_80 without endless flag", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ endless: false, depth: 80 }));
      expect(newly).not.toContain("endless_80");
    });
  });

  describe("checkAchievements — equipment and companions", () => {
    it("unlocks full_loadout when all slots equipped", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ equippedAllSlots: true }));
      expect(newly).toContain("full_loadout");
    });

    it("unlocks companion_rescued when companionRescued=true", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ companionRescued: true }));
      expect(newly).toContain("companion_rescued");
    });
  });

  describe("checkAchievements — forge and potions", () => {
    it("unlocks forge_master on forgeUses >= 5", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ forgeUses: 5 }));
      expect(newly).toContain("forge_master");
    });

    it("unlocks no_potions_15 on depth>=15 with 0 potions used", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ depth: 15, potionsUsed: 0 }));
      expect(newly).toContain("no_potions_15");
    });

    it("does not unlock no_potions_15 if potions were used", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ depth: 15, potionsUsed: 1 }));
      expect(newly).not.toContain("no_potions_15");
    });

    it("does not unlock no_potions_15 before depth 15", () => {
      const data = emptyData();
      const newly = checkAchievements(data, baseInput({ depth: 14, potionsUsed: 0 }));
      expect(newly).not.toContain("no_potions_15");
    });
  });

  describe("checkAchievements — all classes", () => {
    const CLASS_IDS = ["guerreiro", "arqueiro", "mago", "samurai", "bardo", "bandoleiro"];

    it("does not unlock all_classes with fewer than 6 wins", () => {
      const data: AchievementData = { unlocked: {}, classesWon: ["guerreiro", "mago"] };
      const newly = checkAchievements(data, baseInput({ isVictory: true, classId: "arqueiro" }));
      expect(newly).not.toContain("all_classes");
    });

    it("unlocks all_classes when 6th class wins", () => {
      const data: AchievementData = {
        unlocked: {},
        classesWon: ["guerreiro", "arqueiro", "mago", "samurai", "bardo"],
      };
      const newly = checkAchievements(data, baseInput({ isVictory: true, classId: "bandoleiro" }));
      expect(newly).toContain("all_classes");
    });

    it("adds classId to classesWon on victory", () => {
      const data = emptyData();
      checkAchievements(data, baseInput({ isVictory: true, classId: "guerreiro" }));
      expect(data.classesWon).toContain("guerreiro");
    });

    it("does not add duplicate classId", () => {
      const data: AchievementData = { unlocked: {}, classesWon: ["guerreiro"] };
      checkAchievements(data, baseInput({ isVictory: true, classId: "guerreiro" }));
      expect(data.classesWon.filter(c => c === "guerreiro")).toHaveLength(1);
    });

    it("does not add classId if not isVictory", () => {
      const data = emptyData();
      checkAchievements(data, baseInput({ isVictory: false, classId: "guerreiro" }));
      expect(data.classesWon).not.toContain("guerreiro");
    });

    it("covers all 6 class IDs", () => {
      expect(CLASS_IDS).toHaveLength(6);
    });
  });

  describe("unlockedCount", () => {
    it("returns 0 for empty data", () => {
      expect(unlockedCount(emptyData())).toBe(0);
    });

    it("counts only true values", () => {
      const data: AchievementData = {
        unlocked: { first_kill: true, kill_50: true, depth_10: false },
        classesWon: [],
      };
      expect(unlockedCount(data)).toBe(2);
    });

    it("retorna 20 quando todas desbloqueadas", () => {
      const data = emptyData();

      checkAchievements(data, baseInput({
        kills: 100, depth: 15, level: 10, gold: 500,
        relicsCount: 3,
        defeatedBossKinds: [
          "goblin_king","ghost_king","sun_wukong","midgard_serpente",
          "orc_king","lich","jiangshi","thor",
          "troll_king","dragon","kun","loki",
        ],
        isVictory: true,
        companionRescued: true, equippedAllSlots: true,
        eliteKills: 5, shadowKills: 1, forgeUses: 5,
        potionsUsed: 0, classId: "guerreiro",
      }));

      // endless_start, endless_80 e depth_30 precisam de chamada separada
      checkAchievements(data, baseInput({ endless: true, depth: 80 }));

      // all_classes precisa de 6 vitórias com classes distintas
      for (const cls of ["arqueiro", "mago", "samurai", "bardo", "bandoleiro"]) {
        checkAchievements(data, baseInput({ isVictory: true, classId: cls }));
      }

      expect(unlockedCount(data)).toBe(20);
    });
  });
});
