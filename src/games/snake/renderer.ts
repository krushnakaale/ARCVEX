import { CANVAS, Game, type GameObjects, type Scene } from 'phaser';
import { boardSize, type Cell, type Difficulty, type Round } from './model';

const size = 432;
const cellSize = size / boardSize;

type Frame = {round:Round; previous:readonly Cell[]; difficulty:Difficulty; ratio:number; burst?:{cell:Cell;progress:number}};

const arenas = {
  Easy: {base:0x0c2025, alternate:0x10282d, grid:0x3d656b},
  Medium: {base:0x111d2c, alternate:0x162337, grid:0x465b78},
  Hard: {base:0x251923, alternate:0x2d1d2a, grid:0x79536a},
};

function paintArena(grid: GameObjects.Graphics, difficulty: Difficulty) {
  const {base,alternate,grid:line} = arenas[difficulty];
  grid.clear().fillStyle(base).fillRect(0,0,size,size);
  grid.fillStyle(alternate);
  for (let y = 0; y < boardSize; y++) {
    for (let x = y % 2; x < boardSize; x += 2) {
      grid.fillRect(x * cellSize,y * cellSize,cellSize,cellSize);
    }
  }
  grid.lineStyle(1,line,.38);
  for (let index = 1; index < boardSize; index++) {
    const edge = index * cellSize;
    grid.lineBetween(edge,0,edge,size);
    grid.lineBetween(0,edge,size,edge);
  }
  grid.lineStyle(2,line).strokeRect(1,1,size - 2,size - 2);
}

export function createRenderer(container:HTMLElement, frame:(delta:number)=>Frame | undefined, onError:(error:unknown)=>void) {
  let ready!: () => void;
  const booted = new Promise<void>(resolve => {ready = resolve;});
  let graphics: GameObjects.Graphics;
  let grid: GameObjects.Graphics;
  let arena: Difficulty | undefined;

  const game = new Game({
    type:CANVAS, parent:container, width:size, height:size, backgroundColor:'#090d12',
    banner:false, audio:{noAudio:true}, input:{keyboard:false,mouse:false,touch:false,gamepad:false},
    fps:{target:60},
    scene:{
      create(this:Scene) {
        grid = this.add.graphics();
        graphics = this.add.graphics();
        this.game.canvas.setAttribute('aria-label','Snake Evolution board');
        ready();
      },
      update(_time:number,delta:number) {
        try {
          const view = frame(delta);
          if (!view) return;
          const {round,previous,difficulty,ratio,burst} = view;
          if (arena !== difficulty) {
            paintArena(grid,difficulty);
            arena = difficulty;
          }
          graphics.clear();
          if (round.food) {
            const x = (round.food.x + .5) * cellSize;
            const y = (round.food.y + .5) * cellSize;
            graphics.fillStyle(0xffb860).fillCircle(x,y,6);
            graphics.fillStyle(0xffecc4).fillCircle(x - 2,y - 2,2);
            graphics.lineStyle(1,0xffdaab,.6).strokeCircle(x,y,9);
          }
          for (let index = round.body.length - 1; index >= 0; index--) {
            const cell = round.body[index];
            const before = previous[index] ?? cell;
            const x = (before.x + (cell.x - before.x) * ratio) * cellSize;
            const y = (before.y + (cell.y - before.y) * ratio) * cellSize;
            if (!index) {
              graphics.fillStyle(0x0a131b,.6).fillRoundedRect(x + 2,y + 4,20,20,6);
              graphics.fillStyle(0x77ebfa).fillRoundedRect(x + 2,y + 2,20,20,6);
              const [eyeX,eyeY] = {up:[0,-4],down:[0,4],left:[-4,0],right:[4,0]}[round.direction];
              graphics.fillStyle(0x0b242e).fillCircle(x + 12 + eyeX,y + 12 + eyeY,2.4);
            } else {
              graphics.fillStyle(0x0a131b,.6).fillRoundedRect(x + 3,y + 5,18,18,5);
              graphics.fillStyle(0x22d3ee,Math.max(.52,.98 - index * .018)).fillRoundedRect(x + 3,y + 3,18,18,5);
              graphics.fillStyle(0xc2f5fa,.26).fillRoundedRect(x + 6,y + 5,12,3,1.5);
            }
          }
          if (burst) {
            const range = 6 + 20 * burst.progress;
            graphics.fillStyle(0xffd48b,1 - burst.progress);
            for (let index = 0; index < 4; index++) {
              const angle = Math.PI / 4 + index * Math.PI / 2;
              graphics.fillCircle((burst.cell.x + .5) * cellSize + Math.cos(angle) * range,
                (burst.cell.y + .5) * cellSize + Math.sin(angle) * range,2);
            }
          }
        } catch (error) { onError(error); }
      },
    },
  });
  return {booted,dispose:() => game.destroy(true)};
}
