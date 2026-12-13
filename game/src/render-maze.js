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
  ctx.fillStyle = "#0e2a33";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = layout.originX + x * layout.cell;
      const py = layout.originY + y * layout.cell;
      ctx.fillStyle = (x + y) % 2 === 0 ? "#1e505e" : "#1a4653";
      ctx.fillRect(px, py, layout.cell, layout.cell);
    }
  }
  // soft moss speckles, fixed per cell so the floor never shimmers
  ctx.fillStyle = "rgba(140, 240, 190, 0.13)";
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
  // tiny night flowers dotted through the corridors, fixed per cell
  const petalColors = ["#f9a8d4", "#c4b5fd", "#fde68a", "#7dd3fc"];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const n = (x * 53 + y * 29) % 11;
      if (n > 1) continue;
      const px = layout.originX + (x + 0.22 + n * 0.45) * layout.cell;
      const py = layout.originY + (y + 0.78 - n * 0.4) * layout.cell;
      ctx.fillStyle = petalColors[(x + y * 3) % petalColors.length];
      for (let p = 0; p < 4; p++) {
        const a = (p / 4) * Math.PI * 2 + 0.6;
        ctx.beginPath();
        ctx.arc(px + Math.cos(a) * layout.cell * 0.055, py + Math.sin(a) * layout.cell * 0.055,
          layout.cell * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#fff7d6";
      ctx.beginPath();
      ctx.arc(px, py, layout.cell * 0.04, 0, Math.PI * 2);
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
  const thick = Math.max(5.5, layout.cell * 0.27);
  ctx.lineCap = "round";
  for (const pass of [
    { color: "#256b47", width: thick + 3 },
    { color: "#35915f", width: thick },
    { color: "#5cc984", width: Math.max(2.4, thick * 0.42) },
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
  // leaf clusters studding the hedges so the walls read as garden, not lines
  ctx.fillStyle = "rgba(134, 239, 172, 0.5)";
  for (const cell of maze.cells) {
    const x0 = layout.originX + cell.x * layout.cell;
    const y0 = layout.originY + cell.y * layout.cell;
    const spots = [];
    if (cell.walls[0]) spots.push([x0 + layout.cell * 0.5, y0]);
    if (cell.walls[3]) spots.push([x0, y0 + layout.cell * 0.5]);
    for (const [sx, sy] of spots) {
      const n = (cell.x * 31 + cell.y * 17) % 3;
      ctx.beginPath();
      ctx.arc(sx + (n - 1) * layout.cell * 0.14, sy + (1 - n) * layout.cell * 0.1,
        Math.max(2, layout.cell * 0.075), 0, Math.PI * 2);
      ctx.fill();
    }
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
  const center = cellCenterPx(layout, exit.x, exit.y);
  const px = Math.min(ctx.canvas.width - layout.cell * 0.85, Math.max(layout.cell * 0.85, center.px));
  const py = Math.min(ctx.canvas.height - layout.cell * 0.68, Math.max(layout.cell * 0.68, center.py));
  const pulse = 0.5 + 0.5 * Math.sin(nowMs / 280);
  const glow = ctx.createRadialGradient(px, py, 2, px, py, layout.cell * (1.5 + pulse * 0.5));
  glow.addColorStop(0, "rgba(255, 209, 102, 0.85)");
  glow.addColorStop(0.45, "rgba(255, 170, 60, 0.35)");
  glow.addColorStop(1, "rgba(255, 170, 60, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(px - layout.cell * 2, py - layout.cell * 2, layout.cell * 4, layout.cell * 4);
  // slow light rays turning behind the gate: the goal advertises itself
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(nowMs / 2600);
  ctx.fillStyle = "rgba(255, 209, 102, 0.13)";
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(layout.cell * 1.9, -layout.cell * 0.16);
    ctx.lineTo(layout.cell * 1.9, layout.cell * 0.16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const w = layout.cell * 1.68;
  const h = layout.cell * 1.24;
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
  ctx.font = "900 " + Math.max(14, layout.cell * 0.58) + "px system-ui, sans-serif";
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
    const hover = Math.sin(nowMs / 300 + fly.x * 5 + fly.y * 3) * layout.cell * 0.07;
    ctx.save();
    ctx.shadowColor = "#fde68a";
    ctx.shadowBlur = 20 * twinkle;
    // translucent wings either side of a fat glowing body
    ctx.fillStyle = "rgba(224, 242, 254, 0.75)";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(px + side * layout.cell * 0.17, py + hover - layout.cell * 0.1,
        layout.cell * 0.16, layout.cell * 0.07, side * -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(px, py + hover, Math.max(3.5, layout.cell * 0.17 * twinkle), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fffbeb";
    ctx.beginPath();
    ctx.arc(px, py + hover, Math.max(2, layout.cell * 0.08), 0, Math.PI * 2);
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
  const center = cellCenterPx(layout, keeper.drawX, keeper.drawY);
  const px = Math.min(ctx.canvas.width - layout.cell * 0.66, Math.max(layout.cell * 0.66, center.px));
  const py = Math.min(ctx.canvas.height - layout.cell * 0.66, Math.max(layout.cell * 0.66, center.py));
  const x = px + shake;
  const bob = Math.sin(nowMs / 210) * layout.cell * 0.035;
  const glow = ctx.createRadialGradient(x, py, 2, x, py, layout.cell * 2.0);
  glow.addColorStop(0, "rgba(255, 224, 138, 0.55)");
  glow.addColorStop(1, "rgba(255, 224, 138, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - layout.cell * 2, py - layout.cell * 2, layout.cell * 4, layout.cell * 4);
  // rescued fireflies orbit the keeper, one sparkle per friend aboard
  for (let i = 0; i < 3; i++) {
    const a = nowMs / 620 + (i / 3) * Math.PI * 2;
    const sx = x + Math.cos(a) * layout.cell * 0.62;
    const sy = py + bob + Math.sin(a) * layout.cell * 0.3 - layout.cell * 0.12;
    ctx.save();
    ctx.shadowColor = "#fde68a";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(2.5, layout.cell * 0.085), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // cloak
  ctx.fillStyle = "#0ea5e9";
  ctx.strokeStyle = "#082f49";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, py + bob + layout.cell * 0.12, layout.cell * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // rose scarf trailing behind the facing direction
  const lookEarly = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] }[keeper.facing] || [1, 0];
  ctx.strokeStyle = "#fb7185";
  ctx.lineWidth = Math.max(3, layout.cell * 0.13);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - lookEarly[0] * layout.cell * 0.2, py + bob + layout.cell * 0.02);
  ctx.quadraticCurveTo(
    x - lookEarly[0] * layout.cell * 0.62, py + bob + Math.sin(nowMs / 180) * layout.cell * 0.12,
    x - lookEarly[0] * layout.cell * 0.85, py + bob + layout.cell * 0.3);
  ctx.stroke();
  // face
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(x, py + bob - layout.cell * 0.12, layout.cell * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // rosy cheeks
  ctx.fillStyle = "rgba(251, 113, 133, 0.55)";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * layout.cell * 0.16, py + bob - layout.cell * 0.02, layout.cell * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  // eyes look toward facing
  const look = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] }[keeper.facing] || [1, 0];
  ctx.fillStyle = "#1f2937";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      x + side * layout.cell * 0.1 + look[0] * layout.cell * 0.06,
      py + bob - layout.cell * 0.12 + look[1] * layout.cell * 0.06,
      Math.max(2.2, layout.cell * 0.058), 0, Math.PI * 2);
    ctx.fill();
  }
  // straw hat
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(x, py + bob - layout.cell * 0.4, layout.cell * 0.54, layout.cell * 0.19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // held lantern
  const lx = x + look[0] * layout.cell * 0.42 + (look[1] !== 0 ? layout.cell * 0.3 : 0);
  const ly = py + bob + layout.cell * 0.16 + look[1] * layout.cell * 0.2;
  ctx.save();
  ctx.shadowColor = "#fbbf24";
  ctx.shadowBlur = 18;
  ctx.font = Math.max(20, layout.cell * 0.92) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🏮", lx, ly);
  ctx.restore();
}

export function drawGloomMoth(ctx, layout, moth, nowMs) {
  const { px, py } = cellCenterPx(layout, moth.drawX, moth.drawY);
  const stunned = nowMs < moth.stunUntilMs;
  const flap = Math.sin(nowMs / 90 + moth.wingSeed) * 0.55;
  const hover = Math.sin(nowMs / 260 + moth.wingSeed) * layout.cell * 0.06;
  ctx.save();
  if (stunned) ctx.globalAlpha = 0.35;
  ctx.shadowColor = "#a855f7";
  ctx.shadowBlur = 18;
  // broad violet wings, flapping
  for (const side of [-1, 1]) {
    ctx.fillStyle = "rgba(168, 85, 247, 0.82)";
    ctx.strokeStyle = "#581c87";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px + side * layout.cell * 0.34, py + hover - layout.cell * 0.1,
      layout.cell * 0.43, layout.cell * (0.23 - Math.abs(flap) * 0.09), side * flap, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(240, 171, 252, 0.8)";
    ctx.beginPath();
    ctx.arc(px + side * layout.cell * 0.42, py + hover - layout.cell * 0.14,
      layout.cell * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  // fuzzy body and glowing eyes
  ctx.fillStyle = "#3b0764";
  ctx.beginPath();
  ctx.ellipse(px, py + hover, layout.cell * 0.2, layout.cell * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f0abfc";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(px + side * layout.cell * 0.09, py + hover - layout.cell * 0.12,
      Math.max(2.4, layout.cell * 0.065), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawExploredMemory(ctx, layout, run) {
  // corridors already walked stay faintly lit in the keeper's memory,
  // so the dark level still shows a maze filling in as she explores
  ctx.fillStyle = "rgba(217, 197, 143, 0.18)";
  for (const key of run.explored) {
    const [cx, cy] = key.split(",").map(Number);
    ctx.fillRect(layout.originX + cx * layout.cell, layout.originY + cy * layout.cell,
      layout.cell, layout.cell);
  }
}

function drawLanternDarkness(ctx, layout, keeper, radiusCells) {
  if (!radiusCells) return;
  const { px, py } = cellCenterPx(layout, keeper.drawX, keeper.drawY);
  const radius = radiusCells * layout.cell;
  const shade = ctx.createRadialGradient(px, py, radius * 0.55, px, py, radius);
  shade.addColorStop(0, "rgba(2, 6, 16, 0)");
  shade.addColorStop(0.7, "rgba(2, 6, 16, 0.2)");
  shade.addColorStop(1, "rgba(2, 6, 16, 0.5)");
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
    const age = Math.max(0, (nowMs - notice.bornMs) / 1400);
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
  for (const moth of run.moths || []) drawGloomMoth(ctx, layout, moth, nowMs);
  drawLanternKeeper(ctx, layout, run.keeper, nowMs);
  drawLanternDarkness(ctx, layout, run.keeper, run.level.darkness);
  if (run.level.darkness) {
    // everything that glows stays findable through the dark: the EXIT
    // beacon, fireflies, keys, portals and the moths' violet wings
    drawExploredMemory(ctx, layout, run);
    // hedge tops catch the moonlight: the whole maze stays readable
    // through the dark, only dimmer than inside the lantern glow
    ctx.save();
    ctx.globalAlpha = 0.5;
    drawWallsAsHedges(ctx, layout, run.maze);
    ctx.restore();
    for (const pad of run.portals) drawPortalPad(ctx, layout, pad, nowMs);
    drawFireflies(ctx, layout, run.fireflies, nowMs);
    for (const key of run.keys) if (!key.got) drawBrassKey(ctx, layout, key, nowMs);
    for (const moth of run.moths || []) drawGloomMoth(ctx, layout, moth, nowMs);
    drawExitGate(ctx, layout, run.exit, nowMs);
    drawLanternKeeper(ctx, layout, run.keeper, nowMs);
  }
  // the rose thread glows through the dark: that is what it is for
  if (run.hintUntilMs > nowMs) drawHintThread(ctx, layout, run.hintPath, nowMs);
  if (!run.level.darkness) drawExitGate(ctx, layout, run.exit, nowMs);
  drawFloatingNotices(ctx, layout, run.notices, nowMs);
  return layout;
}

