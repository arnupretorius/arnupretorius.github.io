// Connect Four and a Monte Carlo tree search player.
//
// The board is 7 columns by 6 rows, stored column by column from the bottom
// (index = col * 6 + row). Player 1 moves first.
//
// The search "imagines" games: from the current position it repeatedly picks a
// line of play (favouring moves that have done well so far, but still trying
// the others now and then), finishes the game with random moves, and records
// who won. After its thinking budget is spent, it plays the move it explored
// most.

export const COLS = 7;
export const ROWS = 6;

export interface Game {
  cells: Int8Array; // 0 empty, 1 or 2
  heights: Int8Array; // discs in each column
  turn: 1 | 2;
  moves: number[];
  winner: 0 | 1 | 2 | 3; // 3 = draw
}

export function newGame(): Game {
  return { cells: new Int8Array(COLS * ROWS), heights: new Int8Array(COLS), turn: 1, moves: [], winner: 0 };
}

export function clone(g: Game): Game {
  return { cells: g.cells.slice(), heights: g.heights.slice(), turn: g.turn, moves: g.moves.slice(), winner: g.winner };
}

export const legal = (g: Game) => {
  const out: number[] = [];
  if (g.winner) return out;
  for (let c = 0; c < COLS; c++) if (g.heights[c] < ROWS) out.push(c);
  return out;
};

const at = (g: Game, c: number, r: number) =>
  c < 0 || c >= COLS || r < 0 || r >= ROWS ? 0 : g.cells[c * ROWS + r];

/** Drop a disc for the player to move. Returns false if the column is full. */
export function play(g: Game, col: number): boolean {
  if (g.winner || g.heights[col] >= ROWS) return false;
  const row = g.heights[col]++;
  const p = g.turn;
  g.cells[col * ROWS + row] = p;
  g.moves.push(col);
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    let n = 1;
    for (let k = 1; at(g, col + dc * k, row + dr * k) === p; k++) n++;
    for (let k = 1; at(g, col - dc * k, row - dr * k) === p; k++) n++;
    if (n >= 4) { g.winner = p; break; }
  }
  if (!g.winner && g.moves.length === COLS * ROWS) g.winner = 3;
  g.turn = p === 1 ? 2 : 1;
  return true;
}

/** The four cells of a winning line, if the game has been won. */
export function winningLine(g: Game): [number, number][] | null {
  if (g.winner !== 1 && g.winner !== 2) return null;
  const p = g.winner;
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const line: [number, number][] = [];
      for (let k = 0; k < 4 && at(g, c + dc * k, r + dr * k) === p; k++) line.push([c + dc * k, r + dr * k]);
      if (line.length === 4) return line;
    }
  }
  return null;
}

interface Node {
  move: number;
  parent: Node | null;
  children: Node[];
  untried: number[];
  visits: number;
  wins: number; // from the point of view of the player who made `move`
  player: 1 | 2; // who made `move`
}

export interface Thought {
  move: number;
  /** How many imagined games went through each column (index = column). */
  visits: number[];
  games: number;
}

/** Pick a move by imagining `budget` games. */
export function think(root: Game, budget: number, rand = Math.random): Thought {
  const top: Node = { move: -1, parent: null, children: [], untried: legal(root), visits: 0, wins: 0, player: root.turn === 1 ? 2 : 1 };
  for (let i = 0; i < budget; i++) {
    const g = clone(root);
    let node = top;
    // 1. walk down the tree, balancing moves that won often with ones rarely tried
    while (node.untried.length === 0 && node.children.length > 0) {
      const logN = Math.log(node.visits);
      let best = node.children[0];
      let bestScore = -Infinity;
      for (const ch of node.children) {
        const score = ch.wins / ch.visits + 1.4 * Math.sqrt(logN / ch.visits);
        if (score > bestScore) { bestScore = score; best = ch; }
      }
      node = best;
      play(g, node.move);
    }
    // 2. try one new move
    if (node.untried.length > 0) {
      const k = Math.floor(rand() * node.untried.length);
      const move = node.untried.splice(k, 1)[0];
      const player = g.turn;
      play(g, move);
      const child: Node = { move, parent: node, children: [], untried: legal(g), visits: 0, wins: 0, player };
      node.children.push(child);
      node = child;
    }
    // 3. finish the game at random
    while (!g.winner) {
      const ms = legal(g);
      play(g, ms[Math.floor(rand() * ms.length)]);
    }
    // 4. tell every node on the way up who won
    for (let n: Node | null = node; n; n = n.parent) {
      n.visits++;
      if (g.winner === n.player) n.wins += 1;
      else if (g.winner === 3) n.wins += 0.5;
    }
  }
  const visits = new Array(COLS).fill(0);
  let move = -1;
  let most = -1;
  for (const ch of top.children) {
    visits[ch.move] = ch.visits;
    if (ch.visits > most) { most = ch.visits; move = ch.move; }
  }
  return { move, visits, games: budget };
}
