import { z } from 'zod';
import { usePlayer } from '../storage';

export const activity = {
  session(game: string, seconds: number, score?: number) {
    return usePlayer.getState().update(data => ({
      ...data, sessions: [...data.sessions, { game, seconds, score, time: Date.now() }].slice(-10000),
    }));
  },
  save(game: string, progress: unknown, merge?: (previous:unknown,next:unknown)=>unknown) {
    const parsed = z.json().parse(progress);
    return usePlayer.getState().update(data => ({ ...data, progress: { ...data.progress, [game]: merge ? z.json().parse(merge(data.progress[game],parsed)) : parsed } }));
  },
  achievement(game: string, id: string, progress: number) {
    return usePlayer.getState().update(data => {
      const previous = data.achievements.find(item => item.game === game && item.id === id);
      const next = Math.max(previous?.progress ?? 0, progress);
      return {
        ...data,
        achievements: [...data.achievements.filter(item => item !== previous), { game, id, progress: next }],
      };
    });
  },
};
