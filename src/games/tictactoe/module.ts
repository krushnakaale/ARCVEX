import { gameModule } from '../arcade/session';
import { choose, other, place, result, type Board, type Difficulty, type Mark } from './model';
import style from './board.css?inline';
import release from './game.json';

export const module = {...gameModule({
  instructions:'Make a line of three. Use the arrow keys and Enter, or tap a square.',
  create(api,progress) {
    const css = document.createElement('style');
    css.textContent = style;
    api.root.append(css);
    api.setup.innerHTML = `<label>Opponent <select aria-label="Opponent"><option value="ai">Computer</option><option value="local">Two players</option></select></label>
      <label>Difficulty <select aria-label="Difficulty"><option>Easy</option><option>Medium</option><option>Hard</option></select></label>`;
    const mode = api.setup.querySelector<HTMLSelectElement>('[aria-label=Opponent]')!;
    const level = api.setup.querySelector<HTMLSelectElement>('[aria-label=Difficulty]')!;
    const data = progress && typeof progress === 'object' ? progress as Record<string,unknown> : {};
    const count = (key:string) => Number.isSafeInteger(data[key]) && Number(data[key]) >= 0 ? Number(data[key]) : 0;
    const stats = {wins:count('wins'),losses:count('losses'),draws:count('draws')};
    if (data.mode === 'local') mode.value = 'local';
    if (data.level === 'Easy' || data.level === 'Hard') level.value = data.level;
    else level.value = 'Medium';
    let board:Board = Array(9).fill(null);
    let turn:Mark = 'X';
    let versusAI = true;
    let difficulty:Difficulty = 'Medium';
    let selected = 4;
    let winner = result(board);
    const status = document.createElement('div');
    const statsLine = document.createElement('div');
    api.stats.append(status,statsLine);
    const grid = document.createElement('div');
    grid.className = 'ttt-board';
    api.stage.append(grid);
    const squares = Array.from({length:9},(_,index)=>{
      const button = document.createElement('button');
      button.type = 'button';
      const glyph = document.createElement('span');
      glyph.className = 'ttt-mark';
      glyph.setAttribute('aria-hidden','true');
      button.append(glyph);
      button.addEventListener('click',()=>move(index),{signal:api.signal});
      grid.append(button);
      return {button,glyph};
    });

    function render() {
      const turnLabel = winner ? winner.winner === 'draw' ? 'Draw' : winner.winner + ' wins' :
        versusAI && turn === 'O' ? 'Computer turn' : turn + ' to move';
      status.textContent = turnLabel;
      statsLine.textContent = 'Wins ' + stats.wins + ' / Losses ' + stats.losses + ' / Draws ' + stats.draws;
      grid.dataset.outcome = winner?.winner ?? '';
      squares.forEach(({button,glyph},index)=>{
        const mark = board[index];
        if (glyph.textContent !== (mark ?? '')) glyph.textContent = mark ?? '';
        button.dataset.mark = mark ?? '';
        button.classList.toggle('winning',winner?.line.some(value=>value===index) ?? false);
        button.tabIndex = selected === index ? 0 : -1;
        button.setAttribute('aria-label','Square ' + (index+1) + (mark ? ': ' + mark : ': empty'));
        button.setAttribute('aria-disabled',String(!!mark || !!winner));
      });
    }
    function move(index:number, computer=false) {
      if (!api.active() || winner || (versusAI && turn === 'O' && !computer)) return;
      const next = place(board,index,turn);
      if (next === board) return;
      board = next;
      api.sound();
      winner = result(board);
      turn = other(turn);
      render();
      if (winner) {
        if (versusAI) {
          if (winner.winner === 'X') stats.wins++;
          else if (winner.winner === 'O') stats.losses++;
          else stats.draws++;
        }
        api.finish(winner.winner === 'draw' ? 'Draw' : winner.winner + ' wins',versusAI && winner.winner === 'X' ? 1 : 0);
      } else if (versusAI && turn === 'O') {
        const index = choose(board,difficulty);
        if (index !== undefined) move(index,true);
      }
    }
    render();
    return {
      reset() {
        versusAI = mode.value === 'ai';
        difficulty = level.value as Difficulty;
        board = Array(9).fill(null);
        turn = 'X';selected = 4;winner = null;
        render();
      },
      input(key) {
        const offset = {arrowleft:-1,arrowright:1,arrowup:-3,arrowdown:3}[key];
        if (offset !== undefined) {
          selected = (selected+offset+9)%9;
          render();
          squares[selected].button.focus();
          return true;
        }
        if (key === 'enter' || key === ' ') {move(selected);return true;}
        return false;
      },
      snapshot:()=>({...stats,mode:mode.value,level:level.value}),
    };
  },
}),version:release.version};
