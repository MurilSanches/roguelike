export type QuestType =
  | "kill" | "reach" | "collect_gold"
  | "no_damage" | "speed_floor" | "weapon_only" | "pacifist_room" | "elite_hunt";

export type QuestRewardKind = "gold" | "item";

export interface Quest {
  id: string;
  type: QuestType;
  description: string;
  target: number;
  current: number;
  rewardKind: QuestRewardKind;
  rewardValue: string | number;
  completed: boolean;
  rewarded: boolean;
  /** "melee" | "ranged" for weapon_only quests */
  meta?: string;
  /** true = quest failed (no reward will be given) */
  failed?: boolean;
  /** internal flag: player attacked in the currently tracked room */
  pacifistAttacked?: boolean;
}

let _nextId = 0;

export const makeKillQuest = (
  target: number,
  rewardValue: string | number,
  rewardKind: QuestRewardKind = "gold",
): Quest => ({
  id: `kill_${_nextId++}`,
  type: "kill",
  description: `Mate ${target} inimigos`,
  target,
  current: 0,
  rewardKind,
  rewardValue,
  completed: false,
  rewarded: false,
});

export const makeReachQuest = (
  targetDepth: number,
  rewardValue: string | number,
  rewardKind: QuestRewardKind = "gold",
): Quest => ({
  id: `reach_${_nextId++}`,
  type: "reach",
  description: `Chegue ao andar ${targetDepth}`,
  target: targetDepth,
  current: 0,
  rewardKind,
  rewardValue,
  completed: false,
  rewarded: false,
});

export const makeCollectGoldQuest = (
  target: number,
  rewardValue: string | number,
  rewardKind: QuestRewardKind = "item",
): Quest => ({
  id: `gold_${_nextId++}`,
  type: "collect_gold",
  description: `Acumule ${target} de ouro total`,
  target,
  current: 0,
  rewardKind,
  rewardValue,
  completed: false,
  rewarded: false,
});

export const makeNoDamageQuest = (
  rewardValue: string | number,
  rewardKind: QuestRewardKind = "gold",
): Quest => ({
  id: `nodmg_${_nextId++}`,
  type: "no_damage",
  description: `Complete o andar sem tomar dano`,
  target: 0,
  current: 0,
  rewardKind,
  rewardValue,
  completed: false,
  rewarded: false,
  failed: false,
});

export const makeSpeedFloorQuest = (
  currentTurns: number,
  maxTurns: number,
  rewardValue: string | number,
  rewardKind: QuestRewardKind = "gold",
): Quest => ({
  id: `speed_${_nextId++}`,
  type: "speed_floor",
  description: `Complete o andar em ${maxTurns} turnos`,
  target: currentTurns + maxTurns,
  current: 0,
  rewardKind,
  rewardValue,
  completed: false,
  rewarded: false,
});

export const makeWeaponOnlyQuest = (
  weaponKind: "melee" | "ranged",
  target: number,
  rewardValue: string | number,
  rewardKind: QuestRewardKind = "gold",
): Quest => ({
  id: `weapon_${_nextId++}`,
  type: "weapon_only",
  description: `Elimine ${target} inimigos com ${weaponKind === "melee" ? "corpo a corpo" : "arco"}`,
  target,
  current: 0,
  rewardKind,
  rewardValue,
  completed: false,
  rewarded: false,
  meta: weaponKind,
});

export const makePacifistRoomQuest = (
  target: number,
  rewardValue: string | number,
  rewardKind: QuestRewardKind = "gold",
): Quest => ({
  id: `pacifist_${_nextId++}`,
  type: "pacifist_room",
  description: `Passe por ${target} sala${target > 1 ? "s" : ""} sem atacar`,
  target,
  current: 0,
  rewardKind,
  rewardValue,
  completed: false,
  rewarded: false,
  pacifistAttacked: false,
});

export const makeEliteHuntQuest = (
  rewardValue: string | number,
  rewardKind: QuestRewardKind = "gold",
): Quest => ({
  id: `elite_${_nextId++}`,
  type: "elite_hunt",
  description: `Elimine 1 inimigo elite`,
  target: 1,
  current: 0,
  rewardKind,
  rewardValue,
  completed: false,
  rewarded: false,
});
