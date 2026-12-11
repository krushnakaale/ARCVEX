export const boardSize = 18;
export const speeds = {Easy:170,Medium:125,Hard:88} as const;
export type Difficulty = keyof typeof speeds;

export function tickInterval(difficulty: Difficulty, score: number) {
  const initial = speeds[difficulty];
  return initial - Math.min(Math.floor(score / 30) * 6, Math.floor(initial / 4));
}
export type Direction = 'up' | 'down' | 'left' | 'right';
export type Cell = {x:number;y:number};
export type Round = {
  body:Cell[];
  direction:Direction;
  food:Cell | null;
  score:number;
  state:'active' | 'lost' | 'won';
};

const offsets = {
  up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0},
} satisfies Record<Direction,Cell>;
const reverse: Record<Direction,Direction> = {up:'down',down:'up',left:'right',right:'left'};
export const sameCell = (a:Cell,b:Cell) => a.x === b.x && a.y === b.y;

export function createRound(): Round {
  return {
    body:[{x:7,y:9},{x:6,y:9},{x:5,y:9}], direction:'right',
    food:{x:10,y:9},score:0,state:'active',
  };
}

export function enqueueDirection(queue: Direction[], current: Direction, next: Direction) {
  const previous = queue.at(-1) ?? current;
  if (queue.length < 2 && previous !== next && reverse[previous] !== next) queue.push(next);
}

export function spawnFood(body: readonly Cell[], random: () => number): Cell | null {
  const occupied = new Set(body.map(cell => cell.y * boardSize + cell.x));
  const free = boardSize ** 2 - occupied.size;
  if (!free) return null;
  let index = Math.floor(random() * free);
  for (let position = 0; position < boardSize ** 2; position++) {
    if (occupied.has(position)) continue;
    if (index-- === 0) return {x:position % boardSize,y:Math.floor(position / boardSize)};
  }
  return null;
}

export function step(round: Round, next: Direction, random: () => number): Round {
  if (round.state !== 'active') return round;
  const direction = reverse[round.direction] === next ? round.direction : next;
  const offset = offsets[direction];
  const head = {x:round.body[0].x + offset.x,y:round.body[0].y + offset.y};
  const eating = round.food !== null && sameCell(head,round.food);
  const body = eating ? round.body : round.body.slice(0,-1);
  if (head.x < 0 || head.y < 0 || head.x >= boardSize || head.y >= boardSize || body.some(cell => sameCell(cell,head))) {
    return {...round,state:'lost'};
  }
  const moved = [head,...body];
  const food = eating ? spawnFood(moved,random) : round.food;
  return {
    body:moved,direction,food,
    score:round.score + (eating ? 10 : 0),
    state:food ? 'active' : 'won',
  };
}
