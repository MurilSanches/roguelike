import type { Quest } from "../entities/Quest";

export const MAX_QUESTS = 3;

export const canAcceptQuest = (quests: Quest[]): boolean =>
  quests.filter(q => !q.rewarded).length < MAX_QUESTS;

export const notifyKill = (quests: Quest[]): void => {
  for (const q of quests) {
    if (q.type === "kill" && !q.completed) {
      q.current += 1;
      if (q.current >= q.target) q.completed = true;
    }
  }
};

export const notifyDepth = (quests: Quest[], depth: number): void => {
  for (const q of quests) {
    if (q.type === "reach" && !q.completed) {
      q.current = Math.max(q.current, depth);
      if (depth >= q.target) q.completed = true;
    }
  }
};

export const notifyGold = (quests: Quest[], totalGold: number): void => {
  for (const q of quests) {
    if (q.type === "collect_gold" && !q.completed) {
      q.current = Math.max(q.current, totalGold);
      if (totalGold >= q.target) q.completed = true;
    }
  }
};

export const claimReward = (quests: Quest[], id: string): Quest | null => {
  const q = quests.find(x => x.id === id && x.completed && !x.rewarded && !x.failed);
  if (!q) return null;
  q.rewarded = true;
  return q;
};

export const activeQuests = (quests: Quest[]): Quest[] =>
  quests.filter(q => !q.rewarded);

export const pendingRewardQuests = (quests: Quest[]): Quest[] =>
  quests.filter(q => q.completed && !q.rewarded && !q.failed);

/** Called when player takes any damage — fails no_damage quests. */
export const notifyDamageTaken = (quests: Quest[]): void => {
  for (const q of quests) {
    if (q.type === "no_damage" && !q.completed && !q.failed) {
      q.failed = true;
    }
  }
};

/**
 * Called when player exits a floor.
 * Completes speed_floor if turns within budget; resolves no_damage (success or discard).
 */
export const notifyTurnCount = (quests: Quest[], turns: number): void => {
  for (const q of quests) {
    if (q.rewarded) continue;
    if (q.type === "speed_floor" && !q.completed) {
      if (turns <= q.target) q.completed = true;
    }
    if (q.type === "no_damage" && !q.completed) {
      if (!q.failed) {
        q.completed = true;
      } else {
        q.rewarded = true; // discard failed quest silently
      }
    }
  }
};

/** Called when player kills with a specific weapon type. */
export const notifyWeaponKill = (quests: Quest[], weaponKind: "melee" | "ranged"): void => {
  for (const q of quests) {
    if (q.type === "weapon_only" && !q.completed && q.meta === weaponKind) {
      q.current += 1;
      if (q.current >= q.target) q.completed = true;
    }
  }
};

/** Called when player leaves a room that had enemies and didn't attack. */
export const notifyRoomCleared = (quests: Quest[]): void => {
  for (const q of quests) {
    if (q.type === "pacifist_room" && !q.completed && !q.pacifistAttacked) {
      q.current += 1;
      if (q.current >= q.target) q.completed = true;
    }
  }
};

/** Called when player kills an elite enemy. */
export const notifyEliteKill = (quests: Quest[]): void => {
  for (const q of quests) {
    if (q.type === "elite_hunt" && !q.completed) {
      q.current += 1;
      if (q.current >= q.target) q.completed = true;
    }
  }
};

/** Called when player makes any attack — marks pacifist_room quests as attacked. */
export const notifyPlayerAttacked = (quests: Quest[]): void => {
  for (const q of quests) {
    if (q.type === "pacifist_room" && !q.completed) {
      q.pacifistAttacked = true;
    }
  }
};

/** Called when player enters a new room — resets pacifist tracking. */
export const notifyRoomEntered = (quests: Quest[]): void => {
  for (const q of quests) {
    if (q.type === "pacifist_room" && !q.completed) {
      q.pacifistAttacked = false;
    }
  }
};
