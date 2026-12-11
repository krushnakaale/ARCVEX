import { expect,it } from 'vitest';
import { bossWave,enemyHealth,enemyPoints,overlaps,waveSize } from '../../src/games/galaxy/model';
it('sets cadence, boss strength, score and collision radii',()=>{
  expect(bossWave(3)).toBe(true);
  expect(waveSize(3)).toBe(1);
  expect(waveSize(2)).toBeGreaterThan(1);
  expect(enemyHealth(3)).toBeGreaterThan(enemyHealth(2));
  expect(enemyPoints(true)).toBeGreaterThan(enemyPoints(false));
  expect(overlaps({x:2,y:4},{x:4,y:4},3)).toBe(true);
  expect(overlaps({x:2,y:4},{x:8,y:4},3)).toBe(false);
});
