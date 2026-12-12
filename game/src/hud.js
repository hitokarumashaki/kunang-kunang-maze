// Heads-up display: the always-visible clock, step counter, score and
// tool charges, plus the finish-screen star rating maths.

export function formatRunClock(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

export function starRatingForRun(level, steps, seconds, firefliesGot) {
  let stars = 1;
  if (steps <= level.parSteps * 1.25 && seconds <= level.parSeconds * 1.4) stars = 2;
  if (steps <= level.parSteps && seconds <= level.parSeconds && firefliesGot >= Math.ceil(level.fireflies / 2)) stars = 3;
  return stars;
}

export function scoreForRun(level, steps, seconds, firefliesGot, trapsHit) {
  const base = 1000;
  const stepBonus = Math.max(0, level.parSteps - steps) * 4;
  const timeBonus = Math.max(0, level.parSeconds - Math.floor(seconds)) * 3;
  return Math.max(50, base + stepBonus + timeBonus + firefliesGot * 60 - trapsHit * 40);
}

export function grabHudElements() {
  const byId = (id) => document.getElementById(id);
  return {
    time: byId("hud-time"),
    steps: byId("hud-steps"),
    level: byId("hud-level"),
    levelName: byId("hud-level-name"),
    score: byId("hud-score"),
    fireflies: byId("hud-fireflies"),
    keys: byId("hud-keys"),
    lesson: byId("level-lesson"),
    par: byId("level-par"),
    toast: byId("toast"),
    hintButton: byId("tool-hint"),
    breakButton: byId("tool-break"),
    muteButton: byId("tool-mute"),
    restartButton: byId("tool-restart"),
    explored: byId("hud-explored"),
    finishPanel: byId("finish-panel"),
    finishTitle: byId("finish-title"),
    finishStars: byId("finish-stars"),
    finishStats: byId("finish-stats"),
    nextButton: byId("finish-next"),
    levelButtons: Array.from(document.querySelectorAll("[data-level]")),
  };
}

export function refreshHud(els, run) {
  els.time.textContent = formatRunClock(run.elapsedSeconds);
  els.steps.textContent = String(run.steps);
  els.level.textContent = "LEVEL " + run.level.id + " / 5";
  els.levelName.textContent = run.level.name;
  els.score.textContent = String(run.score);
  els.fireflies.textContent = run.firefliesGot + " / " + run.level.fireflies;
  els.keys.textContent = run.keysHeld + " held · " + run.doorsLeft + " door" + (run.doorsLeft === 1 ? "" : "s") + " left";
  els.explored.textContent = run.exploredPercent + "% mapped";
  els.lesson.textContent = run.level.lesson;
  els.par.textContent = "⭐ Par: " + run.level.parSteps + " steps · " +
    formatRunClock(run.level.parSeconds) + " — beat it with fireflies for 3 stars";
  els.hintButton.textContent = "🧵 Hint thread ×" + run.hintCharges + "  [H]";
  els.breakButton.textContent = "🧱 Break wall ×" + run.breakCharges + "  [B]";
  els.hintButton.disabled = run.hintCharges <= 0;
  els.breakButton.disabled = run.breakCharges <= 0;
  for (const button of els.levelButtons) {
    button.classList.toggle("active-level", Number(button.dataset.level) === run.level.id);
  }
}

export function showToast(els, message, toneClass) {
  els.toast.textContent = message;
  els.toast.className = "toast show " + (toneClass || "");
}

export function hideToast(els) {
  els.toast.className = "toast";
}

export function showFinishPanel(els, run, stars, gainedScore) {
  els.finishTitle.textContent = run.level.id >= 5 ? "🌟 The Grand Maze is lit!" : "🏮 Level " + run.level.id + " complete!";
  els.finishStars.textContent = "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars);
  els.finishStats.innerHTML =
    "Time <b>" + formatRunClock(run.elapsedSeconds) + "</b> · Steps <b>" + run.steps + "</b> (par " + run.level.parSteps + ")<br>" +
    "Fireflies <b>" + run.firefliesGot + "/" + run.level.fireflies + "</b> · Thorns hit <b>" + run.trapsHit + "</b><br>" +
    "Score <b>+" + gainedScore + "</b> · Total <b>" + run.score + "</b>";
  els.nextButton.textContent = run.level.id >= 5 ? "Play again from Level 1 ▶" : "Next level ▶";
  els.finishPanel.classList.add("show");
}

export function hideFinishPanel(els) {
  els.finishPanel.classList.remove("show");
}
