// Phaser hex colors (0xRRGGBB) — used in graphics/rectangles/particles
export const COLOR = {
  // Tile fills / borders
  TILE_WALL_FILL:     0x3a342a,
  TILE_WALL_BORDER:   0x1a140a,
  TILE_FLOOR_FILL:    0x161616,
  TILE_FLOOR_BORDER:  0x222222,
  TILE_EXIT_FILL:     0x1a0f2e,

  // Entity fills / borders
  PLAYER_FILL:    0x1a3a5c,
  PLAYER_BORDER:  0x4ea1ff,
  GOBLIN_FILL:    0x1a2a10,
  GOBLIN_BORDER:  0x6ab04c,
  ORC_FILL:       0x2a1a10,
  ORC_BORDER:     0xc0842a,
  TROLL_FILL:     0x102a10,
  TROLL_BORDER:   0x3acf3a,
  SKELETON_FILL:  0x2a2a2a,
  SKELETON_BORDER: 0xd0d0d0,
  LICH_FILL:      0x1a0a2e,
  LICH_BORDER:    0x9c64f0,
  DRAGON_FILL:    0x1a0a0a,
  DRAGON_BORDER:  0xe03c3c,

  // Item fills / borders
  POTION_FILL:    0x2a1a2a,
  POTION_BORDER:  0xe06cf0,
  BOW_FILL:       0x1a1500,
  BOW_BORDER:     0xc8a035,
  DAGGER_FILL:    0x0a0a1e,
  DAGGER_BORDER:  0xa0a0e0,
  SWORD_FILL:     0x1e0a0a,
  SWORD_BORDER:   0xe0e0e0,
  LEATHER_FILL:   0x1a0f00,
  LEATHER_BORDER: 0xc8772a,
  CHAIN_FILL:     0x0a0a14,
  CHAIN_BORDER:   0x8888cc,

  // Fog of war
  FOG_TORCH:   0x1a0800,
  FOG_HIDDEN:  0x000000,

  // HUD — HP bar
  HP_BAR_BG:      0x2a1c1c,
  HP_BAR_HEALTHY: 0x6fcf3f,
  HP_BAR_LOW:     0xe03c3c,

  // HUD — Boss bar
  BOSS_BAR_BG:   0x1a0505,
  BOSS_BAR_FILL: 0xe03c3c,

  // Aim overlay
  AIM_PATH:    0xffff00,
  AIM_VALID:   0x44ff44,
  AIM_INVALID: 0xff4444,

  // Props (boxes, traps, torches, fountain, merchant)
  BOX_FILL:       0x3a2a1a,
  BOX_BORDER:     0xa06030,
  TRAP_FILL:      0x1a0808,
  TRAP_BORDER:    0xb02020,
  TORCH_FILL:     0x2a1800,
  TORCH_BORDER:   0xffa020,
  FOUNTAIN_FILL:  0x0a1a2e,
  FOUNTAIN_BORDER: 0x44aaff,
  MERCHANT_FILL:  0x1a1400,
  MERCHANT_BORDER: 0xf0c040,

  // New potions
  POTION_FURY_FILL:    0x2a0800,
  POTION_FURY_BORDER:  0xff4400,
  POTION_TANK_FILL:    0x0a1020,
  POTION_TANK_BORDER:  0x4466ff,

  // Arrow types
  ARROW_FIRE_FILL:     0x1a0800,
  ARROW_FIRE_BORDER:   0xff5500,
  ARROW_POISON_FILL:   0x0a1a0a,
  ARROW_POISON_BORDER: 0x44cc44,

  // Special effects / particles
  PARTICLE_PLAYER_HIT: 0xe03c3c,
  PARTICLE_LEVEL_UP:   0xf0c864,
  DRAGON_BREATH:       0xff6600,
  LICH_PULSE:          0x4488ff,
} as const;

// CSS string colors for Phaser text objects
export const TEXT_COLOR = {
  WHITE:      "#ffffff",
  LIGHT_GRAY: "#cccccc",
  MID_GRAY:   "#aaaaaa",
  DARK_GRAY:  "#555555",
  VERY_DARK:  "#444444",
  DIM:        "#888888",
  BLUE:       "#4ea1ff",
  PURPLE:     "#9c64f0",
  GOLD:       "#f0c864",
  GREEN:      "#6ab04c",
  POTION:     "#e06cf0",
  BOW:        "#c8a035",
  ARMOR:      "#8888cc",
  MUTE:       "#ff6644",
  RED:        "#f05a5a",
  BOSS:       "#e03c3c",
  DEPTH:      "#9c64f0",
  RANK_GOLD:  "#f0c864",
  RANK_SILVER: "#cccccc",
} as const;
