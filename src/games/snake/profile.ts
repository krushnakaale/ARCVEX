import { speeds, type Difficulty } from './model';

export type SnakeProfile = {version:1;highScore:number;difficulty:Difficulty;sound:boolean};

export function readProfile(value:unknown, sound:boolean): SnakeProfile {
  if (!value || typeof value !== 'object') return {version:1,highScore:0,difficulty:'Medium',sound};
  const item = value as Partial<SnakeProfile>;
  return {
    version:1,
    highScore:Number.isInteger(item.highScore) && item.highScore! >= 0 ? item.highScore! : 0,
    difficulty:item.difficulty && Object.hasOwn(speeds,item.difficulty) ? item.difficulty : 'Medium',
    sound:typeof item.sound === 'boolean' ? item.sound : sound,
  };
}
