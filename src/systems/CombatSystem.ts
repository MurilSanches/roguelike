import type { Actor } from "../entities/Actor";

export interface AttackResult {
  attacker: Actor;
  defender: Actor;
  dealt: number;
  killed: boolean;
  defenderHpBefore: number;
  defenderHpAfter: number;
}

export const resolveAttack = (attacker: Actor, defender: Actor): AttackResult => {
  const raw = attacker.stats.attack - defender.stats.defense;
  const dealt = Math.max(1, raw);
  const before = defender.stats.hp;
  const after = Math.max(0, before - dealt);
  defender.stats.hp = after;
  return {
    attacker,
    defender,
    dealt,
    killed: after <= 0,
    defenderHpBefore: before,
    defenderHpAfter: after,
  };
};
