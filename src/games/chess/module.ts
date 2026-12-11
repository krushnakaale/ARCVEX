import {Chess,type PieceSymbol,type Square} from 'chess.js';
import {gameModule} from '../arcade/session';
import {chooseMove} from './ai';
import SearchWorker from './worker?worker&inline';
import style from './board.css?inline';
import release from './game.json';

const names:Record<PieceSymbol,string>={k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const icons={k:9818,q:9819,r:9820,b:9821,n:9822,p:9823};
export const module={...gameModule({
  instructions:'Select a piece, then a highlighted destination. Use arrow keys and Enter on the board or tap a square.',
  create(api,progress){
    const styles=document.createElement('style');styles.textContent=style;api.root.append(styles);
    api.setup.innerHTML=`<label>Opponent <select aria-label="Chess opponent"><option value="ai">Computer</option><option value="local">Two players</option></select></label>
      <label>Difficulty <select aria-label="Chess difficulty"><option>Easy</option><option>Medium</option><option>Hard</option></select></label>`;
    const mode=api.setup.querySelector<HTMLSelectElement>('[aria-label="Chess opponent"]')!;
    const difficulty=api.setup.querySelector<HTMLSelectElement>('[aria-label="Chess difficulty"]')!;
    const stats=api.stats;
    const grid=document.createElement('div');grid.className='chess-grid';
    const extras=document.createElement('div');extras.className='arcade-choice';
    const flip=document.createElement('button');flip.type='button';flip.textContent='Flip board';
    const promotion=document.createElement('div');promotion.className='arcade-choice';promotion.hidden=true;
    const history=document.createElement('details');history.className='chess-history';
    const heading=document.createElement('summary');heading.textContent='Move history';
    const moves=document.createElement('p');history.append(heading,moves);
    extras.append(flip,history);api.stage.append(grid,extras,promotion);
    const saved=progress&&typeof progress==='object'?progress as Record<string,unknown>:{};
    if(saved.mode==='local')mode.value='local';
    difficulty.value=saved.difficulty==='Easy'||saved.difficulty==='Hard'?saved.difficulty:'Medium';
    let chess=new Chess();
    if(typeof saved.pgn==='string'&&saved.pgn.length<50000){try{chess.loadPgn(saved.pgn);}catch{chess=new Chess();}}
    let versusAI=mode.value==='ai',level=difficulty.value,flipped=saved.flipped===true;
    let selection:Square|undefined,selected=0,request=0,pending=false,failedWorker=false;
    let upgrade:{from:Square;to:Square}|undefined;
    let worker:Worker|undefined;
    const coordinates:Square[]=[];
    for(let row=8;row>=1;row--)for(const file of 'abcdefgh')coordinates.push((file+row) as Square);
    const buttons=coordinates.map((_,index)=>{
      const button=document.createElement('button');button.type='button';
      const glyph=document.createElement('span');glyph.className='chess-piece';glyph.setAttribute('aria-hidden','true');
      button.append(glyph);
      button.onclick=()=>click(index);
      grid.append(button);return {button,glyph};
    });

    function squares(){return flipped?[...coordinates].reverse():coordinates;}
    function render(){
      const destinations=selection?chess.moves({square:selection,verbose:true}).map(move=>move.to):[];
      squares().forEach((square,index)=>{
        const piece=chess.get(square),{button,glyph}=buttons[index];
        const icon=piece?String.fromCharCode(icons[piece.type]):'';
        if(glyph.textContent!==icon)glyph.textContent=icon;
        button.dataset.color=(square.charCodeAt(0)+Number(square[1]))%2===0?'dark':'light';
        button.dataset.side=piece?.color??'';
        button.classList.toggle('selected',selection===square);
        button.classList.toggle('target',destinations.includes(square));
        button.setAttribute('aria-label',square+(piece?', '+(piece.color==='w'?'white ':'black ')+names[piece.type]:', empty'));
        button.tabIndex=index===selected?0:-1;
      });
      const player=chess.turn()==='w'?'White':'Black';
      stats.textContent=pending?'Computer thinking…':player+' to move'+(chess.isCheck()?' · check':'');
      moves.textContent=chess.history().join('  ') || 'No moves yet';
    }
    function commit(move:string|{from:Square;to:Square;promotion?:string}){
      let played: ReturnType<Chess['move']>;
      try{played=chess.move(move);}catch{return;}
      selection=undefined;upgrade=undefined;promotion.hidden=true;
      api.sound();render();
      if(!api.reduced()){
        const current=squares();
        const from=buttons[current.indexOf(played.from)].button;
        const {button:to,glyph}=buttons[current.indexOf(played.to)];
        const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
        glyph.getAnimations().forEach(animation=>animation.cancel());
        glyph.animate([{transform:`translate(${a.left-b.left}px,${a.top-b.top}px)`},{transform:'none'}],
          {duration:160,easing:'ease-out'});
      }
      if(chess.isCheckmate())api.finish((chess.turn()==='w'?'Black':'White')+' wins by checkmate');
      else if(chess.isStalemate())api.finish('Draw by stalemate');
      else if(chess.isThreefoldRepetition())api.finish('Draw by repetition');
      else if(chess.isInsufficientMaterial())api.finish('Draw by insufficient material');
      else if(chess.isDrawByFiftyMoves())api.finish('Draw by the fifty-move rule');
      else api.save();
    }
    function click(index:number){
      if(!api.active()||upgrade||(versusAI&&chess.turn()==='b'))return;
      selected=index;
      const square=squares()[index],piece=chess.get(square);
      if(piece?.color===chess.turn()){selection=square;render();return;}
      if(!selection)return;
      const options=chess.moves({square:selection,verbose:true}).filter(move=>move.to===square);
      if(!options.length)return;
      if(options.some(move=>move.promotion)){upgrade={from:selection,to:square};promotion.hidden=false;return;}
      commit({from:selection,to:square});
    }
    for(const type of ['q','r','b','n'] as const){
      const button=document.createElement('button');
      button.textContent='Promote to '+names[type];button.type='button';button.onclick=()=>{if(upgrade)commit({...upgrade,promotion:type});};
      promotion.append(button);
    }
    flip.onclick=()=>{flipped=!flipped;render();api.save();};
    function useResult(token:number,move:string|null){
      if(token!==request)return;
      pending=false;
      if(move&&api.active()&&versusAI&&chess.turn()==='b')commit(move);
      else render();
    }
    function startSearch(){
      if(pending||!versusAI||chess.turn()!=='b'||chess.isGameOver())return;
      pending=true;
      const token=++request,fen=chess.fen();
      render();
      if(!worker&&!failedWorker){
        try{
          worker=new SearchWorker();
          worker.onmessage=event=>{
            if(event.data.error){pending=false;failedWorker=true;worker?.terminate();worker=undefined;return;}
            useResult(event.data.request,event.data.move);
          };
          worker.onerror=()=>{pending=false;failedWorker=true;worker?.terminate();worker=undefined;};
        }catch{failedWorker=true;}
      }
      if(worker)worker.postMessage({request:token,fen,difficulty:level});
      else if(!api.signal.aborted)useResult(token,chooseMove(fen,level==='Hard'?'Medium':level));
    }
    render();
    return {
      reset(){
        chess=new Chess();versusAI=mode.value==='ai';level=difficulty.value;
        selection=upgrade=undefined;promotion.hidden=true;pending=false;request++;render();api.save();
      },
      restore:()=>chess.history().length>0&&!chess.isGameOver(),
      input(key){
        const offsets:Record<string,number>={arrowup:-8,arrowdown:8,arrowleft:-1,arrowright:1};
        if(key in offsets){selected=(selected+offsets[key]+64)%64;render();buttons[selected].button.focus();return true;}
        if(key==='enter'||key===' '){click(selected);return true;}
        return false;
      },
      frame:startSearch,
      snapshot:()=>({pgn:chess.pgn(),mode:mode.value,difficulty:difficulty.value,flipped}),
      dispose(){worker?.terminate();},
    };
  },
}),version:release.version};
