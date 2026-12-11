import { z } from 'zod';
import { games } from '../games';
import { buildManifestSchema, offlineSchema, type GameBuild, type OfflineManifest } from '../distribution/manifest';
import type { GameModule } from './sdk';
import arcadeRuntime from './arcade-version.json';
import snake from './snake/game.json';
import snakeOffline, { windowsBuild } from 'virtual:snake-offline';
import manifests, {windowsBuilds} from 'virtual:arcade-releases';
import { readProfile } from './snake/profile';

const gameMetadata = import.meta.glob<{version:string}>('./*/game.json',{eager:true,import:'default'});

export interface GameRelease {
  state?: 'Coming Soon' | 'In Development' | 'Unavailable';
  runtime?: { version: string; load: () => Promise<GameModule>; supports?: () => boolean; resumeSaved?: boolean };
  platforms?: readonly ('web' | 'windows' | 'android')[];
  orientation?: 'portrait' | 'landscape';
  controls?: readonly ('keyboard' | 'mouse' | 'touch' | 'controller')[];
  requirements?: string;
  builds?: readonly GameBuild[];
  offline?: OfflineManifest;
  previousOffline?: readonly string[];
  saveSchema?: z.ZodType;
  mergeProgress?: (previous:unknown,next:unknown)=>unknown;
  achievements?: Readonly<Record<string, { name: string; description: string }>>;
}

function arcade(id:string, loadDevelopment:(()=>Promise<{module:GameModule}>) | undefined,resumeSaved=false): GameRelease {
  const windows = windowsBuilds[id];
  const version = gameMetadata[`./${id}/game.json`]?.version ?? arcadeRuntime.version;
  return {
    runtime:{version,resumeSaved,load:async()=>{
      if (loadDevelopment) return (await loadDevelopment()).module;
      const url = '/game-assets/' + id + '/' + version + '/runtime.js';
      return (await import(/* @vite-ignore */ url)).module as GameModule;
    }},
    platforms:windows ? ['web','windows'] : ['web'],builds:windows ? [windows] : [],controls:['keyboard','touch'],offline:manifests[id],
    previousOffline:version === arcadeRuntime.version ? ['1.0.0'] : ['1.0.0',arcadeRuntime.version],
  };
}

// Register only released modules and published files here.
const emptyRelease: GameRelease = {};
const releases: Readonly<Partial<Record<string, GameRelease>>> = {
  tictactoe:arcade('tictactoe',import.meta.env.DEV ? ()=>import('./tictactoe/module') : undefined),
  tetris:arcade('tetris',import.meta.env.DEV ? ()=>import('./tetris/module') : undefined),
  racing:arcade('racing',import.meta.env.DEV ? ()=>import('./racing/module') : undefined),
  galaxy:arcade('galaxy',import.meta.env.DEV ? ()=>import('./galaxy/module') : undefined),
  maze:arcade('maze',import.meta.env.DEV ? ()=>import('./maze/module') : undefined),
  chess:arcade('chess',import.meta.env.DEV ? ()=>import('./chess/module') : undefined,true),
  runner:arcade('runner',import.meta.env.DEV ? ()=>import('./runner/module') : undefined),
  snake:{
    runtime:{
      version:snake.version,resumeSaved:false,
      load:async () => {
        if (import.meta.env.DEV) return (await import('./snake/module')).snakeModule;
        const entry = `/game-assets/snake/${snake.version}/runtime.js`;
        return (await import(/* @vite-ignore */ entry)).snakeModule as GameModule;
      },
    },
    platforms:windowsBuild ? ['web','windows'] : ['web'],builds:windowsBuild ? [windowsBuild] : [],controls:['keyboard','touch'],
    requirements:'A current browser with Canvas support.',
    offline:snakeOffline,previousOffline:['1.0.0','1.0.1'],
    saveSchema:z.object({version:z.literal(1),highScore:z.int().nonnegative(),difficulty:z.enum(['Easy','Medium','Hard']),sound:z.boolean()}),
    mergeProgress(previous,next) {
      const profile = readProfile(next,true);
      return {...profile,highScore:Math.max(profile.highScore,readProfile(previous,true).highScore)};
    },
  },
};

export function getRelease(id: string): GameRelease {
  return Object.hasOwn(releases,id) ? releases[id] ?? emptyRelease : emptyRelease;
}

export const gameBuilds = buildManifestSchema.parse(games.flatMap(game => {
  const builds = getRelease(game.id).builds ?? [];
  if (builds.some(build => build.gameId !== game.id)) throw new Error('Build has the wrong game ID.');
  return builds;
}));

export function offlineRelease(id: string) {
  const release = getRelease(id);
  if (!release.offline) return undefined;
  const manifest = offlineSchema.parse(release.offline);
  if (manifest.gameId !== id || manifest.version !== release.runtime?.version) throw new Error('Offline release must match the registered runtime.');
  return manifest;
}

export function canLaunch(id: string) {
  const runtime = getRelease(id).runtime;
  return Boolean(runtime && typeof HTMLElement === 'function' && (runtime.supports?.() ?? true));
}
