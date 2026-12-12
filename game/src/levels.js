// The five gardens of the Lantern Labyrinth: each one grows, and each adds
// exactly one new idea so a wrong turn always has a reason to hurt.

export const LEVEL_PLAN = [
  {
    id: 1, name: "Firefly Garden", cols: 15, rows: 11, seed: 12071,
    keys: 0, traps: 0, teleports: 0, fireflies: 5, darkness: 0, moths: 0,
    hintCharges: 3, breakCharges: 1, parSteps: 58, parSeconds: 72,
    lesson: "Follow the fireflies. Reach the glowing EXIT gate.",
  },
  {
    id: 2, name: "Brass Key Hedge", cols: 19, rows: 13, seed: 24517,
    keys: 1, traps: 0, teleports: 0, fireflies: 6, darkness: 0, moths: 0,
    hintCharges: 3, breakCharges: 1, parSteps: 84, parSeconds: 102,
    lesson: "The brass door blocks the way out. Find its key first.",
  },
  {
    id: 3, name: "Thorn and Portal", cols: 23, rows: 15, seed: 39113,
    keys: 1, traps: 7, teleports: 1, fireflies: 8, darkness: 0, moths: 1,
    hintCharges: 3, breakCharges: 2, parSteps: 118, parSeconds: 138,
    lesson: "Thorns steal 5 seconds, portals swap your place — and a gloom moth patrols!",
  },
  {
    id: 4, name: "Lantern Dark", cols: 25, rows: 17, seed: 51769,
    keys: 1, traps: 8, teleports: 1, fireflies: 9, darkness: 6.4, moths: 1,
    hintCharges: 4, breakCharges: 2, parSteps: 182, parSeconds: 205,
    lesson: "Lantern light is short, but the EXIT beacon and your map remember the way.",
  },
  {
    id: 5, name: "The Grand Kunang Maze", cols: 29, rows: 19, seed: 73331,
    keys: 2, traps: 11, teleports: 2, fireflies: 12, darkness: 8.2, moths: 2,
    hintCharges: 4, breakCharges: 3, parSteps: 142, parSeconds: 175,
    lesson: "Two keys, two portals, two gloom moths, one long night. Bring them home.",
  },
];

export function levelById(id) {
  return LEVEL_PLAN.find((level) => level.id === id) || LEVEL_PLAN[0];
}

export function nextLevelId(id) {
  return id >= LEVEL_PLAN.length ? 1 : id + 1;
}
