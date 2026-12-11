import { describe, expect, it } from 'vitest';
import { boardSize, createRound, enqueueDirection, sameCell, spawnFood, speeds, step, tickInterval, type Direction, type Round } from '../../src/games/snake/model';
import { readProfile } from '../../src/games/snake/profile';

describe('Snake Evolution rules', () => {
  it('moves one cell in each valid direction', () => {
    const round = createRound();
    expect(step(round,'up',()=>0).body[0]).toEqual({x:7,y:8});
    expect(step(round,'down',()=>0).body[0]).toEqual({x:7,y:10});
    expect(step(round,'right',()=>0).body[0]).toEqual({x:8,y:9});
    expect(step(step(round,'up',()=>0),'left',()=>0).body[0]).toEqual({x:6,y:8});
  });
  it('rejects reversals and consumes valid turns in order', () => {
    const pending:Direction[] = [];
    enqueueDirection(pending,'right','left');
    expect(pending).toEqual([]);
    enqueueDirection(pending,'right','up');
    enqueueDirection(pending,'right','down');
    enqueueDirection(pending,'right','left');
    enqueueDirection(pending,'right','down');
    expect(pending).toEqual(['up','left']);
    expect(step(createRound(),'left',()=>0).direction).toBe('right');
  });
  it('grows and scores on food, then chooses a free square', () => {
    let round = createRound();
    for (let i = 0; i < 3; i++) round = step(round,'right',()=>.273);
    expect(round.body).toHaveLength(4);
    expect(round.score).toBe(10);
    expect(round.body.some(cell => sameCell(cell,round.food!))).toBe(false);
  });
  it('detects wall and self collisions, and can move into the departing tail', () => {
    let wall = createRound();
    while (wall.state === 'active') wall = step(wall,'right',()=>0);
    expect(wall.state).toBe('lost');
    const circle: Round = {...createRound(),direction:'up',body:[
      {x:3,y:3},{x:3,y:4},{x:2,y:4},{x:2,y:3},{x:2,y:2},
    ]};
    expect(step(circle,'left',()=>0).state).toBe('lost');
    expect(step({...circle,body:circle.body.slice(0,-1)},'left',()=>0).state).toBe('active');
  });
  it('wins when the last free cell is eaten', () => {
    const body = [{x:0,y:0}];
    for (let y=0;y<boardSize;y++) for (let x=0;x<boardSize;x++) {
      if (!(y === 0 && (x === 0 || x === 1))) body.push({x,y});
    }
    expect(spawnFood(body,()=>.4)).toEqual({x:1,y:0});
    expect(step({...createRound(),body,food:{x:1,y:0}},'right',()=>.4)).toMatchObject({state:'won',food:null,score:10});
  });
  it('orders all three speeds and normalizes invalid saved preferences', () => {
    expect(speeds.Easy).toBeGreaterThan(speeds.Medium);
    expect(speeds.Medium).toBeGreaterThan(speeds.Hard);
    expect(readProfile({highScore:30,difficulty:'Hard',sound:false},true)).toEqual({version:1,highScore:30,difficulty:'Hard',sound:false});
    expect(readProfile({highScore:-3,difficulty:'bogus'},false)).toEqual({version:1,highScore:0,difficulty:'Medium',sound:false});
  });
  it('speeds up every three pickups and caps acceleration without reversing the difficulty order', () => {
    expect(tickInterval('Medium',20)).toBe(speeds.Medium);
    expect(tickInterval('Medium',30)).toBe(speeds.Medium - 6);
    expect(tickInterval('Medium',60)).toBe(speeds.Medium - 12);
    expect(tickInterval('Medium',3000)).toBe(speeds.Medium - Math.floor(speeds.Medium / 4));
    expect(tickInterval('Easy',3000)).toBeGreaterThan(tickInterval('Medium',3000));
    expect(tickInterval('Medium',3000)).toBeGreaterThan(tickInterval('Hard',3000));
  });
});
