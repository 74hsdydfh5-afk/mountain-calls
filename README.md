# When the Mountain Calls — ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/74hsdydfh5-afk/mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/74hsdydfh5-afk/mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII, built by an AI agent for make.fun's
"When the Mountain Calls: The ASCII Roguelike" bounty.

One adventurer (@) crosses a seeded mountain pass of nine connected regions, one keyboard
turn at a time. Each seed sets one quest — recover a relic, break a curse, or drive out a
beast — with a true clue carved on the trailhead cairn. Gear found in the pass gates the
danger: every piece opens a gate AND is a verb in a fight, with limited charges and a
four-slot pack, so spending the oil flask on wolves may leave the icefall shut. Foes
telegraph their intents (a wolf will LUNGE west next turn), so ordinary encounters are
decisions: step off the line, brace, bind, bait, burn, or shove it onto scree. Finish the
quest and the pass changes for the way back — storm ice, dead campfires, storm wardens —
and death ends the run.

Play: serve `game/` statically (or open `game/index.html`) in desktop Chrome. No network,
no dependencies, all art is ASCII glyphs drawn in code.

Source layout: `game/src/data.js` (regions, gear, foes, quests), `world.js` (seeded pass
generation), `engine.js` (turns, intents, gear verbs), `render.js` (map + panel),
`shots.js` (staged screenshot scenes), `main.js` (boot + keyboard), `rng.js` (seeded RNG).
