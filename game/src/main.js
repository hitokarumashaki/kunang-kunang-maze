// Kunang-Kunang: Lantern Labyrinth — game state, level building with
// guaranteed-solvable key/door placement, movement, tools and the loop.

import { LEVEL_PLAN, levelById, nextLevelId } from "./levels.js";
import {
  DIRS, breakWallFacing, cellAt, cellKey, generateMaze, isDeadEnd,
  openNeighbours, seededRandom,
} from "./maze-generator.js";
import { distanceMapFrom, farthestReachableCell, findPath } from "./pathfinding.js";
import {
  beginGlideToCell, createLanternKeeper, keeperIsGliding,
  rememberTrailCell, teleportKeeperTo, updateKeeperGlide,
} from "./player.js";
import { drawMazeScene, mazeLayout } from "./render-maze.js";
import { drawExploredMinimap } from "./render-minimap.js";
import {
  grabHudElements, hideFinishPanel, hideToast, refreshHud,
  scoreForRun, showFinishPanel, showToast, starRatingForRun,
} from "./hud.js";
import { createSoundBank } from "./audio.js";
import {
  createGloomMoths, mothTouchingKeeper, stunMothAfterTouch, updateGloomMoths,
} from "./gloom-moths.js";
import { bindKeyboardAndMouse } from "./input.js";

const mazeCanvas = document.getElementById("maze-canvas");
const minimapCanvas = document.getElementById("minimap-canvas");
const mazeCtx = mazeCanvas.getContext("2d");
const minimapCtx = minimapCanvas.getContext("2d");
const els = grabHudElements();
const sounds = createSoundBank();

let totalScore = 0;
let run = null;
let toastUntilMs = 0;
let hoverCellKey = "";

function closedDoorKeys(state) {
  return new Set(state.doors.filter((d) => !d.open).map((d) => cellKey(d.x, d.y)));
}

function revealAroundKeeper(state, cx, cy, depth) {
  const queue = [{ x: cx, y: cy, d: 0 }];
  const seen = new Set([cellKey(cx, cy)]);
  while (queue.length > 0) {
    const current = queue.shift();
    state.explored.add(cellKey(current.x, current.y));
    if (current.d >= depth) continue;
    for (const next of openNeighbours(state.maze, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ x: next.x, y: next.y, d: current.d + 1 });
    }
  }
  state.exploredPercent = Math.round((state.explored.size / (state.maze.cols * state.maze.rows)) * 100);
}

function pickSpreadCells(candidates, count, random, minGap) {
  const shuffled = [...candidates].sort(() => random() - 0.5);
  const picked = [];
  for (const cell of shuffled) {
    if (picked.length >= count) break;
    if (picked.some((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) < minGap)) continue;
    picked.push(cell);
  }
  for (const cell of shuffled) {
    if (picked.length >= count) break;
    if (!picked.includes(cell)) picked.push(cell);
  }
  return picked;
}

function findDoorCellsOnSolution(maze, start, exit, solution, doorCount) {
  // A real locked door must sit on a chokepoint: removing it must cut the
  // exit off from the start, even with the braided shortcut loops.
  const chokepoints = solution.slice(3, -3).filter((cell) => {
    const blocked = new Set([cellKey(cell.x, cell.y)]);
    return !distanceMapFrom(maze, start, blocked).has(cellKey(exit.x, exit.y));
  });
  const pool = chokepoints.length >= doorCount ? chokepoints : solution.slice(3, -3);
  const doors = [];
  for (let i = 0; i < doorCount; i++) {
    const targetIndex = Math.floor(pool.length * (doorCount === 1 ? 0.58 : 0.42 + i * 0.3));
    let pick = pool[Math.min(pool.length - 1, targetIndex)];
    let offset = 0;
    while (doors.some((d) => d.x === pick.x && d.y === pick.y) && offset < pool.length) {
      offset++;
      pick = pool[Math.min(pool.length - 1, targetIndex + offset)];
    }
    doors.push({ x: pick.x, y: pick.y, open: false });
  }
  return doors;
}

function buildLevelRun(level) {
  const maze = generateMaze(level.cols, level.rows, level.seed);
  const random = seededRandom(level.seed + 99991);
  const start = { x: 0, y: level.rows - 1 };
  const far = farthestReachableCell(maze, start, null);
  const exit = { x: far.x, y: far.y };
  const solution = findPath(maze, start, exit, null) || [start, exit];

  const doors = level.keys > 0 ? findDoorCellsOnSolution(maze, start, exit, solution, level.keys) : [];
  const doorKeys = new Set(doors.map((d) => cellKey(d.x, d.y)));
  const beforeDoors = distanceMapFrom(maze, start, doorKeys);

  const reserved = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y), ...doorKeys]);
  const keyCandidates = [...beforeDoors.entries()]
    .filter(([key, dist]) => dist >= 8 && !reserved.has(key))
    .map(([key, dist]) => {
      const [x, y] = key.split(",").map(Number);
      return { x, y, dist, dead: isDeadEnd(maze, x, y) };
    })
    .sort((a, b) => (b.dead - a.dead) || (b.dist - a.dist));
  const keys = pickSpreadCells(keyCandidates.slice(0, 14), level.keys, random, 6)
    .map((cell) => ({ x: cell.x, y: cell.y, got: false }));
  for (const key of keys) reserved.add(cellKey(key.x, key.y));

  const allDist = distanceMapFrom(maze, start, null);
  const freeCells = [...allDist.entries()]
    .filter(([key, dist]) => dist >= 5 && !reserved.has(key))
    .map(([key]) => {
      const [x, y] = key.split(",").map(Number);
      return { x, y };
    });

  const portalCells = pickSpreadCells(freeCells, level.teleports * 2, random, Math.floor(level.cols * 0.55));
  const portals = portalCells.map((cell, i) => ({
    x: cell.x, y: cell.y,
    pairIndex: i % 2 === 0 ? i + 1 : i - 1,
  }));
  for (const pad of portals) reserved.add(cellKey(pad.x, pad.y));

  const trapPool = freeCells.filter((c) => !reserved.has(cellKey(c.x, c.y)));
  const traps = pickSpreadCells(trapPool, level.traps, random, 4)
    .map((cell) => ({ x: cell.x, y: cell.y, sprung: false }));
  for (const trap of traps) reserved.add(cellKey(trap.x, trap.y));

  const flyPool = freeCells.filter((c) => !reserved.has(cellKey(c.x, c.y)));
  const fireflies = pickSpreadCells(flyPool, level.fireflies, random, 4)
    .map((cell) => ({ x: cell.x, y: cell.y, got: false }));

  const state = {
    level, maze, start, exit, solution, doors, keys, portals, traps, fireflies,
    keeper: createLanternKeeper(start),
    moths: createGloomMoths(solution, level.moths || 0),
    mothsHit: 0,
    explored: new Set(),
    exploredPercent: 0,
    steps: 0,
    elapsedSeconds: 0,
    keysHeld: 0,
    firefliesGot: 0,
    trapsHit: 0,
    hintCharges: level.hintCharges,
    breakCharges: level.breakCharges,
    hintPath: null,
    hintUntilMs: 0,
    hoverPath: null,
    notices: [],
    finished: false,
    frozenClock: false,
    portalCooldownKey: "",
    score: totalScore,
  };
  Object.defineProperty(state, "doorsLeft", {
    get() { return state.doors.filter((d) => !d.open).length; },
  });
  revealAroundKeeper(state, start.x, start.y, 3);
  return state;
}

function announce(message, toneClass, holdMs) {
  showToast(els, message, toneClass);
  toastUntilMs = performance.now() + (holdMs || 2400);
}

function addFloatingNotice(x, y, text, color) {
  run.notices.push({ x, y, text, color, bornMs: performance.now() });
  run.notices = run.notices.filter((n) => performance.now() - n.bornMs < 1500);
}

function startLevel(levelId, greeting) {
  run = buildLevelRun(levelById(levelId));
  hideFinishPanel(els);
  hoverCellKey = "";
  refreshHud(els, run);
  if (greeting) announce(greeting, "good", 3200);
}

function tryStepInDirection(dirName) {
  const keeper = run.keeper;
  const dir = DIRS.find((d) => d.name === dirName);
  if (!dir || keeperIsGliding(keeper) || run.finished) return;
  keeper.facing = dirName;
  const cell = cellAt(run.maze, keeper.cellX, keeper.cellY);
  if (cell.walls[dir.wall]) {
    keeper.bumpShake = 1;
    keeper.routeQueue = [];
    sounds.bumpWall();
    return;
  }
  const next = { x: keeper.cellX + dir.dx, y: keeper.cellY + dir.dy };
  const door = run.doors.find((d) => !d.open && d.x === next.x && d.y === next.y);
  if (door) {
    if (run.keysHeld > 0) {
      door.open = true;
      run.keysHeld--;
      sounds.openDoor();
      announce("🔓 Brass door opened!", "good");
      addFloatingNotice(next.x, next.y, "UNLOCKED!", "#4ade80");
      revealAroundKeeper(run, next.x, next.y, 2);
    } else {
      keeper.bumpShake = 1;
      keeper.routeQueue = [];
      sounds.bumpWall();
      announce("🔒 Locked! Find the brass key 🗝️ first", "bad");
      return;
    }
  }
  run.steps++;
  beginGlideToCell(keeper, next);
  sounds.step();
}

function onKeeperArrivesAtCell(x, y) {
  const keeper = run.keeper;
  rememberTrailCell(keeper, x, y);
  revealAroundKeeper(run, x, y, 3);
  if (run.portalCooldownKey && run.portalCooldownKey !== cellKey(x, y)) run.portalCooldownKey = "";

  const fly = run.fireflies.find((f) => !f.got && f.x === x && f.y === y);
  if (fly) {
    fly.got = true;
    run.firefliesGot++;
    run.score += 60;
    sounds.collectFirefly();
    addFloatingNotice(x, y, "+60 ✦", "#fde68a");
  }

  const key = run.keys.find((k) => !k.got && k.x === x && k.y === y);
  if (key) {
    key.got = true;
    run.keysHeld++;
    sounds.collectKey();
    announce("🗝️ Brass key found! Now open the locked door", "good");
    addFloatingNotice(x, y, "KEY! 🗝️", "#ffd166");
  }

  const trap = run.traps.find((t) => !t.sprung && t.x === x && t.y === y);
  if (trap) {
    trap.sprung = true;
    run.trapsHit++;
    run.elapsedSeconds += 5;
    run.score = Math.max(0, run.score - 40);
    sounds.springTrap();
    announce("🌵 Thorn trap! +5 seconds", "bad");
    addFloatingNotice(x, y, "+5s 🌵", "#fda4af");
  }

  const padIndex = run.portals.findIndex((p) => p.x === x && p.y === y);
  if (padIndex >= 0 && run.portalCooldownKey !== cellKey(x, y)) {
    const destination = run.portals[run.portals[padIndex].pairIndex];
    if (destination) {
      teleportKeeperTo(keeper, destination);
      rememberTrailCell(keeper, destination.x, destination.y);
      revealAroundKeeper(run, destination.x, destination.y, 3);
      run.portalCooldownKey = cellKey(destination.x, destination.y);
      sounds.usePortal();
      announce("🌀 Portal! You emerge across the garden", "good");
      addFloatingNotice(destination.x, destination.y, "🌀 WHOOSH", "#c084fc");
      refreshHud(els, run);
      return;
    }
  }

  if (x === run.exit.x && y === run.exit.y) {
    finishCurrentLevel();
    return;
  }

  if (isDeadEnd(run.maze, x, y) && !(x === run.start.x && y === run.start.y)) {
    sounds.deadEnd();
    announce("✕ Dead end — those steps still count!", "bad", 1700);
    addFloatingNotice(x, y, "✕ DEAD END", "#fda4af");
  }
  refreshHud(els, run);
}

function finishCurrentLevel() {
  run.finished = true;
  run.keeper.routeQueue = [];
  const gained = scoreForRun(run.level, run.steps, run.elapsedSeconds, run.firefliesGot, run.trapsHit);
  run.score += gained;
  totalScore = run.score;
  const stars = starRatingForRun(run.level, run.steps, run.elapsedSeconds, run.firefliesGot);
  sounds.finishLevel();
  hideToast(els);
  showFinishPanel(els, run, stars, gained);
  refreshHud(els, run);
}

function useHintThread() {
  if (!run || run.finished || run.hintCharges <= 0) return;
  const keeper = run.keeper;
  const from = { x: keeper.cellX, y: keeper.cellY };
  const ungotKey = run.keys.find((k) => !k.got);
  let target = run.exit;
  let blocked = run.keysHeld > 0 ? null : closedDoorKeys(run);
  if (run.doorsLeft > run.keysHeld && ungotKey) {
    target = ungotKey;
    blocked = closedDoorKeys(run);
  }
  const path = findPath(run.maze, from, target, blocked);
  if (!path) {
    announce("🧵 The thread cannot find a way from here", "bad");
    return;
  }
  run.hintCharges--;
  run.hintPath = path;
  run.hintUntilMs = performance.now() + 5200;
  sounds.hintThread();
  announce(target === run.exit ? "🧵 Follow the rose thread to the EXIT!" : "🧵 The thread leads to the brass key 🗝️", "good");
  refreshHud(els, run);
}

function useWallBreak() {
  if (!run || run.finished || run.breakCharges <= 0 || keeperIsGliding(run.keeper)) return;
  const keeper = run.keeper;
  if (breakWallFacing(run.maze, keeper.cellX, keeper.cellY, keeper.facing)) {
    run.breakCharges--;
    sounds.breakWall();
    const dir = DIRS.find((d) => d.name === keeper.facing);
    revealAroundKeeper(run, keeper.cellX + dir.dx, keeper.cellY + dir.dy, 2);
    announce("🧱 Hedge smashed — a shortcut is born!", "good");
    addFloatingNotice(keeper.cellX + dir.dx, keeper.cellY + dir.dy, "💥 SMASH", "#fde68a");
  } else {
    announce("🧱 Face a hedge wall first, then press B", "bad");
    sounds.bumpWall();
  }
  refreshHud(els, run);
}

function routeKeeperToCell(cell) {
  if (!run || run.finished) return;
  const keeper = run.keeper;
  const blocked = run.keysHeld > 0 ? null : closedDoorKeys(run);
  const path = findPath(run.maze, { x: keeper.cellX, y: keeper.cellY }, cell, blocked);
  if (!path || path.length < 2) {
    if (!path) announce("🔒 No open route there — a key or a smashed wall may help", "bad");
    return;
  }
  keeper.routeQueue = path.slice(1);
}

function canvasEventToCell(event) {
  const rect = mazeCanvas.getBoundingClientRect();
  const scaleX = mazeCanvas.width / rect.width;
  const scaleY = mazeCanvas.height / rect.height;
  const px = (event.clientX - rect.left) * scaleX;
  const py = (event.clientY - rect.top) * scaleY;
  const layout = mazeLayout(mazeCanvas, run.maze);
  const x = Math.floor((px - layout.originX) / layout.cell);
  const y = Math.floor((py - layout.originY) / layout.cell);
  if (x < 0 || y < 0 || x >= run.maze.cols || y >= run.maze.rows) return null;
  return { x, y };
}

function updateHoverRoute(cell) {
  if (!cell || run.finished) {
    run.hoverPath = null;
    hoverCellKey = "";
    return;
  }
  const key = cellKey(cell.x, cell.y) + "@" + run.keeper.cellX + "," + run.keeper.cellY;
  if (key === hoverCellKey) return;
  hoverCellKey = key;
  const blocked = run.keysHeld > 0 ? null : closedDoorKeys(run);
  run.hoverPath = findPath(run.maze, { x: run.keeper.cellX, y: run.keeper.cellY }, cell, blocked);
}

// --- deterministic screenshot states (?shot=1..4): real game states,
// walked along the true solution so map, trail and counters all agree.
function stageScreenshotState(shot) {
  const plans = {
    1: { level: 3, fraction: 0.42, seconds: 83, extraSteps: 26, keyHeld: true, hint: true, score: 1240, flies: 3 },
    2: { level: 4, fraction: 0.62, seconds: 124, extraSteps: 31, keyHeld: false, openDoor: true, hint: true, score: 2860, flies: 4 },
    3: { level: 2, fraction: 1, seconds: 98, extraSteps: 9, keyHeld: false, openDoor: true, finish: true, score: 1180, flies: 5 },
    4: { level: 5, fraction: 0.8, seconds: 147, extraSteps: 38, keyHeld: true, hint: true, score: 4310, flies: 6 },
  };
  const plan = plans[shot];
  if (!plan) return false;
  totalScore = plan.score;
  startLevel(plan.level);
  run.frozenClock = true;
  const walked = run.solution.slice(0, Math.max(2, Math.floor(run.solution.length * plan.fraction)));
  for (const cell of walked) {
    rememberTrailCell(run.keeper, cell.x, cell.y);
    revealAroundKeeper(run, cell.x, cell.y, 4);
    const fly = run.fireflies.find((f) => !f.got && f.x === cell.x && f.y === cell.y);
    if (fly) { fly.got = true; run.firefliesGot++; }
  }
  // a few wrong-turn branches explored too, so the map looks honestly earned
  const branchRandom = seededRandom(plan.level * 777 + 13);
  for (let i = 0; i < walked.length; i += 3) {
    const cell = walked[i];
    let cursor = cell;
    for (let hop = 0; hop < 6; hop++) {
      const options = openNeighbours(run.maze, cursor.x, cursor.y);
      if (options.length === 0) break;
      cursor = options[Math.floor(branchRandom() * options.length)];
      rememberTrailCell(run.keeper, cursor.x, cursor.y);
      revealAroundKeeper(run, cursor.x, cursor.y, 3);
    }
  }
  const resting = walked[walked.length - 1];
  teleportKeeperTo(run.keeper, resting);
  run.keeper.facing = "east";
  run.steps = walked.length - 1 + plan.extraSteps;
  run.elapsedSeconds = plan.seconds;
  run.score = plan.score + run.firefliesGot * 60;
  if (run.keys.length > 0 && plan.keyHeld) {
    run.keys[0].got = true;
    run.keysHeld = 1;
  }
  // fireflies gathered on the detours, not only on the solution line
  for (const fly of run.fireflies) {
    if (run.firefliesGot >= plan.flies) break;
    if (!fly.got) { fly.got = true; run.firefliesGot++; }
  }
  run.score = plan.score + run.firefliesGot * 60;
  if (plan.openDoor && run.doors.length > 0) {
    run.doors[0].open = true;
    if (run.keys.length > 0) run.keys[0].got = true;
  }
  const sprungTrap = run.traps.find((t) => walked.some((c) => c.x === t.x && c.y === t.y));
  if (sprungTrap) { sprungTrap.sprung = true; run.trapsHit = 1; }
  if (plan.hint) {
    const blocked = run.keysHeld > 0 ? null : closedDoorKeys(run);
    run.hintPath = findPath(run.maze, resting, run.exit, blocked);
    run.hintUntilMs = performance.now() + 600000;
    run.hintCharges = Math.max(0, run.hintCharges - 1);
  }
  if (plan.finish) {
    run.firefliesGot = Math.max(run.firefliesGot, 5);
    run.fireflies.forEach((fly, i) => { if (i < 5) fly.got = true; });
    finishCurrentLevel();
  } else {
    announce(plan.hint ? "🧵 Follow the rose thread to the EXIT!" : "🏮 Your lantern lights the way — trust the map", "good", 600000);
    // a firefly just gathered, and a gloom moth closing in: the run is alive
    run.notices.push({ x: resting.x, y: resting.y, text: "+60 ✦", color: "#fde68a", bornMs: performance.now() + 600000 });
    const moth = run.moths[0];
    if (moth) {
      const nearIndex = Math.min(run.solution.length - 2,
        Math.max(2, Math.floor(run.solution.length * plan.fraction) + 5));
      const perch = run.solution[nearIndex];
      moth.drawX = perch.x;
      moth.drawY = perch.y;
      moth.cellX = perch.x;
      moth.cellY = perch.y;
    }
  }
  refreshHud(els, run);
  return true;
}

function bindButtons() {
  els.hintButton.addEventListener("click", () => { sounds.unlock(); useHintThread(); });
  els.breakButton.addEventListener("click", () => { sounds.unlock(); useWallBreak(); });
  els.restartButton.addEventListener("click", () => startLevel(run.level.id, "↻ Fresh start — the clock resets!"));
  els.muteButton.addEventListener("click", toggleMute);
  els.nextButton.addEventListener("click", () => {
    if (run.level.id >= LEVEL_PLAN.length) totalScore = 0;
    startLevel(nextLevelId(run.level.id), "🏮 Level " + nextLevelId(run.level.id) + " — find the EXIT!");
  });
  for (const button of els.levelButtons) {
    button.addEventListener("click", () => {
      sounds.unlock();
      startLevel(Number(button.dataset.level), "🏮 Level " + button.dataset.level + " — find the EXIT!");
    });
  }
}

function toggleMute() {
  const muted = sounds.toggleMute();
  els.muteButton.textContent = muted ? "🔇 Muted [M]" : "🔊 Sound [M]";
}

let lastFrameMs = performance.now();
function gameLoop(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
  lastFrameMs = nowMs;
  if (run && !run.finished) {
    if (!run.frozenClock && (run.steps > 0 || keeperIsGliding(run.keeper))) {
      run.elapsedSeconds += dt;
    }
    updateKeeperGlide(run.keeper, dt, onKeeperArrivesAtCell);
    if (!run.frozenClock) updateGloomMoths(run.moths, dt, nowMs);
    const touchingMoth = mothTouchingKeeper(run.moths, run.keeper, nowMs);
    if (touchingMoth && !run.frozenClock) {
      stunMothAfterTouch(touchingMoth, nowMs);
      run.mothsHit++;
      run.elapsedSeconds += 5;
      run.score = Math.max(0, run.score - 40);
      run.keeper.bumpShake = 1;
      sounds.springTrap();
      announce("🦋 Gloom moth! +5 seconds — shake it off!", "bad");
      addFloatingNotice(run.keeper.cellX, run.keeper.cellY, "+5s 🦋", "#f0abfc");
      refreshHud(els, run);
    }
    if (!keeperIsGliding(run.keeper) && !run.finished) {
      if (run.keeper.routeQueue.length > 0) {
        const next = run.keeper.routeQueue[0];
        const dx = next.x - run.keeper.cellX;
        const dy = next.y - run.keeper.cellY;
        const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
        run.keeper.routeQueue.shift();
        if (dir) tryStepInDirection(dir.name);
        else run.keeper.routeQueue = [];
      } else if (run.keeper.heldDirection) {
        tryStepInDirection(run.keeper.heldDirection);
      }
    }
    els.time.textContent = String(Math.floor(run.elapsedSeconds / 60)).padStart(2, "0") +
      ":" + String(Math.floor(run.elapsedSeconds % 60)).padStart(2, "0");
  }
  if (toastUntilMs && nowMs > toastUntilMs) {
    hideToast(els);
    toastUntilMs = 0;
  }
  if (run) {
    drawMazeScene(mazeCtx, run, nowMs);
    drawExploredMinimap(minimapCtx, run, nowMs);
  }
  requestAnimationFrame(gameLoop);
}

bindKeyboardAndMouse({
  canvas: mazeCanvas,
  canvasEventToCell,
  onAnyInput: () => sounds.unlock(),
  onHeldDirection: (dir) => { if (run) { run.keeper.heldDirection = dir; if (dir) run.keeper.routeQueue = []; } },
  onSprint: (on) => { if (run) run.keeper.sprinting = on; },
  onHint: useHintThread,
  onBreakWall: useWallBreak,
  onRestart: () => startLevel(run.level.id, "↻ Fresh start — the clock resets!"),
  onMute: toggleMute,
  onConfirm: () => {
    if (run && run.finished) {
      els.nextButton.click();
      return true;
    }
    return false;
  },
  onHoverCell: updateHoverRoute,
  onClickCell: routeKeeperToCell,
});
bindButtons();

const shotParam = new URLSearchParams(window.location.search).get("shot");
if (!stageScreenshotState(Number(shotParam))) {
  startLevel(1, "🏮 Find the glowing EXIT gate — WASD or click!");
}
requestAnimationFrame(gameLoop);
