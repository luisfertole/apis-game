// ─── models/game.ts ──────────────────────────────────────────────────────────

export type GamePlatform =
  | 'PC (Windows)'
  | 'Web Browser'
  | 'PC (Windows), Web Browser'
  | string;

export type GameGenre =
  | 'MMORPG' | 'Shooter' | 'Strategy' | 'MOBA' | 'Racing' | 'Sports'
  | 'Pixel' | 'Voxel' | 'Zombie' | 'Turn Based' | 'First Person' | 'Third Person'
  | 'Battle Royale' | 'MMO' | 'Action' | 'Fantasy' | 'Sci-Fi' | string;

export interface Game {
  id: number;
  title: string;
  thumbnail: string;
  short_description: string;
  game_url: string;
  genre: GameGenre;
  platform: GamePlatform;
  publisher: string;
  developer: string;
  release_date: string;
  freetogame_profile_url: string;
}

export interface CategoryOption {
  label: string;
  value: string;
}

/** 44 categorías aceptadas por GET /api/games?category={value} */
export const CATEGORY_OPTIONS: CategoryOption[] = [
  { label: 'MMORPG',                 value: 'mmorpg' },
  { label: 'Shooter',                value: 'shooter' },
  { label: 'Estrategia',             value: 'strategy' },
  { label: 'MOBA',                   value: 'moba' },
  { label: 'Carreras',               value: 'racing' },
  { label: 'Deportes',               value: 'sports' },
  { label: 'Social',                 value: 'social' },
  { label: 'Sandbox',                value: 'sandbox' },
  { label: 'Mundo abierto',          value: 'open-world' },
  { label: 'Supervivencia',          value: 'survival' },
  { label: 'PvP',                    value: 'pvp' },
  { label: 'PvE',                    value: 'pve' },
  { label: 'Píxel',                  value: 'pixel' },
  { label: 'Vóxel',                  value: 'voxel' },
  { label: 'Zombi',                  value: 'zombie' },
  { label: 'Por turnos',             value: 'turn-based' },
  { label: 'Primera persona',        value: 'first-person' },
  { label: 'Tercera persona',        value: 'third-person' },
  { label: 'Vista cenital',          value: 'top-down' },
  { label: 'Tanque',                 value: 'tank' },
  { label: 'Espacio',                value: 'space' },
  { label: 'Navegación',             value: 'sailing' },
  { label: 'Desplazamiento lateral', value: 'side-scroller' },
  { label: 'Superhéroe',             value: 'superhero' },
  { label: 'Muerte permanente',      value: 'permadeath' },
  { label: 'Cartas',                 value: 'card' },
  { label: 'Battle Royale',          value: 'battle-royale' },
  { label: 'MMO',                    value: 'mmo' },
  { label: 'MMOFPS',                 value: 'mmofps' },
  { label: 'MMOTP',                  value: 'mmotps' },
  { label: '3D',                     value: '3d' },
  { label: '2D',                     value: '2d' },
  { label: 'Anime',                  value: 'anime' },
  { label: 'Fantasía',               value: 'fantasy' },
  { label: 'Ciencia ficción',        value: 'sci-fi' },
  { label: 'Lucha',                  value: 'fighting' },
  { label: 'RPG de acción',          value: 'action-rpg' },
  { label: 'Acción',                 value: 'action' },
  { label: 'Militar',                value: 'military' },
  { label: 'Artes marciales',        value: 'martial-arts' },
  { label: 'Vuelo',                  value: 'flight' },
  { label: 'Bajo nivel',             value: 'low-spec' },
  { label: 'Defensa de torres',      value: 'tower-defense' },
  { label: 'Terror',                 value: 'horror' },
];