import { z } from 'zod';
import { create } from 'zustand';
import { defaultMusicMode, musicModes } from './music/modes';

export const themes = ['obsidian', 'cyberpunk', 'midnight', 'aurora', 'arctic', 'system'] as const;
export const defaultPreferences = {
  musicEnabled:false,musicVolume:.35,musicShuffle:false,effectsVolume:1,
  musicMode:defaultMusicMode,
  theme: 'obsidian' as (typeof themes)[number],
  reducedMotion: false, sound: true, graphics: 'Auto' as const, fullscreen: false, keyboard: true, touch: true,
};

export const dataSchema = z.object({
  version: z.literal(1),
  name: z.string().trim().min(1).max(30),
  avatar: z.enum(['violet', 'blue', 'green', 'amber']),
  favorites: z.array(z.string()).max(1000),
  preferences: z.object({
    musicEnabled:z.boolean().default(defaultPreferences.musicEnabled),musicVolume:z.number().min(0).max(1).default(defaultPreferences.musicVolume),
    musicShuffle:z.boolean().default(defaultPreferences.musicShuffle),effectsVolume:z.number().min(0).max(1).default(defaultPreferences.effectsVolume),
    musicMode:z.enum(musicModes).default(defaultMusicMode),
    theme: z.enum(themes), reducedMotion: z.boolean(), sound: z.boolean(),
    graphics: z.enum(['Auto', 'Low', 'High']), fullscreen: z.boolean(), keyboard: z.boolean(), touch: z.boolean(),
  }),
  sessions: z.array(z.object({
    game: z.string(), time: z.number().nonnegative().max(8640000000000000), seconds: z.number().nonnegative(), score: z.number().optional(),
  })).max(10000),
  achievements: z.array(z.object({
    game: z.string(), id: z.string(), progress: z.number().min(0).max(1),
  })).max(10000),
  progress: z.record(z.string(), z.json()).default({}),
});

export type PlayerData = z.infer<typeof dataSchema>;
const initial = dataSchema.parse({
  version: 1, name: 'Player', avatar: 'violet', favorites: [],
  preferences: defaultPreferences, sessions: [], achievements: [],
});

function legacy(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}

export function migrateLegacy(): PlayerData {
  const theme = legacy('gv-theme');
  const name = z.string().trim().min(1).max(30).safeParse(legacy('gv-name'));
  const favorites = z.array(z.string()).max(1000).safeParse(legacy('gv-favorites'));
  return {
    ...initial, name: name.data ?? initial.name, favorites: favorites.data ?? [],
    preferences: { ...initial.preferences, theme: theme === 'light' ? 'arctic' : theme === 'neon' ? 'cyberpunk' : 'obsidian' },
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    // The on-disk database name survives the ARCVEX rebrand.
    const request = indexedDB.open('gameverse', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('player');
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Database upgrade is blocked.'));
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}

let database: Promise<IDBDatabase>;
let writes = Promise.resolve();
let revision = 0;
export const usePlayer = create<{
  data: PlayerData; ready: boolean; notice: string;
  update: (transform: (data: PlayerData) => PlayerData) => Promise<boolean>;
}>((set, get) => ({
  data: initial, ready: false, notice: '',
  async update(transform) {
    if (!get().ready) return false;
    const parsed = dataSchema.safeParse(transform(get().data));
    if (!parsed.success) {
      set({ notice: 'Those player settings could not be validated.' });
      return false;
    }
    const current = ++revision;
    set({ data: parsed.data });
    const result = writes.then(() => persist(parsed.data, transform));
    writes = result.then(() => {}, () => {});
    try {
      const saved = await result;
      if (current === revision) set({ data: saved, notice: '' });
      return true;
    } catch {
      set({ notice: 'Local storage is unavailable. Export your data to keep changes made in this session.' });
      return false;
    }
  },
}));

async function persist(data: PlayerData, transform?: (previous: PlayerData) => PlayerData) {
  const db = await database;
  return new Promise<PlayerData>((resolve, reject) => {
    const transaction = db.transaction('player', 'readwrite');
    const store = transaction.objectStore('player');
    let saved = data;
    transaction.oncomplete = () => resolve(saved);
    transaction.onabort = () => reject(transaction.error ?? new Error('Profile write aborted.'));
    const request = store.get('main');
    request.onsuccess = () => {
      const previous = dataSchema.safeParse(request.result);
      if (!transform && previous.success) {
        saved = previous.data;
        return;
      }
      try {
        if (transform && previous.success) saved = dataSchema.parse(transform(previous.data));
        store.put(saved, 'main');
      } catch {
        transaction.abort();
      }
    };
  });
}

export async function initializePlayer() {
  let data = migrateLegacy();
  let notice = '';
  try {
    database = openDatabase();
    const db = await database;
    const raw = await new Promise<unknown>((resolve, reject) => {
      const request = db.transaction('player').objectStore('player').get('main');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const parsed = dataSchema.safeParse(raw);
    if (parsed.success) data = parsed.data;
    else if (raw === undefined) data = await persist(data);
    else notice = 'Saved player data could not be read. A recovery profile is available.';
  } catch {
    notice = 'Local storage is unavailable. You can still use ARCVEX and export your data.';
  }
  usePlayer.setState({ data, ready: true, notice });
}

export function toggleFavorite(id: string) {
  return usePlayer.getState().update(data => ({
    ...data, favorites: data.favorites.includes(id) ? data.favorites.filter(item => item !== id) : [...data.favorites, id],
  }));
}
