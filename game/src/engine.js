// Turn engine: keyboard turns, telegraphed foe intents, gear verbs, quest and the changed return.
import { GEAR, GATE_KEYS, GATE_NAMES, FOES, QUESTS } from "./data.js";
import { buildWorld, changePassForReturn, RW, RH } from "./world.js";

export function newGame(rng, seed) {
  const world = buildWorld(rng);
  return {
    rng, seed, world, region: 0, turn: 0, phase: "out", over: null,
    player: { x: 3, y: 6, hp: 12, maxHp: 12, facing: [1, 0], braced: false },
    pack: [{ gear: "bait", charges: GEAR.bait.charges }], selected: 0,
    log: ["The mountain calls. One quest, nine regions, death ends the run.",
          "Read the cairn (C) — its clue is always true."],
    stats: { foesDriven: 0, gearUsed: 0, gatesOpened: 0 },
    questDone: false, storm: 0,
  };
}

const region = (g) => g.world.regions[g.region];
const tileAt = (r, x, y) => (x < 0 || y < 0 || x >= RW || y >= RH) ? "#" : r.grid[y][x];
const solid = (t) => t === "#" || t === "T" || t === "_" || t === "C" || t === "S" || t === "D";
const foeAt = (r, x, y) => r.foes.find((f) => f.x === x && f.y === y && f.hp > 0);
const hasGear = (g, gear) => g.pack.some((p) => p.gear === gear && p.charges > 0);
const say = (g, msg) => { g.log.push(msg); if (g.log.length > 30) g.log.shift(); };

export function intentText(g, f) {
  const name = FOES[f.kind].name;
  if (f.bound > 0) return `${name}: bound (${f.bound})`;
  if (f.staggered > 0) return `${name}: staggered`;
  if (f.fleeing > 0) return `${name}: fleeing`;
  const dmg = g.pack.some((p) => p.gear === "mirror") ? ` for ${FOES[f.kind].dmg}` : "";
  if (f.intent === "windup") return `${name}: will ${f.kind === "ibex" || f.kind === "beast" ? "CHARGE" : "LUNGE"} ${dirName(f.intentDir)}${dmg} — step aside, brace (B), or stop it`;
  if (f.intent === "strike") return `${name}: will strike${dmg} — brace (B) halves it`;
  if (f.intent === "steal") return `${name}: will steal a charge — move or swat it`;
  return `${name}: ${FOES[f.kind].habit}`;
}
const dirName = (d) => !d ? "" : d[0] === 1 ? "east" : d[0] === -1 ? "west" : d[1] === 1 ? "south" : "north";

export function act(g, action) {
  if (g.over) return;
  const p = g.player, r = region(g);
  p.braced = false;
  let spent = true;

  if (action.type === "move") {
    const [dx, dy] = action.dir; p.facing = [dx, dy];
    const nx = p.x + dx, ny = p.y + dy, t = tileAt(r, nx, ny);
    const foe = foeAt(r, nx, ny);
    if (foe) strike(g, foe);
    else if (t === "D") tryGate(g, nx, ny);
    else if (solid(t)) { say(g, `Blocked by ${t === "T" ? "pine" : t === "_" ? "the chasm" : "rock"}.`); spent = false; }
    else { p.x = nx; p.y = ny; afterStep(g, dx, dy); }
  } else if (action.type === "wait") say(g, "You wait, watching intents.");
  else if (action.type === "brace") { p.braced = true; say(g, hasGear(g, "cloak") ? "Wrapped in wool: braced hard." : "Braced. The next blow lands at half strength."); }
  else if (action.type === "select") { g.selected = Math.min(action.n, g.pack.length - 1); spent = false; }
  else if (action.type === "use") spent = useGear(g);
  else if (action.type === "pickup") spent = pickup(g);
  else if (action.type === "interact") spent = interact(g);
  else spent = false;

  if (spent && !g.over) { g.turn++; foeTurns(g); checkEnd(g); }
}

function afterStep(g, dx, dy) {
  const p = g.player, r = region(g);
  let t = tileAt(r, p.x, p.y);
  // Doors carry you between regions.
  const door = Object.values(r.doors).find((d) => d.x === p.x && d.y === p.y);
  if (door && door.open) {
    g.region = door.to;
    const nr = region(g); nr.visited = true;
    const back = Object.values(nr.doors).find((d) => d.to === r.idx);
    p.x = back.x + (back.x === 0 ? 1 : back.x === RW - 1 ? -1 : 0);
    p.y = back.y + (back.y === 0 ? 1 : back.y === RH - 1 ? -1 : 0);
    say(g, `Region ${nr.idx + 1}/9 — ${nr.name}.`);
    return;
  }
  if (t === "~" && !hasGear(g, "crampons")) {
    let slid = 0;
    while (tileAt(r, p.x + dx, p.y + dy) === "~" && !foeAt(r, p.x + dx, p.y + dy) && slid < 6) { p.x += dx; p.y += dy; slid++; }
    if (slid) say(g, "Ice takes your feet — you slide. Crampons would stop this.");
  }
  if (t === "^" && g.rng.chance(0.5) && tileAt(r, p.x, p.y + 1) !== "#" && !foeAt(r, p.x, p.y + 1)) {
    p.y += 1; say(g, "Scree slips you downhill.");
  }
  t = tileAt(r, p.x, p.y);
  if (t === "*" && !hasGear(g, "cloak")) { hurt(g, 1, "Black thorn bites"); }
  if (t === "%") { r.grid[p.y][p.x] = "."; heal(g, 3, "Berries. +3 HP."); }
  if (t === "F") { r.grid[p.y][p.x] = "."; heal(g, 3, "You rest at the campfire. +3 HP."); }
  const item = r.items.find((i) => i.x === p.x && i.y === p.y);
  if (item) say(g, item.kind === "food" ? "A ration here — press G to eat (+4 HP)." :
    `${GEAR[item.gear].name} here — press G to take it. ${GEAR[item.gear].verb}.`);
  if (t === ">" && g.phase === "back") finish(g, true);
}

function tryGate(g, x, y) {
  const r = region(g);
  const door = Object.values(r.doors).find((d) => d.x === x && d.y === y);
  if (!door) return;
  const keys = GATE_KEYS[door.gate];
  const key = keys.find((k) => hasGear(g, k));
  if (!key) {
    say(g, `${GATE_NAMES[door.gate]} shuts the way. You need ${keys.map((k) => GEAR[k].name).join(" or ")}.`);
    return;
  }
  const packItem = g.pack.find((p) => p.gear === key);
  if (packItem.charges < 90) packItem.charges--;
  door.open = true;
  const other = Object.values(g.world.regions[door.to].doors).find((d) => d.to === r.idx);
  other.open = true;
  r.grid[y][x] = "+"; g.world.regions[door.to].grid[other.y][other.x] = "+";
  g.stats.gatesOpened++;
  say(g, `Your ${GEAR[key].name} opens ${GATE_NAMES[door.gate]}. Gear is the key — and the choice.`);
}

function strike(g, foe) {
  const bonus = hasGear(g, "spikes") ? 1 : 0;
  const dmg = g.rng.range(1, 2) + bonus;
  foe.hp -= dmg;
  say(g, `You strike the ${FOES[foe.kind].name} for ${dmg}.`);
  // Scree and ledges: a struck foe stumbles downhill / off balance.
  const r = region(g);
  if (foe.hp > 0 && tileAt(r, foe.x, foe.y) === "^" && !solid(tileAt(r, foe.x, foe.y + 1))) {
    foe.y += 1; foe.staggered = Math.max(foe.staggered, 1);
    say(g, "Scree betrays it — it stumbles, staggered.");
  }
  if (foe.hp <= 0) driveOff(g, foe);
}

function driveOff(g, foe) {
  g.stats.foesDriven++;
  say(g, `The ${FOES[foe.kind].name} is driven off.`);
  if (foe.kind === "beast" && g.world.questKind === "beast") completeQuest(g);
  if (g.rng.chance(0.35)) region(g).items.push({ x: foe.x, y: foe.y, kind: "food" });
}

function useGear(g) {
  const item = g.pack[g.selected];
  if (!item || item.charges <= 0) { say(g, "Nothing selected, or it is spent. Keys 1-4 select gear."); return false; }
  const p = g.player, r = region(g);
  const [dx, dy] = p.facing, ax = p.x + dx, ay = p.y + dy;
  const foe = foeAt(r, ax, ay);
  let ok = true;
  switch (item.gear) {
    case "rope":
      if (!foe) { say(g, "No foe ahead to bind. Face one first."); return false; }
      foe.bound = 3; say(g, `Rope binds the ${FOES[foe.kind].name} for 3 turns.`); break;
    case "crampons":
      if (!foe) { say(g, "No foe ahead to kick."); return false; }
      foe.hp -= 1; foe.staggered = 1;
      for (let i = 0; i < 2; i++) if (!solid(tileAt(r, foe.x + dx, foe.y + dy)) && !foeAt(r, foe.x + dx, foe.y + dy)) { foe.x += dx; foe.y += dy; }
      say(g, `Crampon kick! The ${FOES[foe.kind].name} is shoved back, staggered.`);
      if (foe.hp <= 0) driveOff(g, foe); break;
    case "oil":
      r.fire.push({ x: ax, y: ay, turns: 3 });
      say(g, "Oil splashes and catches — that tile burns for 3 turns."); break;
    case "lantern":
      r.foes.forEach((f) => { if (f.hp > 0) f.staggered = Math.max(f.staggered, f.kind === "wraith" ? 3 : 1); });
      say(g, "Lantern flare! Everything that sees you reels."); break;
    case "salt":
      r.wards.push({ x: p.x, y: p.y, turns: 6 });
      say(g, "Salt ward: no foe will step where you stand, for 6 turns."); break;
    case "bell":
      r.foes.forEach((f) => { if (f.hp > 0) { f.fleeing = 2; f.staggered = Math.max(f.staggered, 1); } });
      say(g, "The shepherd bell rings — the pass remembers who belongs here."); break;
    case "bait":
      r.bait = { x: ax, y: ay, turns: 3 };
      say(g, "Salted meat tossed ahead. Hunger is a leash."); break;
    case "spikes":
      r.traps.push({ x: ax, y: ay });
      say(g, "Iron spikes set ahead. Whatever charges through will regret it."); break;
    case "cloak":
      p.braced = true; say(g, "Wrapped tight in wool. Braced hard, thorn-proof."); break;
    case "mirror": {
      const wraith = r.foes.find((f) => f.kind === "wraith" && f.hp > 0);
      if (wraith) { wraith.hp -= 3; wraith.fleeing = 2; say(g, "Mirror flash — the wraith tears apart."); if (wraith.hp <= 0) driveOff(g, wraith); }
      else say(g, "Mirror raised: every intent now shows its exact damage.");
      break;
    }
    default: ok = false;
  }
  if (ok) { if (item.charges < 90) item.charges--; g.stats.gearUsed++; }
  return ok;
}

function pickup(g) {
  const p = g.player, r = region(g);
  const i = r.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (i < 0) { say(g, "Nothing here to take."); return false; }
  const item = r.items[i];
  if (item.kind === "food") { r.items.splice(i, 1); heal(g, 4, "Ration eaten. +4 HP."); return true; }
  const entry = { gear: item.gear, charges: GEAR[item.gear].charges };
  if (g.pack.length < 4) { g.pack.push(entry); r.items.splice(i, 1); say(g, `Took the ${GEAR[item.gear].name}. Pack ${g.pack.length}/4.`); }
  else {
    const old = g.pack[g.selected];
    g.pack[g.selected] = entry; r.items[i] = { x: p.x, y: p.y, kind: "gear", gear: old.gear };
    say(g, `Pack full — swapped ${GEAR[old.gear].name} for ${GEAR[item.gear].name}. Four slots is the whole game.`);
  }
  return true;
}

function interact(g) {
  const p = g.player, r = region(g);
  const near = (ch) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => tileAt(r, p.x + dx, p.y + dy) === ch);
  if (near("C")) { say(g, g.world.clue); return true; }
  if (g.region === 8 && near("S") && !g.questDone) {
    const q = g.world.questKind;
    if (q === "relic") { say(g, "You lift the relic from the Ninth Cairn. It is heavier than it looks."); completeQuest(g); return true; }
    if (q === "curse") {
      if (hasGear(g, "salt") || hasGear(g, "mirror") || hasGear(g, "lantern")) {
        say(g, "Salt, light and nerve: the curse-stone cracks, and the wind changes key."); completeQuest(g);
      } else say(g, "The curse-stone hums. You need salt, a mirror shard, or a lantern to break it safely.");
      return true;
    }
    say(g, "The Beast circles the cairn. Drive it out — bait, bell, fire, terrain. Do not trade blows.");
    return true;
  }
  say(g, "Nothing to do here. Cairns (C) and the shrine (S) answer to E.");
  return false;
}

function completeQuest(g) {
  if (g.questDone) return;
  g.questDone = true; g.phase = "back";
  say(g, `Quest done: ${QUESTS[g.world.questKind].title.toLowerCase()}. Now the pass changes — get home.`);
  changePassForReturn(g.world, g.rng).forEach((n) => say(g, n));
}

function heal(g, n, msg) { g.player.hp = Math.min(g.player.maxHp, g.player.hp + n); say(g, msg); }
function hurt(g, n, why) {
  const p = g.player;
  const reduced = p.braced ? Math.ceil(n / (hasGear(g, "cloak") ? 3 : 2)) : n;
  p.hp -= reduced;
  say(g, `${why}: -${reduced} HP${p.braced ? " (braced)" : ""}.`);
}

function foeTurns(g) {
  const p = g.player, r = region(g);
  // Burning tiles and traps resolve first: terrain is a weapon you placed.
  r.fire = r.fire.filter((f) => --f.turns >= 0);
  for (const f of r.foes) {
    if (f.hp <= 0) continue;
    if (r.fire.some((t) => t.x === f.x && t.y === f.y)) { f.hp -= 2; say(g, `Fire bites the ${FOES[f.kind].name}.`); if (f.hp <= 0) { driveOff(g, f); continue; } }
    const trap = r.traps.findIndex((t) => t.x === f.x && t.y === f.y);
    if (trap >= 0) { r.traps.splice(trap, 1); f.hp -= 2; f.staggered = 1; say(g, `Spikes! The ${FOES[f.kind].name} is hurt and staggered.`); if (f.hp <= 0) { driveOff(g, f); continue; } }
    if (f.bound > 0) { f.bound--; continue; }
    if (f.staggered > 0) { f.staggered--; f.intent = "stalk"; continue; }

    const dx = Math.sign(p.x - f.x), dy = Math.sign(p.y - f.y);
    const dist = Math.abs(p.x - f.x) + Math.abs(p.y - f.y);
    const step = (mx, my) => {
      const nx = f.x + mx, ny = f.y + my, t = tileAt(r, nx, ny);
      if (solid(t) && !(f.kind === "wraith" && (t === "*" || t === "^"))) return false;
      if (r.wards.some((w) => w.x === nx && w.y === ny)) return false;
      if (foeAt(r, nx, ny) || (nx === p.x && ny === p.y)) return false;
      f.x = nx; f.y = ny; return true;
    };

    if (f.fleeing > 0) { f.fleeing--; step(-dx, -dy) || step(-dy, -dx); f.intent = "stalk"; continue; }
    if (r.bait && f.kind !== "wraith" && f.kind !== "warden") {
      const bx = Math.sign(r.bait.x - f.x), by = Math.sign(r.bait.y - f.y);
      if (f.x === r.bait.x && f.y === r.bait.y) { if (--r.bait.turns <= 0) r.bait = null; }
      else step(bx, 0) || step(0, by);
      f.intent = "stalk"; continue;
    }

    if (f.intent === "windup") {
      // The telegraphed lunge/charge lands now — unless you moved off the line.
      const [lx, ly] = f.intentDir;
      let landed = false;
      for (let i = 0; i < 3; i++) {
        if (f.x + lx === p.x && f.y + ly === p.y) { hurt(g, FOES[f.kind].dmg, `The ${FOES[f.kind].name} ${f.kind === "ibex" || f.kind === "beast" ? "charges" : "lunges"} into you`); landed = true; break; }
        if (!step(lx, ly)) break;
      }
      if (!landed) say(g, `The ${FOES[f.kind].name} lunges past — your step aside was the whole fight.`);
      f.intent = "recover";
    } else if (f.intent === "recover") f.intent = "stalk";
    else if (dist === 1) {
      if (f.kind === "crow" && g.pack.some((it) => it.charges > 0 && it.charges < 90)) {
        const it = g.rng.pick(g.pack.filter((i2) => i2.charges > 0 && i2.charges < 90));
        it.charges--; f.fleeing = 2;
        say(g, `The thief crow snatches a charge from your ${GEAR[it.gear].name}!`);
      } else hurt(g, FOES[f.kind].dmg, `The ${FOES[f.kind].name} strikes`);
      f.intent = "recover";
    } else if (dist <= 4 && (f.x === p.x || f.y === p.y) && f.kind !== "crow") {
      f.intent = "windup"; f.intentDir = [dx, dy];
      say(g, `The ${FOES[f.kind].name} ${f.kind === "ibex" ? "paws the ground" : "crouches"} — it will ${f.kind === "ibex" || f.kind === "beast" ? "CHARGE" : "LUNGE"} ${dirName([dx, dy])} next turn.`);
    } else {
      // Stalk: close in, preferring the longer axis; lynx keeps to cover tiles.
      if (Math.abs(p.x - f.x) >= Math.abs(p.y - f.y)) step(dx, 0) || step(0, dy);
      else step(0, dy) || step(dx, 0);
      f.intent = dist <= 2 ? "strike" : "stalk";
    }
  }
  r.wards = r.wards.filter((w) => --w.turns > 0);
  if (g.phase === "back") { g.storm++; if (g.storm % 25 === 0) say(g, "The storm deepens. Home is west and south — region 1, the > gate."); }
}

function checkEnd(g) {
  if (g.player.hp <= 0 && !g.over) finish(g, false);
}
function finish(g, won) {
  g.over = won ? "won" : "dead";
  say(g, won ? "You come down through the trailhead gate, alive, with the story." :
    "Death ends the run. The pass keeps what it took.");
}
export { region, tileAt, foeAt };
