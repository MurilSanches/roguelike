const ACHIEVEMENT_KEY = "roguelike_achievements";

export type AchievementId =
  | "first_kill" | "kill_50" | "kill_100"
  | "depth_10" | "depth_30" | "depth_60"
  | "boss_slayer" | "all_bosses"
  | "full_relic" | "gold_500" | "level_10"
  | "shadow_slayer"
  | "endless_start" | "endless_80"
  | "full_loadout" | "companion_rescued"
  | "forge_master" | "elite_5"
  | "all_classes" | "no_potions_15";

export interface AchievementDef {
  id: AchievementId;
  label: string;
  desc: string;
}

export const ACHIEVEMENT_DEFS: readonly AchievementDef[] = [
  { id: "first_kill",        label: "Primeira Sangue",    desc: "Mate seu primeiro inimigo" },
  { id: "kill_50",           label: "Assassino",          desc: "50 kills em uma run" },
  { id: "kill_100",          label: "Exterminador",       desc: "100 kills em uma run" },
  { id: "depth_10",          label: "Explorador",         desc: "Alcance o andar 10" },
  { id: "depth_30",          label: "Veterano",           desc: "Alcance o andar 30" },
  { id: "depth_60",          label: "Lendário",           desc: "Complete o ciclo de 60 andares" },
  { id: "boss_slayer",       label: "Caçador de Chefes",  desc: "Derrote seu primeiro boss" },
  { id: "all_bosses",        label: "Senhor dos Chefes",  desc: "Derrote todos os 12 bosses do ciclo" },
  { id: "full_relic",        label: "Relicário",          desc: "Colete 3 relíquias em uma run" },
  { id: "gold_500",          label: "Avarento",           desc: "Tenha 500 de ouro ao mesmo tempo" },
  { id: "level_10",          label: "Ascensão",           desc: "Atinja o nível 10 em uma run" },
  { id: "shadow_slayer",     label: "Caçador de Sombras", desc: "Derrote uma sombra de boss" },
  { id: "endless_start",     label: "Sem Fim",            desc: "Entre no Modo Endless" },
  { id: "endless_80",        label: "Infinito",           desc: "Alcance o andar 80 no Modo Endless" },
  { id: "full_loadout",      label: "Arsenal Completo",   desc: "Equipe todos os 5 slots simultaneamente" },
  { id: "companion_rescued", label: "Parceiro",           desc: "Liberte um companion" },
  { id: "forge_master",      label: "Ferreiro",           desc: "Use a forja 5 vezes em uma run" },
  { id: "elite_5",           label: "Caçador Elite",      desc: "Mate 5 inimigos elite em uma run" },
  { id: "all_classes",       label: "Mestre das Classes", desc: "Vença com todas as 6 classes" },
  { id: "no_potions_15",     label: "Abstêmio",           desc: "Alcance o andar 15 sem usar poções" },
];

export interface AchievementData {
  unlocked: Partial<Record<AchievementId, boolean>>;
  classesWon: string[];
}

export interface AchievementCheckInput {
  kills: number;
  depth: number;
  level: number;
  gold: number;
  relicsCount: number;
  defeatedBossKinds: string[];
  isVictory: boolean;
  endless: boolean;
  companionRescued: boolean;
  equippedAllSlots: boolean;
  eliteKills: number;
  shadowKills: number;
  forgeUses: number;
  potionsUsed: number;
  classId: string | undefined;
}

type Condition = (data: AchievementData, input: AchievementCheckInput) => boolean;

const CONDITIONS: Record<AchievementId, Condition> = {
  first_kill:        (_, i) => i.kills >= 1,
  kill_50:           (_, i) => i.kills >= 50,
  kill_100:          (_, i) => i.kills >= 100,
  depth_10:          (_, i) => i.depth >= 10,
  depth_30:          (_, i) => i.depth >= 30,
  depth_60:          (_, i) => i.isVictory,
  boss_slayer:       (_, i) => i.defeatedBossKinds.length >= 1,
  all_bosses:        (_, i) => new Set(i.defeatedBossKinds).size >= 12,
  full_relic:        (_, i) => i.relicsCount >= 3,
  gold_500:          (_, i) => i.gold >= 500,
  level_10:          (_, i) => i.level >= 10,
  shadow_slayer:     (_, i) => i.shadowKills >= 1,
  endless_start:     (_, i) => i.endless,
  endless_80:        (_, i) => i.endless && i.depth >= 80,
  full_loadout:      (_, i) => i.equippedAllSlots,
  companion_rescued: (_, i) => i.companionRescued,
  forge_master:      (_, i) => i.forgeUses >= 5,
  elite_5:           (_, i) => i.eliteKills >= 5,
  all_classes:       (d, _) => d.classesWon.length >= 6,
  no_potions_15:     (_, i) => i.depth >= 15 && i.potionsUsed === 0,
};

/**
 * Verifica conquistas e desbloqueia as que foram cumpridas.
 * @mutates data.unlocked e data.classesWon em place.
 * Chamador deve persistir `data` após a chamada.
 * @returns IDs de conquistas recém-desbloqueadas.
 */
export function checkAchievements(
  data: AchievementData,
  input: AchievementCheckInput,
): AchievementId[] {
  if (input.isVictory && input.classId !== undefined && !data.classesWon.includes(input.classId)) {
    data.classesWon.push(input.classId);
  }
  const newly: AchievementId[] = [];
  for (const def of ACHIEVEMENT_DEFS) {
    if (data.unlocked[def.id]) continue;
    if (CONDITIONS[def.id](data, input)) {
      data.unlocked[def.id] = true;
      newly.push(def.id);
    }
  }
  return newly;
}

export function unlockedCount(data: AchievementData): number {
  return Object.values(data.unlocked).filter(Boolean).length;
}

export function loadAchievements(): AchievementData {
  try {
    const raw = localStorage.getItem(ACHIEVEMENT_KEY);
    if (!raw) return { unlocked: {}, classesWon: [] };
    const p = JSON.parse(raw) as Partial<AchievementData>;
    return {
      unlocked:    p.unlocked    ?? {},
      classesWon:  p.classesWon  ?? [],
    };
  } catch {
    return { unlocked: {}, classesWon: [] };
  }
}

export function saveAchievements(data: AchievementData): void {
  try {
    localStorage.setItem(ACHIEVEMENT_KEY, JSON.stringify(data));
  } catch {
    // storage quota or private mode — ignore
  }
}
