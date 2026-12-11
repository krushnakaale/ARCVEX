import { afterEach, describe, expect, it, vi } from 'vitest';
import { dataSchema, migrateLegacy } from '../../src/storage';

afterEach(() => vi.unstubAllGlobals());

describe('player data', () => {
  it('preserves valid starter profile data and maps legacy themes', () => {
    const legacy = new Map([['gv-name','"Nova"'],['gv-theme','"neon"'],['gv-favorites','["snake"]']]);
    vi.stubGlobal('localStorage',{getItem:(key:string) => legacy.get(key) ?? null});
    const data = migrateLegacy();
    expect(data.name).toBe('Nova');
    expect(data.preferences.theme).toBe('cyberpunk');
    expect(data.favorites).toEqual(['snake']);
  });

  it('recovers from corrupt starter values and rejects malformed imports', () => {
    vi.stubGlobal('localStorage',{getItem:()=> '{'});
    const data = migrateLegacy();
    expect(data.name).toBe('Player');
    expect(dataSchema.safeParse(data).success).toBe(true);
    expect(dataSchema.safeParse({...data,preferences:{...data.preferences,theme:'invalid'}}).success).toBe(false);
    expect(dataSchema.safeParse({...data,sessions:[{game:'snake',seconds:-1,time:0}]}).success).toBe(false);
  });
});
