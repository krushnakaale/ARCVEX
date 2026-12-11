import {chooseMove} from './ai';
self.onmessage=(event:MessageEvent<{fen:string;difficulty:string;request:number}>)=>{
  const {fen,difficulty,request}=event.data;
  try {self.postMessage({request,move:chooseMove(fen,difficulty)});}
  catch {self.postMessage({request,error:true});}
};
