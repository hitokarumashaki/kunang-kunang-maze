// Gloom moths: slow patrol guardians that haunt the deep gardens. Each
// one drifts back and forth along a stretch of the true route, so the
// obvious corridor is never quite safe; a touch steals time and score.

export function createGloomMoths(solution, count) {
  const moths = [];
  if (!solution || solution.length < 12) return moths;
  for (let i = 0; i < count; i++) {
    const center = Math.floor(solution.length * (count === 1 ? 0.55 : 0.34 + i * 0.34));
    const span = Math.max(6, Math.floor(solution.length * 0.16));
    const from = Math.max(2, center - span);
    const to = Math.min(solution.length - 3, center + span);
    moths.push({
      route: solution.slice(from, to + 1),
      legIndex: Math.floor((to - from) / 2),
      legT: 0,
      direction: 1,
      speed: 1.15 + i * 0.25,
      drawX: solution[center].x,
      drawY: solution[center].y,
      cellX: solution[center].x,
      cellY: solution[center].y,
      stunUntilMs: 0,
      wingSeed: i * 2.7 + 1.3,
    });
  }
  return moths;
}

export function updateGloomMoths(moths, dtSeconds, nowMs) {
  for (const moth of moths) {
    if (nowMs < moth.stunUntilMs || moth.route.length < 2) continue;
    moth.legT += dtSeconds * moth.speed;
    while (moth.legT >= 1) {
      moth.legT -= 1;
      moth.legIndex += moth.direction;
      if (moth.legIndex >= moth.route.length - 1) {
        moth.legIndex = moth.route.length - 1;
        moth.direction = -1;
      } else if (moth.legIndex <= 0) {
        moth.legIndex = 0;
        moth.direction = 1;
      }
    }
    const here = moth.route[moth.legIndex];
    const next = moth.route[moth.legIndex + moth.direction] || here;
    moth.drawX = here.x + (next.x - here.x) * moth.legT;
    moth.drawY = here.y + (next.y - here.y) * moth.legT;
    moth.cellX = Math.round(moth.drawX);
    moth.cellY = Math.round(moth.drawY);
  }
}

export function mothTouchingKeeper(moths, keeper, nowMs) {
  for (const moth of moths) {
    if (nowMs < moth.stunUntilMs) continue;
    const dx = moth.drawX - keeper.drawX;
    const dy = moth.drawY - keeper.drawY;
    if (dx * dx + dy * dy < 0.3) return moth;
  }
  return null;
}

export function stunMothAfterTouch(moth, nowMs) {
  // The moth bursts into gloom and reforms at the far end of its patrol,
  // so one touch can never chain into a second one.
  moth.stunUntilMs = nowMs + 2600;
  moth.legIndex = moth.direction > 0 ? 0 : moth.route.length - 1;
  moth.legT = 0;
  const home = moth.route[moth.legIndex];
  moth.drawX = home.x;
  moth.drawY = home.y;
  moth.cellX = home.x;
  moth.cellY = home.y;
}
