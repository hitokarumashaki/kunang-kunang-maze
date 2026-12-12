// The explorer's map: dark parchment that fills in cell by cell as the
// keeper walks, with her dot, found keys, portals and the exit once seen.

import { cellKey } from "./maze-generator.js";

export function drawExploredMinimap(ctx, run, nowMs) {
  const { maze, explored, keeper, exit } = run;
  const pad = 10;
  const cell = Math.min((ctx.canvas.width - pad * 2) / maze.cols, (ctx.canvas.height - pad * 2 - 22) / maze.rows);
  const originX = (ctx.canvas.width - cell * maze.cols) / 2;
  const originY = 26 + (ctx.canvas.height - 26 - cell * maze.rows) / 2;

  ctx.fillStyle = "#07181d";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = "#fde68a";
  ctx.font = "800 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("🗺️ MAP — fills as you explore", 12, 14);
  ctx.textAlign = "right";
  ctx.fillStyle = "#7dd3fc";
  ctx.fillText(run.exploredPercent + "%", ctx.canvas.width - 12, 14);

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = originX + x * cell;
      const py = originY + y * cell;
      if (!explored.has(cellKey(x, y))) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#0d2229" : "#0b1e24";
        ctx.fillRect(px, py, cell, cell);
        continue;
      }
      ctx.fillStyle = "#ecd9a0";
      ctx.fillRect(px, py, cell, cell);
      const mazeCell = maze.cells[y * maze.cols + x];
      ctx.strokeStyle = "#37503c";
      ctx.lineWidth = Math.max(1.4, cell * 0.22);
      ctx.beginPath();
      if (mazeCell.walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (mazeCell.walls[1]) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      if (mazeCell.walls[2]) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (mazeCell.walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      ctx.stroke();
    }
  }

  const dot = (x, y, color, radiusScale) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(originX + (x + 0.5) * cell, originY + (y + 0.5) * cell, Math.max(2.5, cell * radiusScale), 0, Math.PI * 2);
    ctx.fill();
  };

  // breadcrumb trail and the rose thread, so the map tells the run's story
  for (const step of run.keeper.trail) dot(step.x, step.y, "rgba(180, 83, 9, 0.55)", 0.16);
  if (run.hintPath && run.hintUntilMs > nowMs) {
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = Math.max(2, cell * 0.24);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    run.hintPath.forEach((c, i) => {
      const px = originX + (c.x + 0.5) * cell;
      const py = originY + (c.y + 0.5) * cell;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  if (explored.has(cellKey(run.start.x, run.start.y))) dot(run.start.x, run.start.y, "#38bdf8", 0.3);
  for (const key of run.keys) {
    if (!key.got && explored.has(cellKey(key.x, key.y))) dot(key.x, key.y, "#f59e0b", 0.34);
  }
  for (const padCell of run.portals) {
    if (explored.has(cellKey(padCell.x, padCell.y))) dot(padCell.x, padCell.y, "#c084fc", 0.32);
  }
  if (explored.has(cellKey(exit.x, exit.y))) {
    dot(exit.x, exit.y, "#ffd166", 0.42);
    ctx.fillStyle = "#5b3405";
    ctx.font = "900 " + Math.max(8, cell * 0.55) + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", originX + (exit.x + 0.5) * cell, originY + (exit.y + 0.5) * cell);
  }

  for (const moth of run.moths || []) {
    if (explored.has(cellKey(moth.cellX, moth.cellY))) dot(moth.drawX, moth.drawY, "#a855f7", 0.36);
  }
  const pulse = 0.34 + 0.1 * Math.sin(nowMs / 220);
  ctx.save();
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 10;
  dot(keeper.drawX, keeper.drawY, "#0ea5e9", pulse);
  ctx.restore();
  ctx.strokeStyle = "#e0f2fe";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(originX + (keeper.drawX + 0.5) * cell, originY + (keeper.drawY + 0.5) * cell, Math.max(4, cell * 0.42), 0, Math.PI * 2);
  ctx.stroke();
}
