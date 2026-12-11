import {expect,it} from 'vitest';
import {clampLane,collision,pace,vehicles} from '../../src/games/racing/model';
it('detects only overlapping traffic within the collision band',()=>{
  const car={lane:0,distance:1,kind:0};
  expect(collision(0,car)).toBe(true);
  expect(collision(1,car)).toBe(false);
  expect(collision(0,{...car,distance:.3})).toBe(false);
  expect(clampLane(-4)).toBe(-1);
  expect(pace(300)).toBeGreaterThan(pace(0));
  expect(new Set(vehicles.map(vehicle=>vehicle.handling)).size).toBe(3);
});
