export type StatusEffectId =
  | "stun"
  | "fear"
  | "slow"
  | "hex"
  | "stiffness"
  | "rigidity"
  | "def_down"
  | "atk_up"
  | "def_up"
  | "agility"
  | "shield";

export interface StatusEffect {
  id: StatusEffectId;
  label: string;
  icon: string;
  remaining: number;
  unit: "s" | "t" | "hp";
  kind: "buff" | "debuff";
  activatedAt: number;
}

export const STATUS_EFFECT_HUD_LIMIT = 4;

export function selectStatusEffectsForHud(
  effects: readonly StatusEffect[],
  limit = STATUS_EFFECT_HUD_LIMIT,
): StatusEffect[] {
  return [...effects]
    .sort((a, b) => b.activatedAt - a.activatedAt)
    .slice(0, Math.max(0, limit));
}

export function formatStatusTimer(effect: StatusEffect): string {
  const remaining = Math.max(0, Math.ceil(effect.remaining));
  switch (effect.unit) {
    case "s": return `${remaining}s`;
    case "t": return `${remaining}t`;
    case "hp": return `${remaining}`;
  }
}
