export const games = [
  { id: 'galaxy', name: 'Galaxy Defender', genre: 'Arcade', dimension: '2D', difficulty: 'Medium', description: 'Pilot a lone starfighter through the outer reaches of a collapsing galaxy.', keyboard: 'Arrow keys to steer, Space to fire.', touch: 'Drag to steer, tap to fire.' },
  { id: 'racing', name: 'Turbo Racing', genre: 'Racing', dimension: '2D', difficulty: 'Medium', description: 'Find the racing line on rain-slick circuits and light up the night.', keyboard: 'A and D or the left and right arrows to steer.', touch: 'On-screen steering buttons.' },
  { id: 'maze', name: 'Maze Escape 3D', genre: 'Adventure', dimension: '3D', difficulty: 'Hard', description: 'Find your way through monumental labyrinths where every turn changes the route home.', keyboard: 'WASD to move, mouse to look.', touch: 'Virtual stick to move, drag to look.' },
  { id: 'snake', name: 'Snake Evolution', genre: 'Arcade', dimension: '2D', difficulty: 'Easy', description: 'Collect energy, grow your serpent, and navigate increasingly tight routes.', keyboard: 'Arrow keys or WASD to turn. Space to pause or resume. Escape to pause.', touch: 'Swipe on the board or use the directional buttons.' },
  { id: 'tictactoe', name: 'AI Tic Tac Toe', genre: 'Strategy', dimension: '2D', difficulty: 'Easy', description: 'Test your opening moves against an adaptive opponent.', keyboard: 'Arrow keys to move, Enter to mark.', touch: 'Tap a square to mark it.' },
  { id: 'tetris', name: 'Tetris Reloaded', genre: 'Puzzle', dimension: '2D', difficulty: 'Medium', description: 'Arrange falling blocks and keep the board clear as the pace rises.', keyboard: 'Arrow keys to move and rotate, Space to drop.', touch: 'Swipe to move, tap to rotate.' },
  { id: 'chess', name: 'Chess Intelligence', genre: 'Strategy', dimension: '2D', difficulty: 'Hard', description: 'Think several moves ahead and sharpen your tactics against a computer opponent.', keyboard: 'Arrow keys to move, Enter to select.', touch: 'Tap a piece and its destination.' },
  { id: 'runner', name: 'Infinite Runner 3D', genre: 'Action', dimension: '3D', difficulty: 'Medium', description: 'Keep moving across a skyline of shifting rooftop obstacles.', keyboard: 'Arrow keys to change lanes, Space to jump.', touch: 'Swipe to change lanes and jump.' },
] as const;

export type Game = (typeof games)[number];
export const artwork = (game: Game, size: 'thumb' | 'cover' | 'wide' = 'cover') => `/artwork/${game.id}-${size}.webp`;
