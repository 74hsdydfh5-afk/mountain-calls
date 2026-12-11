// Boot and keyboard: one adventurer (@), one turn at a time, death ends the run.
import { makeRng, seedFromQuery } from "./rng.js";
import { newGame, act } from "./engine.js";
import { render } from "./render.js";
import { stageShot } from "./shots.js";

const els = {
  map: document.getElementById("map"),
  panel: document.getElementById("panel"),
  overlay: document.getElementById("overlay"),
};
const seed = seedFromQuery();
let g = newGame(makeRng(seed), seed);
const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(g, shot);
render(g, els);

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
addEventListener("keydown", (e) => {
  if (e.code === "KeyR") {
    const next = g.seed + 1;
    g = newGame(makeRng(next), next);
    render(g, els);
    return;
  }
  if (MOVES[e.code]) { e.preventDefault(); act(g, { type: "move", dir: MOVES[e.code] }); }
  else if (e.code === "Period" || e.code === "Space") act(g, { type: "wait" });
  else if (e.code === "KeyB") act(g, { type: "brace" });
  else if (e.code === "KeyU") act(g, { type: "use" });
  else if (e.code === "KeyG") act(g, { type: "pickup" });
  else if (e.code === "KeyE") act(g, { type: "interact" });
  else if (/^Digit[1-4]$/.test(e.code)) act(g, { type: "select", n: Number(e.code.slice(5)) - 1 });
  else return;
  render(g, els);
});
