export type CompanionKind = "squire" | "healer" | "allied_archer";

export const COMPANION_BASE: Record<CompanionKind, { hp: number; attack: number; cooldown: number }> = {
  squire:        { hp: 12, attack: 4, cooldown: 0.8 },
  healer:        { hp: 10, attack: 2, cooldown: 5.0 },
  allied_archer: { hp: 8,  attack: 5, cooldown: 1.0 },
};

export const COMPANION_DISPLAY_NAME: Record<CompanionKind, string> = {
  squire:        "Escudeiro",
  healer:        "Curandeiro",
  allied_archer: "Arqueiro Aliado",
};
