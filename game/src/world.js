// World generation: nine connected regions along a seeded pass, one quest, one true clue,
// and gates whose keys are always placed before the gate they open.
import { REGION_NAMES, GEAR, GATE_KEYS, GATE_NAMES, FOES, QUESTS } from "./data.js";

export const RW = 23, RH = 13;
// The pass snakes through a 3x3 of regions; region numbers follow the path, 1..9.
const PATH = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2], [1, 2], [2, 2]];
const DIRS = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
const OPP = { N: "S", S: "N", W: "E", E: "W" };

function blankRegion(rng, idx) {
  const g = [];
  for (let y = 0; y < RH; y++) {
    const row = [];
    for (let x = 0; x < RW; x++) {
      const edge = x === 0 || y === 0 || x === RW - 1 || y === RH - 1;
      row.push(edge ? "#" : (rng.chance(0.12) ? "," : "."));
    }
    g.push(row);
  }
  // Theme dressing per region, kept off the middle cross so the way through stays readable.
  const theme = ["C", "T", "^", "=", ",", "~", "#", "*", "S"][idx];
  const density = [0.02, 0.14, 0.16, 0.05, 0.05, 0.2, 0.1, 0.16, 0.04][idx];
  for (let y = 1; y < RH - 1; y++) for (let x = 1; x < RW - 1; x++) {
    if (Math.abs(y - 6) <= 1 || Math.abs(x - 11) <= 1) continue;
    if (rng.chance(density)) g[y][x] = theme === "C" || theme === "S" ? "." : theme;
  }
  if (idx === 2) for (let x = 3; x < RW - 3; x++) if (rng.chance(0.5)) g[3][x] = "^";
  if (idx === 5) for (let y = 2; y < RH - 2; y++) for (let x = 14; x < RW - 2; x++) if (rng.chance(0.7)) g[y][x] = "~";
  if (idx === 3) { for (let y = 1; y < RH - 1; y++) g[y][11] = "_"; for (let x = 9; x < 14; x++) g[6][x] = "="; }
  return g;
}

function freeTile(rng, region, avoid = []) {
  for (let tries = 0; tries < 200; tries++) {
    const x = rng.range(2, RW - 3), y = rng.range(2, RH - 3);
    const t = region.grid[y][x];
    if ((t === "." || t === ",") && !avoid.some((a) => a.x === x && a.y === y) &&
        !region.items.some((i) => i.x === x && i.y === y) &&
        !region.foes.some((f) => f.x === x && f.y === y)) return { x, y };
  }
  return { x: 11, y: 6 };
}

export function buildWorld(rng) {
  const questKind = rng.pick(Object.keys(QUESTS));
  const regions = PATH.map((cell, idx) => ({
    idx, cell, name: REGION_NAMES[idx], grid: blankRegion(rng, idx),
    foes: [], items: [], doors: {}, visited: idx === 0, fire: [], traps: [], wards: [], bait: null,
  }));

  // Doors between consecutive regions on the path, plus two seeded shortcuts.
  const links = [];
  for (let i = 0; i < 8; i++) links.push([i, i + 1]);
  for (const [a, b] of links) {
    const [ax, ay] = PATH[a], [bx, by] = PATH[b];
    const dir = bx > ax ? "E" : bx < ax ? "W" : by > ay ? "S" : "N";
    const at = (r, d) => d === "E" ? { x: RW - 1, y: 6 } : d === "W" ? { x: 0, y: 6 } : d === "S" ? { x: 11, y: RH - 1 } : { x: 11, y: 0 };
    const pa = at(regions[a], dir), pb = at(regions[b], OPP[dir]);
    regions[a].grid[pa.y][pa.x] = "+"; regions[b].grid[pb.y][pb.x] = "+";
    regions[a].doors[dir] = { ...pa, to: b, gate: null, open: true };
    regions[b].doors[OPP[dir]] = { ...pb, to: a, gate: null, open: true };
  }

  // Three gates on the main path; each key is placed in an earlier region, guaranteed reachable.
  const gateSpots = rng.shuffle([2, 4, 6]).slice(0, 3).sort((x, y) => x - y);
  const gateKinds = rng.shuffle(Object.keys(GATE_KEYS));
  const gates = [];
  gateSpots.forEach((from, i) => {
    const kind = gateKinds[i];
    const door = Object.values(regions[from].doors).find((d) => d.to === from + 1);
    const back = Object.values(regions[from + 1].doors).find((d) => d.to === from);
    door.gate = kind; door.open = false; back.gate = kind; back.open = false;
    regions[from].grid[door.y][door.x] = "D"; regions[from + 1].grid[back.y][back.x] = "D";
    const fresh = GATE_KEYS[kind].filter((k) => !gates.some((gt) => gt.key === k));
    const key = rng.pick(fresh.length ? fresh : GATE_KEYS[kind]);
    const keyRegion = regions[Math.max(0, from - rng.range(0, 1))];
    const spot = freeTile(rng, keyRegion);
    keyRegion.items.push({ ...spot, kind: "gear", gear: key });
    gates.push({ kind, from, key });
  });

  // Extra gear and food scattered so pack choices (4 slots) are real.
  const placed = new Set(regions.flatMap((r) => r.items.map((i) => i.gear)));
  const extra = rng.shuffle(Object.keys(GEAR).filter((g) => !placed.has(g))).slice(0, 5);
  extra.forEach((gear, i) => {
    const region = regions[Math.min(7, i + rng.range(0, 2))];
    region.items.push({ ...freeTile(rng, region), kind: "gear", gear });
  });
  regions.forEach((r, i) => {
    if (i % 2 === 0) r.items.push({ ...freeTile(rng, r), kind: "food" });
    if (i === 0 || i === 4) { const s = freeTile(rng, r); r.grid[s.y][s.x] = "F"; }
  });

  // Foes: ordinary encounters everywhere past the trailhead, themed by region.
  const foeTable = [[], ["wolf", "crow"], ["ibex", "wolf"], ["crow", "lynx"], ["ibex", "wolf"],
    ["lynx", "wolf"], ["wraith", "crow"], ["lynx", "wraith"], ["wraith", "lynx"]];
  regions.forEach((r, i) => {
    const count = i === 0 ? 0 : i === 8 ? 2 : rng.range(1, 3);
    for (let n = 0; n < count; n++) {
      const kind = rng.pick(foeTable[i]);
      const spot = freeTile(rng, r);
      r.foes.push(makeFoe(kind, spot.x, spot.y, rng));
    }
  });

  // The summit: quest object, cairn, and (for the beast quest) the Beast itself.
  const summit = regions[8];
  summit.grid[3][11] = "S"; summit.grid[4][11] = ".";
  if (questKind === "beast") summit.foes.push(makeFoe("beast", 11, 4, rng));
  if (questKind === "curse") {
    // The curse must be breakable: one of its keys always lies in region 7 or 8.
    const key = rng.pick(["salt", "mirror", "lantern"]);
    const host = regions[rng.range(6, 7)];
    if (!regions.some((r) => r.items.some((i) => i.gear === key))) {
      host.items.push({ ...freeTile(rng, host), kind: "gear", gear: key });
    }
  }
  regions[0].grid[3][5] = "C";
  regions[0].grid[6][2] = ">";

  const firstGate = gates[0];
  const clue = `Carved true: "${QUESTS[questKind].title} at the Ninth Cairn (region 9). ` +
    `First, ${GATE_NAMES[firstGate.kind]} shuts region ${firstGate.from + 2}; ` +
    `${GATE_KEYS[firstGate.kind].map((g) => GEAR[g].name).join(" or ")} will open it — one lies before it."`;

  return { regions, questKind, clue, gates };
}

export function makeFoe(kind, x, y, rng) {
  const base = FOES[kind];
  return {
    kind, x, y, hp: base.hp, maxHp: base.hp, state: "stalk", intent: "stalk",
    intentDir: null, bound: 0, staggered: 0, fleeing: 0, phase: rng ? rng.int(3) : 0,
  };
}

// The pass changes on the way back: storm ice spreads, a bridge gives out, wardens walk.
export function changePassForReturn(world, rng) {
  const notes = [];
  world.regions.forEach((r, i) => {
    for (let y = 1; y < RH - 1; y++) for (let x = 1; x < RW - 1; x++) {
      if ((r.grid[y][x] === "." || r.grid[y][x] === ",") && rng.chance(0.1)) r.grid[y][x] = "~";
      if (r.grid[y][x] === "F") r.grid[y][x] = ".";
    }
    if (i > 0 && i < 8) {
      const spot = freeTile(rng, r);
      r.foes.push(makeFoe("warden", spot.x, spot.y, rng));
    }
  });
  notes.push("The storm has iced the paths and put out every campfire.");
  notes.push("Storm wardens now walk the pass. The way home is the trailhead gate (>) in region 1.");
  return notes;
}
