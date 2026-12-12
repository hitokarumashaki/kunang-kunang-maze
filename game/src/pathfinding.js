// Breadth-first search over the carved corridors: click-to-move routes,
// the hint thread, key/door placement and par-step maths all share this.

import { cellKey, openNeighbours } from "./maze-generator.js";

export function distanceMapFrom(maze, start, blocked) {
  const dist = new Map();
  const queue = [{ x: start.x, y: start.y }];
  dist.set(cellKey(start.x, start.y), 0);
  while (queue.length > 0) {
    const current = queue.shift();
    const d = dist.get(cellKey(current.x, current.y));
    for (const next of openNeighbours(maze, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (dist.has(key)) continue;
      if (blocked && blocked.has(key)) continue;
      dist.set(key, d + 1);
      queue.push(next);
    }
  }
  return dist;
}

export function findPath(maze, start, goal, blocked) {
  if (start.x === goal.x && start.y === goal.y) return [{ x: start.x, y: start.y }];
  const cameFrom = new Map();
  const seen = new Set([cellKey(start.x, start.y)]);
  const queue = [{ x: start.x, y: start.y }];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of openNeighbours(maze, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (seen.has(key)) continue;
      if (blocked && blocked.has(key) && !(next.x === goal.x && next.y === goal.y)) continue;
      seen.add(key);
      cameFrom.set(key, current);
      if (next.x === goal.x && next.y === goal.y) {
        const path = [{ x: goal.x, y: goal.y }];
        let cursor = current;
        while (cursor) {
          path.unshift({ x: cursor.x, y: cursor.y });
          cursor = cameFrom.get(cellKey(cursor.x, cursor.y));
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

export function farthestReachableCell(maze, start, blocked) {
  const dist = distanceMapFrom(maze, start, blocked);
  let best = { x: start.x, y: start.y, dist: 0 };
  for (const [key, d] of dist.entries()) {
    if (d <= best.dist) continue;
    const [x, y] = key.split(",").map(Number);
    best = { x, y, dist: d };
  }
  return best;
}

export function reachableCells(maze, start, blocked) {
  return distanceMapFrom(maze, start, blocked);
}
