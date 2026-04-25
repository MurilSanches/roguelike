export interface Stats {
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
}

export const cloneStats = (s: Stats): Stats => ({
  hp: s.hp,
  maxHp: s.maxHp,
  attack: s.attack,
  defense: s.defense,
});

export const isDead = (s: Stats): boolean => s.hp <= 0;

export const healStats = (s: Stats, amount: number): number => {
  const before = s.hp;
  s.hp = Math.min(s.maxHp, s.hp + Math.max(0, amount));
  return s.hp - before;
};
