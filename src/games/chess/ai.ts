import {Chess,type Move,type PieceSymbol} from 'chess.js';

const pieces:Record<PieceSymbol,number>={p:100,n:313,b:327,r:510,q:930,k:0};
const weight=(move:Move)=>(move.captured ? pieces[move.captured]*8-pieces[move.piece] : 0)+(move.promotion?800:0);
const order=(chess:Chess)=>chess.moves({verbose:true}).sort((a,b)=>weight(b)-weight(a));
function evaluate(chess:Chess) {
  let difference=0;
  chess.board().forEach((row,y)=>row.forEach((piece,x)=>{
    if(!piece)return;
    const center=7-(Math.abs(3.5-x)+Math.abs(3.5-y));
    difference+=(piece.color==='b'?1:-1)*(pieces[piece.type]+(piece.type==='k'?0:center*3));
  }));
  return difference;
}
export function chooseMove(fen:string, difficulty:string) {
  const chess=new Chess(fen);
  const legal=order(chess);
  if(!legal.length)return null;
  if(difficulty==='Easy')return legal[Math.floor(Math.random()*legal.length)].san;
  function search(depth:number,alpha:number,beta:number):number {
    if(chess.isCheckmate())return chess.turn()==='b'?-100000-depth:100000+depth;
    if(chess.isDraw())return 0;
    if(depth===0)return evaluate(chess);
    const maximize=chess.turn()==='b';
    let best=maximize?-Infinity:Infinity;
    for(const move of order(chess)){
      chess.move(move.san);
      const score=search(depth-1,alpha,beta);
      chess.undo();
      if(maximize){best=Math.max(best,score);alpha=Math.max(alpha,score);}
      else{best=Math.min(best,score);beta=Math.min(beta,score);}
      if(beta<=alpha)break;
    }
    return best;
  }
  const depth=difficulty==='Hard'?2:1;
  let best=legal[0].san,rank=-Infinity;
  for(const move of legal) {
    chess.move(move.san);
    const score=search(depth,rank,Infinity);
    chess.undo();
    if(score>rank){rank=score;best=move.san;}
  }
  return best;
}
