// Rendering: the ASCII map must read at a glance, with quest, clue, gear and intents beside it.
import { GEAR, FOES, QUESTS } from "./data.js";
import { region, tileAt, foeAt, intentText } from "./engine.js";
import { RW, RH } from "./world.js";

const COLORS = {
  "#": "#5b6b7a", ".": "#8a97a5", ",": "#7fae7a", "T": "#3f7d4e", "^": "#c9a86a",
  "~": "#9fd8ef", "*": "#b05a7a", "=": "#c98f4e", "_": "#22262e", "+": "#e8dcc0",
  "D": "#ff9d5c", "C": "#ffd97a", "F": "#ff8c42", "S": "#c9a7ff", "%": "#ff7ab0", ">": "#7affc4",
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function render(g, els) {
  const r = region(g), p = g.player;
  let map = "";
  for (let y = 0; y < RH; y++) {
    for (let x = 0; x < RW; x++) {
      let ch = tileAt(r, x, y), color = COLORS[ch] || "#ccc", bold = false;
      const item = r.items.find((i) => i.x === x && i.y === y);
      if (item) { ch = item.kind === "food" ? "%" : GEAR[item.gear].glyph; color = "#ffe28a"; bold = true; }
      if (r.fire.some((f) => f.x === x && f.y === y)) { ch = "f"; color = "#ff6b35"; bold = true; }
      if (r.traps.some((t) => t.x === x && t.y === y)) { ch = "^"; color = "#e8e8e8"; }
      if (r.wards.some((w) => w.x === x && w.y === y)) color = "#ffffff";
      if (r.bait && r.bait.x === x && r.bait.y === y) { ch = "m"; color = "#ffb37a"; }
      const foe = foeAt(r, x, y);
      if (foe) {
        ch = FOES[foe.kind].glyph;
        color = foe.intent === "windup" ? "#ff4444" : foe.bound > 0 || foe.staggered > 0 ? "#9ad1ff" : "#ff7a7a";
        bold = true;
      }
      if (x === p.x && y === p.y) { ch = "@"; color = "#ffffff"; bold = true; }
      map += `<span style="color:${color}${bold ? ";font-weight:700" : ""}">${esc(ch)}</span>`;
    }
    map += "\n";
  }
  els.map.innerHTML = map;

  const hpBar = "█".repeat(Math.max(0, p.hp)) + "░".repeat(Math.max(0, p.maxHp - p.hp));
  const pack = g.pack.map((it, i) =>
    `<div class="${i === g.selected ? "sel" : ""}">${i + 1}. ${GEAR[it.gear].glyph} ${GEAR[it.gear].name}` +
    ` <span class="dim">[${it.charges > 90 ? "always" : it.charges + " charges"}] — ${GEAR[it.gear].verb}</span></div>`).join("");
  const foes = r.foes.filter((f) => f.hp > 0)
    .map((f) => `<div><b style="color:${f.intent === "windup" ? "#ff4444" : "#ff9d9d"}">${FOES[f.kind].glyph}</b> ${esc(intentText(g, f))} <span class="dim">(HP ${f.hp})</span></div>`).join("");
  const minimap = g.world.regions.map((rr) =>
    `<span class="${rr.idx === g.region ? "here" : rr.visited ? "seen" : "unseen"}">${rr.idx + 1}</span>`).join(" ");

  els.panel.innerHTML = `
    <div class="title">WHEN THE MOUNTAIN CALLS</div>
    <div class="sub">seed ${g.seed} · turn ${g.turn} · ${g.phase === "back" ? "<b class='warn'>THE WAY BACK — pass changed</b>" : "the way up"}</div>
    <div>Region <b>${g.region + 1}/9</b> — ${r.name} &nbsp; <span class="mini">${minimap}</span></div>
    <div>HP <span class="hp">${hpBar}</span> ${p.hp}/${p.maxHp}${p.braced ? " · <b>BRACED</b>" : ""}</div>
    <div class="quest">Quest: <b>${QUESTS[g.world.questKind].title}</b> — ${QUESTS[g.world.questKind].verb}, then come home.</div>
    <div class="clue">${esc(g.world.clue)}</div>
    <div class="head">PACK ${g.pack.length}/4 <span class="dim">(1-4 select · U use · G take/swap · gear opens gates AND fights)</span></div>
    ${pack || "<div class='dim'>empty</div>"}
    <div class="head">INTENTS <span class="dim">(red = it lands next turn; step off the line, brace, bind, bait, burn)</span></div>
    ${foes || "<div class='dim'>no foes here</div>"}
    <div class="head">LOG</div>
    ${g.log.slice(-5).map((l) => `<div class="log">${esc(l)}</div>`).join("")}
    <div class="controls">Move/bump-attack: arrows or WASD · . wait · B brace · U use gear · G take · E cairn/shrine · R new seed</div>
    <div class="credits">Original ASCII roguelike; all art is glyphs drawn in code, no external assets. Built for make.fun.</div>`;

  if (g.over) {
    els.overlay.style.display = "flex";
    els.overlay.innerHTML = `<div class="card">
      <div class="big">${g.over === "won" ? "YOU CAME DOWN ALIVE" : "THE PASS KEEPS YOU"}</div>
      <div>${g.over === "won" ? "Quest complete and home again — the mountain called, and you answered twice: up, and back." :
        "Death ends the run. No reload, no mercy — that is the roguelike bargain."}</div>
      <div class="stats">Seed ${g.seed} · Quest: ${QUESTS[g.world.questKind].title} · Turns ${g.turn} ·
        Foes driven off ${g.stats.foesDriven} · Gates opened ${g.stats.gatesOpened} · Gear used ${g.stats.gearUsed} ·
        Reached region ${Math.max(...g.world.regions.filter((x) => x.visited).map((x) => x.idx + 1))}/9</div>
      <div class="dim">Press R for a new seed — a new quest, a new pass, a new clue.</div>
      <div class="credits">When the Mountain Calls — original ASCII roguelike, glyphs only, no external art. Built for make.fun.</div>
    </div>`;
  } else els.overlay.style.display = "none";
}
