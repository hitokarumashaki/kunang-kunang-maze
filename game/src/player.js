// The lantern keeper: grid position, smooth glide between cells, a queued
// click-to-move route and the breadcrumb trail she leaves behind her.

export function createLanternKeeper(start) {
  return {
    cellX: start.x,
    cellY: start.y,
    drawX: start.x,
    drawY: start.y,
    fromX: start.x,
    fromY: start.y,
    toX: start.x,
    toY: start.y,
    glide: 1,
    facing: "east",
    routeQueue: [],
    heldDirection: null,
    sprinting: false,
    bumpShake: 0,
    trail: [{ x: start.x, y: start.y }],
  };
}

export function keeperIsGliding(keeper) {
  return keeper.glide < 1;
}

export function beginGlideToCell(keeper, next) {
  keeper.fromX = keeper.cellX;
  keeper.fromY = keeper.cellY;
  keeper.toX = next.x;
  keeper.toY = next.y;
  keeper.glide = 0;
  if (next.x > keeper.cellX) keeper.facing = "east";
  if (next.x < keeper.cellX) keeper.facing = "west";
  if (next.y > keeper.cellY) keeper.facing = "south";
  if (next.y < keeper.cellY) keeper.facing = "north";
}

export function updateKeeperGlide(keeper, dtSeconds, onArrive) {
  if (keeper.bumpShake > 0) keeper.bumpShake = Math.max(0, keeper.bumpShake - dtSeconds * 5);
  if (!keeperIsGliding(keeper)) return;
  const cellsPerSecond = keeper.sprinting ? 11 : 6.5;
  keeper.glide = Math.min(1, keeper.glide + dtSeconds * cellsPerSecond);
  const t = keeper.glide;
  const eased = t * t * (3 - 2 * t);
  keeper.drawX = keeper.fromX + (keeper.toX - keeper.fromX) * eased;
  keeper.drawY = keeper.fromY + (keeper.toY - keeper.fromY) * eased;
  if (keeper.glide >= 1) {
    keeper.cellX = keeper.toX;
    keeper.cellY = keeper.toY;
    keeper.drawX = keeper.cellX;
    keeper.drawY = keeper.cellY;
    onArrive(keeper.cellX, keeper.cellY);
  }
}

export function rememberTrailCell(keeper, x, y) {
  const last = keeper.trail[keeper.trail.length - 1];
  if (!last || last.x !== x || last.y !== y) keeper.trail.push({ x, y });
  if (keeper.trail.length > 900) keeper.trail.shift();
}

export function teleportKeeperTo(keeper, cell) {
  keeper.cellX = cell.x;
  keeper.cellY = cell.y;
  keeper.drawX = cell.x;
  keeper.drawY = cell.y;
  keeper.fromX = cell.x;
  keeper.fromY = cell.y;
  keeper.toX = cell.x;
  keeper.toY = cell.y;
  keeper.glide = 1;
  keeper.routeQueue = [];
}
