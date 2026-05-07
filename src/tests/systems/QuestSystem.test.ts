import { describe, expect, it } from "vitest";
import {
  notifyKill,
  notifyDamageTaken, notifyTurnCount, notifyWeaponKill,
  notifyRoomCleared, notifyEliteKill, notifyPlayerAttacked, notifyRoomEntered,
  claimReward, pendingRewardQuests,
} from "../../systems/QuestSystem";
import {
  makeKillQuest, makeNoDamageQuest, makeSpeedFloorQuest,
  makeWeaponOnlyQuest, makePacifistRoomQuest, makeEliteHuntQuest,
  type Quest,
} from "../../entities/Quest";

describe("notifyKill", () => {
  it("increments kill quest", () => {
    const q = makeKillQuest(3, 50);
    notifyKill([q]);
    expect(q.current).toBe(1);
    expect(q.completed).toBe(false);
    notifyKill([q]); notifyKill([q]);
    expect(q.completed).toBe(true);
  });
});

describe("notifyDamageTaken", () => {
  it("fails no_damage quest", () => {
    const q = makeNoDamageQuest(75);
    notifyDamageTaken([q]);
    expect(q.failed).toBe(true);
    expect(q.completed).toBe(false);
  });

  it("does not affect other quest types", () => {
    const q = makeKillQuest(5, 50);
    notifyDamageTaken([q]);
    expect(q.failed).toBeUndefined();
  });
});

describe("notifyTurnCount", () => {
  it("completes speed_floor within budget", () => {
    const q = makeSpeedFloorQuest(100, 30, 200);
    notifyTurnCount([q], 125); // 125 <= 130
    expect(q.completed).toBe(true);
  });

  it("does not complete speed_floor over budget", () => {
    const q = makeSpeedFloorQuest(100, 30, 200);
    notifyTurnCount([q], 135); // 135 > 130
    expect(q.completed).toBe(false);
  });

  it("completes no_damage if not failed", () => {
    const q = makeNoDamageQuest(75);
    notifyTurnCount([q], 999);
    expect(q.completed).toBe(true);
    expect(q.failed).toBe(false);
  });

  it("discards no_damage if failed", () => {
    const q = makeNoDamageQuest(75);
    notifyDamageTaken([q]);
    notifyTurnCount([q], 999);
    expect(q.rewarded).toBe(true); // discarded
    expect(q.completed).toBe(false);
  });
});

describe("notifyWeaponKill", () => {
  it("increments weapon_only with matching kind", () => {
    const q = makeWeaponOnlyQuest("melee", 5, 60);
    notifyWeaponKill([q], "melee");
    expect(q.current).toBe(1);
  });

  it("ignores wrong weapon kind", () => {
    const q = makeWeaponOnlyQuest("melee", 5, 60);
    notifyWeaponKill([q], "ranged");
    expect(q.current).toBe(0);
  });

  it("completes after reaching target", () => {
    const q = makeWeaponOnlyQuest("ranged", 2, 50);
    notifyWeaponKill([q], "ranged");
    notifyWeaponKill([q], "ranged");
    expect(q.completed).toBe(true);
  });
});

describe("notifyRoomCleared + notifyPlayerAttacked + notifyRoomEntered", () => {
  it("completes pacifist_room when not attacked", () => {
    const q = makePacifistRoomQuest(1, 50);
    notifyRoomEntered([q]);
    notifyRoomCleared([q]);
    expect(q.current).toBe(1);
    expect(q.completed).toBe(true);
  });

  it("does not complete pacifist_room when attacked", () => {
    const q = makePacifistRoomQuest(1, 50);
    notifyRoomEntered([q]);
    notifyPlayerAttacked([q]);
    notifyRoomCleared([q]);
    expect(q.current).toBe(0);
    expect(q.completed).toBe(false);
  });

  it("resets pacifistAttacked on room enter", () => {
    const q = makePacifistRoomQuest(2, 50);
    notifyPlayerAttacked([q]);
    notifyRoomEntered([q]); // reset
    notifyRoomCleared([q]);
    expect(q.current).toBe(1);
  });
});

describe("notifyEliteKill", () => {
  it("completes elite_hunt on kill", () => {
    const q = makeEliteHuntQuest(80);
    notifyEliteKill([q]);
    expect(q.completed).toBe(true);
  });
});

describe("claimReward", () => {
  it("rejects failed quests", () => {
    const q = makeNoDamageQuest(75);
    q.completed = true;
    q.failed = true;
    const result = claimReward([q], q.id);
    expect(result).toBeNull();
  });

  it("claims valid completed quest", () => {
    const q = makeKillQuest(1, 50);
    notifyKill([q]);
    const result = claimReward([q], q.id);
    expect(result).not.toBeNull();
    expect(result?.rewarded).toBe(true);
  });
});

describe("pendingRewardQuests", () => {
  it("excludes failed quests", () => {
    const quests: Quest[] = [makeNoDamageQuest(75), makeEliteHuntQuest(50)];
    quests[0]!.completed = true;
    quests[0]!.failed = true;
    quests[1]!.completed = true;
    const pending = pendingRewardQuests(quests);
    expect(pending).toHaveLength(1);
    expect(pending[0]!.type).toBe("elite_hunt");
  });
});
