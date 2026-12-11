import { gameModule } from '../arcade/session';
import { bestOf,canvas2d,pads } from '../arcade/canvas';
import { bag,cells,columns,drop,empty,fits,lock,rotate,spawn } from './model';
import release from './game.json';

const colors=['#61ddec','#6084fb','#ffad73','#ffd672','#60ddab','#c69cff','#fa807f'];
const square=20;
export const module={...gameModule({
  instructions:'Clear complete rows. Arrows move and rotate, Space hard drops, and C holds. Touch controls are below the board.',
  create(api,progress) {
    const {context,canvas}=canvas2d(api,290,360);
    canvas.setAttribute('aria-label','Falling block board');
    let grid=empty(),piece=spawn(0),queue:number[]=[],held:number|undefined;
    let score=0,lines=0,best=bestOf(progress),elapsed=0,landing=0,canHold=true,flash=0;
    let offsetY=0,movement=0,rotation=0;
    let cleared:number[]=[];
    const fill=()=>{if(queue.length<2)queue.push(...bag());};
    const level=()=>1+Math.floor(lines/8);
    function render() {
      context.fillStyle='#090d12';context.fillRect(0,0,290,360);
      function draw(x:number,y:number,color:string,alpha=1,solid=true) {
        const inset=square-2;
        context.globalAlpha=alpha;
        context.fillStyle=color;context.fillRect(x+1,y+1,inset,inset);
        if(solid){
          context.fillStyle='#ffffff55';context.fillRect(x+1,y+1,inset,2);
          context.fillStyle='#090d124d';context.fillRect(x+1,y+inset-1,inset,2);
          context.fillStyle='#ffffff20';context.fillRect(x+3,y+4,2,inset-7);
        }
        context.globalAlpha=1;
      }
      grid.forEach((row,y)=>row.forEach((value,x)=>{
        draw(x*square,y*square,value?colors[value-1]:((x+y)%2?'#12202c':'#142431'),1,!!value);
      }));
      for(const [x,y] of cells(drop(grid,piece)))if(y>=0)draw(x*square,y*square,colors[piece.kind],.24,false);
      const reduced=api.reduced();
      const lift=reduced?0:offsetY*movement/.085;
      const opacity=reduced?1:1-.24*rotation/.12;
      for(const [x,y] of cells(piece))draw(x*square,y*square-lift,colors[piece.kind],opacity);
      context.fillStyle='#adc4ce';context.font='12px system-ui';
      for(const [label,kind,top] of [['Next',queue[0],30],['Hold',held,145]] as const) {
        context.fillText(label,195,top);
        if(kind!==undefined)for(const [x,y] of cells({...spawn(kind),x:0,y:0}))draw(192+x*square,top+12+y*square,colors[kind]);
      }
      if(flash>0&&!reduced){
        const fraction=flash/.24, width=columns*square;
        context.globalAlpha=fraction*.82;context.fillStyle='#d5ffff';
        const sweep=width*(1-fraction);
        cleared.forEach(y=>{
          context.fillRect(0,y*square,width,2);
          context.fillRect(sweep,y*square+3,Math.min(width-sweep,34),square-6);
        });
        context.globalAlpha=1;
      }
      const label='Score '+score+' / Best '+best+' / Lines '+lines+' / Level '+level();
      if(api.stats.textContent!==label)api.stats.textContent=label;
    }
    function redrawSave(){
      if(score>best){best=score;api.save();}
      render();
    }
    function advance(){
      fill();piece=spawn(queue.shift()!);fill();landing=elapsed=movement=rotation=0;
      if(!fits(grid,piece))api.finish('Stack reached the top',score);
    }
    function settle(){
      const result=lock(grid,piece);
      if(result.over){api.finish('Stack reached the top',score);return;}
      grid=result.grid;
      cleared=result.cleared;flash=cleared.length ? .24 : 0;
      score+=([0,100,270,480,760][cleared.length]??0)*level();
      lines+=cleared.length;
      if(cleared.length)api.sound();
      canHold=true;advance();redrawSave();
    }
    function move(x:number,y:number){
      const candidate={...piece,x:piece.x+x,y:piece.y+y};
      if(!fits(grid,candidate))return false;
      if(y>0){offsetY=square+offsetY*movement/.085;movement=.085;}
      else movement=0;
      piece=candidate;landing=0;return true;
    }
    function command(key:string){
      switch(key){
        case 'arrowleft':move(-1,0);break;
        case 'arrowright':move(1,0);break;
        case 'arrowdown':if(move(0,1))score++;break;
        case 'arrowup': {
          const rotated=rotate(grid,piece);
          if(rotated!==piece){piece=rotated;movement=0;rotation=.12;}
          break;
        }
        case ' ': {
          const landingPiece=drop(grid,piece);
          score+=2*(landingPiece.y-piece.y);piece=landingPiece;
          settle();break;
        }
        case 'c': {
          if(!canHold)break;
          const previous=held;held=piece.kind;
          if(previous===undefined)advance();else{piece=spawn(previous);elapsed=landing=movement=rotation=0;}
          canHold=false;
          if(!fits(grid,piece))api.finish('Stack reached the top',score);
          break;
        }
        default:return false;
      }
      redrawSave();
      return true;
    }
    pads(api,[['Left',()=>command('arrowleft')],['Right',()=>command('arrowright')],['Rotate',()=>command('arrowup')],['Down',()=>command('arrowdown')],['Drop',()=>command(' ')],['Hold',()=>command('c')]]);
    render();
    return {
      reset(){grid=empty();queue=[];held=undefined;score=lines=flash=0;canHold=true;advance();render();},
      frame(seconds){
        elapsed+=seconds;flash=Math.max(0,flash-seconds);
        movement=Math.max(0,movement-seconds);
        rotation=Math.max(0,rotation-seconds);
        if(elapsed>=Math.max(.08,.75-(level()-1)*.065)){elapsed=0;move(0,1);}
        if(!fits(grid,{...piece,y:piece.y+1})){landing+=seconds;if(landing>=.34)settle();}
        render();
      },
      input:command,snapshot:()=>({best}),
    };
  },
}),version:release.version};
