import type { PlayerData } from '../storage';
import type { detectInputs } from '../distribution/platform';

export interface GameHost {
  score(value: number): void;
  save(progress: unknown): Promise<void>;
  achievement(id: string, progress: number): void;
  exit(): void;
  fullscreenSupported: boolean;
  preferences: Readonly<PlayerData['preferences']>;
  capabilities: ReturnType<typeof detectInputs>;
  loading(progress: number): void;
  setDirty(dirty: boolean): void;
  playing?(active: boolean): void;
  effectsVolume?(): number;
  roundStarted?(): void;
  fail(error: unknown): void;
}

export interface GameSession {
  managesPlayback?: boolean;
  start(): void | Promise<void>;
  pause(): void;
  resume(): void;
  restart(): void | Promise<void>;
  exit(): void | Promise<void>;
  input: { keyboard: boolean; touch: boolean; mouse?: boolean; controller?: boolean };
  snapshot?(): unknown | Promise<unknown>;
  dispose(): void | Promise<void>;
}

export interface GameModule {
  version: string;
  initialize(container: HTMLElement, host: GameHost, progress: unknown, signal: AbortSignal): Promise<GameSession>;
}
