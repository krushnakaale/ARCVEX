import { gameModule } from '../arcade/session';
import { bestOf,canvas2d,pads } from '../arcade/canvas';
import { bag,cells,columns,drop,empty,fits,lock,rotate,spawn } from './model';

const colors=['#61ddec','#6084fb','#ffad73','#ffd672','#60ddab','#c69cff','#fa807f'];
const square=20;
export const module=gameModule({
  instructions:'Clear complete rows. Arrows move and rotate, Space hard drops, and C holds. Touch controls are below the board.',
  create(api,progress) {
    const {context,canvas}=canvas2d(api,290,360);
    canvas.setAttribute('aria-label','Falling block board');
    let grid=empty(),piece=spawn(0),queue:number[]=[],held:number|undefined;
    let score=0,lines=0,best=bestOf(progress),elapsed=0,landing=0,canHold=true,flash=0;
    let cleared:number[]=[];
    const fill=()=>{if(queue.length<2)queue.push(...bag());};
    const level=()=>1+Math.floor(lines/8);
    function render() {
      context.fillStyle='#090d12';context.fillRect(0,0,290,360);
      function draw(x:number,y:number,color:string,alpha=1) {
        if(y<0)return;
        context.globalAlpha=alpha;context.fillStyle=color;context.fillRect(x+1,y+1,square-2,square-2);context.globalAlpha=1;
      }
      grid.forEach((row,y)=>row.forEach((value,x)=>draw(x*square,y*square,value?colors[value-1]:'#14232e')));
      for(const [x,y] of cells(drop(grid,piece)))draw(x*square,y*square,colors[piece.kind],.3);
      for(const [x,y] of cells(piece))draw(x*square,y*square,colors[piece.kind]);
      context.fillStyle='#adc4ce';context.font='12px system-ui';
      for(const [label,kind,top] of [['Next',queue[0],30],['Hold',held,145]] as const) {
        context.fillText(label,195,top);
        if(kind!==undefined)for(const [x,y] of cells({...spawn(kind),x:0,y:0}))draw(192+x*square,top+12+y*square,colors[kind]);
      }
      if(flash>0&&!api.reduced()){
        context.globalAlpha=flash/.24;context.fillStyle='#d5ffff';
        cleared.forEach(y=>context.fillRect(0,y*square,columns*square,square));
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
      fill();piece=spawn(queue.shift()!);fill();landing=0;elapsed=0;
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
      piece=candidate;landing=0;return true;
    }
    function command(key:string){
      switch(key){
        case 'arrowleft':move(-1,0);break;
        case 'arrowright':move(1,0);break;
        case 'arrowdown':if(move(0,1))score++;break;
        case 'arrowup':piece=rotate(grid,piece);break;
        case ' ': {
          const landingPiece=drop(grid,piece);
          score+=2*(landingPiece.y-piece.y);piece=landingPiece;
          settle();break;
        }
        case 'c': {
          if(!canHold)break;
          const previous=held;held=piece.kind;
          if(previous===undefined)advance();else{piece=spawn(previous);elapsed=0;landing=0;}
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
        if(elapsed>=Math.max(.08,.75-(level()-1)*.065)){elapsed=0;move(0,1);}
        if(!fits(grid,{...piece,y:piece.y+1})){landing+=seconds;if(landing>=.34)settle();}
        render();
      },
      input:command,snapshot:()=>({best}),
    };
  },
});
