import {expect,it} from 'vitest';
import {changeLane,obstacleHit,runnerSpeed} from '../../src/games/runner/model';
it('clamps lanes and separates slide from jump collisions',()=>{
 expect(changeLane(1,1)).toBe(1);
 expect(obstacleHit('barrier',0,0,false,0,0)).toBe(true);
 expect(obstacleHit('barrier',0,.9,false,0,0)).toBe(false);
 expect(obstacleHit('beam',0,0,false,0,0)).toBe(true);
 expect(obstacleHit('beam',0,0,true,0,0)).toBe(false);
 expect(obstacleHit('beam',1.6,0,false,0,0)).toBe(false);
 expect(runnerSpeed(500)).toBeGreaterThan(runnerSpeed(0));
});
