// Seeded maze carving: a recursive-backtracker labyrinth with a few extra
// loops braided in, so clever shortcuts exist but dead ends still bite.

export const DIRS = [
  { name: "north", dx: 0, dy: -1, wall: 0, opposite: 2 },
  { name: "east", dx: 1, dy: 0, wall: 1, opposite: 3 },
  { name: "south", dx: 0, dy: 1, wall: 2, opposite: 0 },
  { name: "west", dx: -1, dy: 0, wall: 3, opposite: 1 },
];

export function seededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellKey(x, y) {
  return x + "," + y;
}

export function inBounds(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function cellAt(maze, x, y) {
  return maze.cells[y * maze.cols + x];
}

function makeBlankCells(cols, rows) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: [true, true, true, true], visited: false });
    }
  }
  return cells;
}

function knockDownWallBetween(maze, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
  if (!dir) return;
  a.walls[dir.wall] = false;
  b.walls[dir.opposite] = false;
}

export function carvePerfectMaze(maze, random) {
  const stack = [cellAt(maze, 0, 0)];
  stack[0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRS
      .map((dir) => ({ dir, next: inBounds(maze, current.x + dir.dx, current.y + dir.dy)
        ? cellAt(maze, current.x + dir.dx, current.y + dir.dy) : null }))
      .filter((option) => option.next && !option.next.visited);
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(random() * options.length)];
    knockDownWallBetween(maze, current, pick.next);
    pick.next.visited = true;
    stack.push(pick.next);
  }
}

export function braidExtraLoops(maze, random, loopCount) {
  let opened = 0;
  let guard = 0;
  while (opened < loopCount && guard < loopCount * 40) {
    guard++;
    const x = 1 + Math.floor(random() * (maze.cols - 2));
    const y = 1 + Math.floor(random() * (maze.rows - 2));
    const cell = cellAt(maze, x, y);
    const dir = DIRS[Math.floor(random() * DIRS.length)];
    if (!cell.walls[dir.wall]) continue;
    const next = cellAt(maze, x + dir.dx, y + dir.dy);
    knockDownWallBetween(maze, cell, next);
    opened++;
  }
}

export function openNeighbours(maze, x, y) {
  const cell = cellAt(maze, x, y);
  const result = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.wall]) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (inBounds(maze, nx, ny)) result.push({ x: nx, y: ny, dir });
  }
  return result;
}

export function isDeadEnd(maze, x, y) {
  return openNeighbours(maze, x, y).length <= 1;
}

export function generateMaze(cols, rows, seed) {
  const random = seededRandom(seed);
  const maze = { cols, rows, seed, cells: makeBlankCells(cols, rows) };
  carvePerfectMaze(maze, random);
  braidExtraLoops(maze, random, Math.round(cols * rows * 0.045));
  return maze;
}

export function breakWallFacing(maze, x, y, dirName) {
  const dir = DIRS.find((d) => d.name === dirName);
  if (!dir) return false;
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (!inBounds(maze, nx, ny)) return false;
  const cell = cellAt(maze, x, y);
  if (!cell.walls[dir.wall]) return false;
  knockDownWallBetween(maze, cell, cellAt(maze, nx, ny));
  return true;
}
