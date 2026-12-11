import { CANVAS, Game, type GameObjects, type Scene } from 'phaser';
import { boardSize, type Cell, type Round } from './model';

const size = 432;
const cellSize = size / boardSize;

type Frame = {round:Round; previous:readonly Cell[]; ratio:number; burst?:{cell:Cell;progress:number}};

export function createRenderer(container:HTMLElement, frame:(delta:number)=>Frame | undefined, onError:(error:unknown)=>void) {
  let ready!: () => void;
  const booted = new Promise<void>(resolve => {ready = resolve;});
  let graphics: GameObjects.Graphics;

  const game = new Game({
    type:CANVAS, parent:container, width:size, height:size, backgroundColor:'#090d12',
    banner:false, audio:{noAudio:true}, input:{keyboard:false,mouse:false,touch:false,gamepad:false},
    fps:{target:60},
    scene:{
      create(this:Scene) {
        const grid = this.add.graphics();
        grid.lineStyle(1,0x233340,.6);
        for (let i = 1; i < boardSize; i++) {
          const line = i * cellSize;
          grid.lineBetween(line,0,line,size);
          grid.lineBetween(0,line,size,line);
        }
        graphics = this.add.graphics();
        this.game.canvas.setAttribute('aria-label','Snake Evolution board');
        ready();
      },
      update(_time:number,delta:number) {
        try {
          const view = frame(delta);
          if (!view) return;
          const {round,previous,ratio,burst} = view;
          graphics.clear();
          if (round.food) {
            const x = (round.food.x + .5) * cellSize;
            const y = (round.food.y + .5) * cellSize;
            graphics.fillStyle(0xffbf69).fillCircle(x,y,6);
            graphics.lineStyle(1,0xffdaab,.6).strokeCircle(x,y,9);
          }
          for (let index = round.body.length - 1; index >= 0; index--) {
            const cell = round.body[index];
            const before = previous[index] ?? cell;
            const x = (before.x + (cell.x - before.x) * ratio) * cellSize;
            const y = (before.y + (cell.y - before.y) * ratio) * cellSize;
            if (!index) {
              graphics.fillStyle(0x77ebfa).fillRoundedRect(x + 2,y + 2,20,20,6);
              const [eyeX,eyeY] = {up:[0,-4],down:[0,4],left:[-4,0],right:[4,0]}[round.direction];
              graphics.fillStyle(0x0b242e).fillCircle(x + 12 + eyeX,y + 12 + eyeY,2.4);
            } else {
              graphics.fillStyle(0x22d3ee,Math.max(.52,.98 - index * .018)).fillRoundedRect(x + 3,y + 3,18,18,5);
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
