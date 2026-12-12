// Drawing the night garden: stone-and-hedge walls, a glowing EXIT gate,
// brass keys and doors, thorn traps, violet portals, fireflies, the hint
// thread, the lantern keeper, and lantern darkness on the deep levels.

export function mazeLayout(canvas, maze) {
  const pad = 14;
  const cell = Math.min((canvas.width - pad * 2) / maze.cols, (canvas.height - pad * 2) / maze.rows);
  const width = cell * maze.cols;
  const height = cell * maze.rows;
  return {
    cell,
    originX: (canvas.width - width) / 2,
    originY: (canvas.height - height) / 2,
    width,
    height,
  };
}

export function cellCenterPx(layout, x, y) {
  return {
    px: layout.originX + (x + 0.5) * layout.cell,
    py: layout.originY + (y + 0.5) * layout.cell,
  };
}

function drawGardenFloor(ctx, layout, maze) {
  ctx.fillStyle = "#0b2027";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = layout.originX + x * layout.cell;
      const py = layout.originY + y * layout.cell;
      ctx.fillStyle = (x + y) % 2 === 0 ? "#14333a" : "#123038";
      ctx.fillRect(px, py, layout.cell, layout.cell);
    }
  }
  // soft moss speckles, fixed per cell so the floor never shimmers
  ctx.fillStyle = "rgba(120, 220, 170, 0.10)";
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const n = ((x * 37 + y * 91) % 5);
      if (n > 1) continue;
      const px = layout.originX + (x + 0.25 + n * 0.3) * layout.cell;
      const py = layout.originY + (y + 0.7 - n * 0.25) * layout.cell;
      ctx.beginPath();
      ctx.arc(px, py, layout.cell * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBreadcrumbTrail(ctx, layout, trail) {
  ctx.fillStyle = "rgba(255, 214, 120, 0.5)";
  const seen = new Set();
  for (const step of trail) {
    const key = step.x + "," + step.y;
    if (seen.has(key)) continue;
    seen.add(key);
    const { px, py } = cellCenterPx(layout, step.x, step.y);
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2, layout.cell * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWallsAsHedges(ctx, layout, maze) {
  const thick = Math.max(5, layout.cell * 0.22);
  ctx.lineCap = "round";
  for (const pass of [
    { color: "#1d4a35", width: thick + 3 },
    { color: "#2c6e4a", width: thick },
    { color: "#3f9e68", width: Math.max(2, thick * 0.38) },
  ]) {
    ctx.strokeStyle = pass.color;
    ctx.lineWidth = pass.width;
    ctx.beginPath();
    for (const cell of maze.cells) {
      const x0 = layout.originX + cell.x * layout.cell;
      const y0 = layout.originY + cell.y * layout.cell;
      const x1 = x0 + layout.cell;
      const y1 = y0 + layout.cell;
      if (cell.walls[0]) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); }
      if (cell.walls[3]) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); }
      if (cell.x === maze.cols - 1 && cell.walls[1]) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
      if (cell.y === maze.rows - 1 && cell.walls[2]) { ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); }
    }
    ctx.stroke();
  }
}

function drawStartMarker(ctx, layout, start) {
  const { px, py } = cellCenterPx(layout, start.x, start.y);
  ctx.fillStyle = "rgba(125, 211, 252, 0.25)";
  ctx.beginPath();
  ctx.arc(px, py, layout.cell * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#bae6fd";
  ctx.font = "bold " + Math.max(9, layout.cell * 0.3) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const labelShift = start.x === 0 ? layout.cell * 0.22 : 0;
  ctx.fillText("START", px + labelShift, py + layout.cell * 0.02);
}

export function drawExitGate(ctx, layout, exit, nowMs) {
  const { px, py } = cellCenterPx(layout, exit.x, exit.y);
  const pulse = 0.5 + 0.5 * Math.sin(nowMs / 280);
  const glow = ctx.createRadialGradient(px, py, 2, px, py, layout.cell * (1.5 + pulse * 0.5));
  glow.addColorStop(0, "rgba(255, 209, 102, 0.85)");
  glow.addColorStop(0.45, "rgba(255, 170, 60, 0.35)");
  glow.addColorStop(1, "rgba(255, 170, 60, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(px - layout.cell * 2, py - layout.cell * 2, layout.cell * 4, layout.cell * 4);
  const w = layout.cell * 1.18;
  const h = layout.cell * 0.92;
  ctx.fillStyle = "#7c4a12";
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(px - w / 2, py - h / 2, w, h, layout.cell * 0.3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.roundRect(px - w * 0.44, py - h * 0.34, w * 0.88, h * 0.68, layout.cell * 0.22);
  ctx.fill();
  ctx.fillStyle = "#5b3405";
  ctx.font = "900 " + Math.max(11, layout.cell * 0.4) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", px, py);
  ctx.font = Math.max(13, layout.cell * 0.5) + "px system-ui, sans-serif";
  ctx.fillText("🚪", px, py - h * 0.78);
}

function drawBrassKey(ctx, layout, key, nowMs) {
  const { px, py } = cellCenterPx(layout, key.x, key.y);
  const bob = Math.sin(nowMs / 320 + key.x) * layout.cell * 0.06;
  ctx.save();
  ctx.shadowColor = "#ffd166";
  ctx.shadowBlur = 14;
  ctx.font = Math.max(16, layout.cell * 0.72) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🗝️", px, py + bob);
  ctx.restore();
}

function drawBrassDoor(ctx, layout, door) {
  const { px, py } = cellCenterPx(layout, door.x, door.y);
  const s = layout.cell * 0.92;
  ctx.fillStyle = "#8a5a16";
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(px - s / 2, py - s / 2, s, s, 6);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(60, 36, 4, 0.8)";
  ctx.lineWidth = 2;
  for (const off of [-0.22, 0, 0.22]) {
    ctx.beginPath();
    ctx.moveTo(px + off * s, py - s / 2 + 3);
    ctx.lineTo(px + off * s, py + s / 2 - 3);
    ctx.stroke();
  }
  ctx.font = Math.max(14, layout.cell * 0.55) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🔒", px, py);
}

function drawThornTrap(ctx, layout, trap, sprung) {
  const { px, py } = cellCenterPx(layout, trap.x, trap.y);
  ctx.fillStyle = sprung ? "rgba(120, 40, 40, 0.55)" : "rgba(190, 60, 60, 0.35)";
  ctx.beginPath();
  ctx.arc(px, py, layout.cell * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = sprung ? "#7f1d1d" : "#ef4444";
  ctx.lineWidth = Math.max(2, layout.cell * 0.07);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(angle) * layout.cell * 0.38, py + Math.sin(angle) * layout.cell * 0.38);
    ctx.stroke();
  }
  ctx.font = Math.max(11, layout.cell * 0.42) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🌵", px, py);
}

function drawPortalPad(ctx, layout, pad, nowMs) {
  const { px, py } = cellCenterPx(layout, pad.x, pad.y);
  const spin = nowMs / 500;
  ctx.save();
  ctx.shadowColor = "#c084fc";
  ctx.shadowBlur = 16;
  ctx.strokeStyle = "#c084fc";
  ctx.lineWidth = Math.max(3, layout.cell * 0.1);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(px, py, layout.cell * (0.16 + i * 0.12), spin + i * 2.1, spin + i * 2.1 + 4.2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.font = Math.max(12, layout.cell * 0.44) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🌀", px, py);
}

function drawFireflies(ctx, layout, fireflies, nowMs) {
  for (const fly of fireflies) {
    if (fly.got) continue;
    const { px, py } = cellCenterPx(layout, fly.x, fly.y);
    const twinkle = 0.65 + 0.35 * Math.sin(nowMs / 240 + fly.x * 3 + fly.y * 7);
    ctx.save();
    ctx.shadowColor = "#fde68a";
    ctx.shadowBlur = 16 * twinkle;
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3, layout.cell * 0.14 * twinkle), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = Math.max(10, layout.cell * 0.34) + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦", px, py - layout.cell * 0.24);
  }
}

export function drawHintThread(ctx, layout, path, nowMs) {
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.strokeStyle = "#fda4af";
  ctx.lineWidth = Math.max(3, layout.cell * 0.13);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([layout.cell * 0.34, layout.cell * 0.22]);
  ctx.lineDashOffset = -nowMs / 40;
  ctx.shadowColor = "#fb7185";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  path.forEach((cell, i) => {
    const { px, py } = cellCenterPx(layout, cell.x, cell.y);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();
}

function drawHoverRoutePreview(ctx, layout, path) {
  if (!path || path.length < 2) return;
  ctx.fillStyle = "rgba(125, 211, 252, 0.75)";
  for (const cell of path.slice(1)) {
    const { px, py } = cellCenterPx(layout, cell.x, cell.y);
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2.5, layout.cell * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLanternKeeper(ctx, layout, keeper, nowMs) {
  const shake = keeper.bumpShake > 0 ? Math.sin(nowMs / 24) * keeper.bumpShake * 4 : 0;
  const { px, py } = cellCenterPx(layout, keeper.drawX, keeper.drawY);
  const x = px + shake;
  const bob = Math.sin(nowMs / 210) * layout.cell * 0.035;
  const glow = ctx.createRadialGradient(x, py, 2, x, py, layout.cell * 1.7);
  glow.addColorStop(0, "rgba(255, 224, 138, 0.55)");
  glow.addColorStop(1, "rgba(255, 224, 138, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - layout.cell * 2, py - layout.cell * 2, layout.cell * 4, layout.cell * 4);
  // cloak
  ctx.fillStyle = "#0ea5e9";
  ctx.strokeStyle = "#082f49";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, py + bob + layout.cell * 0.08, layout.cell * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // face
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(x, py + bob - layout.cell * 0.08, layout.cell * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // eyes look toward facing
  const look = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] }[keeper.facing] || [1, 0];
  ctx.fillStyle = "#1f2937";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      x + side * layout.cell * 0.08 + look[0] * layout.cell * 0.05,
      py + bob - layout.cell * 0.1 + look[1] * layout.cell * 0.05,
      Math.max(1.8, layout.cell * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
  // straw hat
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(x, py + bob - layout.cell * 0.26, layout.cell * 0.34, layout.cell * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // held lantern
  const lx = x + look[0] * layout.cell * 0.42 + (look[1] !== 0 ? layout.cell * 0.3 : 0);
  const ly = py + bob + layout.cell * 0.16 + look[1] * layout.cell * 0.2;
  ctx.save();
  ctx.shadowColor = "#fbbf24";
  ctx.shadowBlur = 18;
  ctx.font = Math.max(15, layout.cell * 0.6) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🏮", lx, ly);
  ctx.restore();
}

function drawLanternDarkness(ctx, layout, keeper, radiusCells) {
  if (!radiusCells) return;
  const { px, py } = cellCenterPx(layout, keeper.drawX, keeper.drawY);
  const radius = radiusCells * layout.cell;
  const shade = ctx.createRadialGradient(px, py, radius * 0.45, px, py, radius);
  shade.addColorStop(0, "rgba(2, 6, 16, 0)");
  shade.addColorStop(0.75, "rgba(2, 6, 16, 0.55)");
  shade.addColorStop(1, "rgba(2, 6, 16, 0.94)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // the exit gate still glimmers through the dark so it stays worth finding
  ctx.fillStyle = "rgba(255, 209, 102, 0.9)";
  ctx.font = "900 " + Math.max(11, layout.cell * 0.34) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
}

function drawFloatingNotices(ctx, layout, notices, nowMs) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const notice of notices) {
    const age = (nowMs - notice.bornMs) / 1400;
    if (age > 1) continue;
    const { px, py } = cellCenterPx(layout, notice.x, notice.y);
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = notice.color;
    ctx.font = "900 " + Math.max(14, layout.cell * 0.5) + "px system-ui, sans-serif";
    ctx.fillText(notice.text, px, py - layout.cell * (0.5 + age * 0.8));
    ctx.restore();
  }
}

export function drawMazeScene(ctx, run, nowMs) {
  const layout = mazeLayout(ctx.canvas, run.maze);
  drawGardenFloor(ctx, layout, run.maze);
  drawBreadcrumbTrail(ctx, layout, run.keeper.trail);
  drawHoverRoutePreview(ctx, layout, run.hoverPath);
  for (const pad of run.portals) drawPortalPad(ctx, layout, pad, nowMs);
  for (const trap of run.traps) drawThornTrap(ctx, layout, trap, trap.sprung);
  drawFireflies(ctx, layout, run.fireflies, nowMs);
  drawWallsAsHedges(ctx, layout, run.maze);
  // markers that must never hide under a hedge: start, doors, keys, exit
  drawStartMarker(ctx, layout, run.start);
  for (const door of run.doors) if (!door.open) drawBrassDoor(ctx, layout, door);
  for (const key of run.keys) if (!key.got) drawBrassKey(ctx, layout, key, nowMs);
  drawExitGate(ctx, layout, run.exit, nowMs);
  drawLanternKeeper(ctx, layout, keeperOr(run), nowMs);
  drawLanternDarkness(ctx, layout, run.keeper, run.level.darkness);
  // the rose thread glows through the dark: that is what it is for
  if (run.hintUntilMs > nowMs) drawHintThread(ctx, layout, run.hintPath, nowMs);
  if (!run.level.darkness) drawExitGate(ctx, layout, run.exit, nowMs);
  if (run.level.darkness) {
    const { px, py } = cellCenterPx(layout, run.exit.x, run.exit.y);
    ctx.fillStyle = "rgba(255, 209, 102, 0.95)";
    ctx.font = "900 " + Math.max(11, layout.cell * 0.34) + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦ EXIT", px, py);
  }
  drawFloatingNotices(ctx, layout, run.notices, nowMs);
  return layout;
}

function keeperOr(run) {
  return run.keeper;
}
