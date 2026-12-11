import {expect,it} from 'vitest';
import {games} from '../../src/games';
import {chooseTrack,playlists} from '../../src/music/tracks';

it('gives every game a unique default and four distinct tracks',()=>{
  const titles=games.flatMap(game=>playlists[game.id].map(track=>track.title));
  expect(titles).toHaveLength(32);
  expect(new Set(titles).size).toBe(32);
  expect(games.every(game=>chooseTrack(playlists[game.id].length,[],false)===0)).toBe(true);
});
it('skips recent tracks and shuffles only the remaining entries',()=>{
  expect(chooseTrack(4,[1,0],false)).toBe(2);
  expect(chooseTrack(4,[3,2],false)).toBe(0);
  expect(chooseTrack(4,[1,0],true,()=>0)).toBe(2);
  expect(chooseTrack(4,[1,0],true,()=>.999)).toBe(3);
});
