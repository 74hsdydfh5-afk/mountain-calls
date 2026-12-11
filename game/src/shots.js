// Staged, deterministic scenes for screenshots: real game state, arranged so each required
// thing is visible — the encounter choice, the quest/clue/gear panel, the changed return, the end.
import { act } from "./engine.js";
import { changePassForReturn } from "./world.js";

export function stageShot(g, name) {
  const give = (gear, charges) => { if (!g.pack.some((p) => p.gear === gear)) g.pack.push({ gear, charges }); };
  if (name === "cover" || name === "encounter") {
    // Mid-encounter in the icefall: a wolf winding up on the player's row, gear choices priced.
    g.region = 5; g.world.regions.forEach((r, i) => { r.visited = i <= 5; });
    const r = g.world.regions[5];
    g.player.x = 9; g.player.y = 6; g.player.hp = 9; g.player.facing = [1, 0];
    g.pack = [{ gear: "rope", charges: 2 }, { gear: "oil", charges: 1 },
              { gear: "bait", charges: 2 }, { gear: "crampons", charges: 99 }];
    g.selected = 0;
    r.foes = r.foes.slice(0, 1);
    Object.assign(r.foes[0] || (r.foes[0] = {}), { kind: "wolf", x: 13, y: 6, hp: 3, maxHp: 3, intent: "windup", intentDir: [-1, 0], bound: 0, staggered: 0, fleeing: 0 });
    r.foes.push({ kind: "lynx", x: 6, y: 9, hp: 3, maxHp: 3, intent: "stalk", intentDir: null, bound: 0, staggered: 0, fleeing: 0 });
    r.fire.push({ x: 11, y: 6, turns: 2 });
    g.turn = 84;
    g.log = ["Region 6/9 — Icefall Gate.", "The pass wolf crouches — it will LUNGE west next turn.",
             "Oil already burns between you. Bind it, bait it, brace, or step off the line?"];
  } else if (name === "quest") {
    g.region = 0;
    g.player.x = 5; g.player.y = 4;
    give("lantern", 3); give("salt", 2);
    g.turn = 3;
    act(g, { type: "interact" });
    g.log.push("Four pack slots. Every piece of gear opens a gate and fights — spend it twice, wisely.");
  } else if (name === "return") {
    g.questDone = true; g.phase = "back";
    changePassForReturn(g.world, g.rng);
    g.region = 4; g.world.regions.forEach((r) => { r.visited = true; });
    g.player.x = 11; g.player.y = 6; g.player.hp = 7;
    g.pack = [{ gear: "rope", charges: 1 }, { gear: "bell", charges: 1 }, { gear: "cloak", charges: 99 }];
    g.turn = 231;
    g.log = ["Quest done. Now the pass changes — get home.",
             "The storm has iced the paths and put out every campfire.",
             "Storm wardens now walk the pass. Home is the > gate in region 1."];
  } else if (name === "end") {
    g.questDone = true; g.phase = "back"; g.over = "won";
    g.world.regions.forEach((r) => { r.visited = true; });
    g.region = 0; g.player.x = 2; g.player.y = 6; g.player.hp = 5;
    g.turn = 312; g.stats = { foesDriven: 11, gearUsed: 9, gatesOpened: 3 };
    g.log = ["You come down through the trailhead gate, alive, with the story."];
  }
}
