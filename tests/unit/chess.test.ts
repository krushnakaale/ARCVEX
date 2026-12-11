import {Chess} from 'chess.js';
import {expect,it} from 'vitest';
import {chooseMove} from '../../src/games/chess/ai';
it('recognizes castling, promotion, en passant, mate and stalemate',()=>{
 const castling=new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
 expect(castling.move('O-O').isKingsideCastle()).toBe(true);
 const promotion=new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1');
 expect(promotion.move('a8=Q+').promotion).toBe('q');
 const enPassant=new Chess('7k/8/8/3pP3/8/8/8/7K w - d6 0 1');
 expect(enPassant.move('exd6').isEnPassant()).toBe(true);
 const mate=new Chess();['f3','e5','g4','Qh4#'].forEach(move=>mate.move(move));
 expect(mate.isCheckmate()).toBe(true);
 expect(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').isStalemate()).toBe(true);
});
it('chooses a legal move at all three difficulty levels',()=>{
 const chess=new Chess();chess.move('e4');
 for(const level of ['Easy','Medium','Hard'])expect(chess.moves()).toContain(chooseMove(chess.fen(),level));
});
