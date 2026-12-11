// The cast of the pass: regions, gear with two jobs each, foes with readable intents, quests.
export const REGION_NAMES = [
  "Trailhead Cairns", "Pinewood Hollow", "Scree Stair", "The Sunken Bridge",
  "Goat Pasture", "Icefall Gate", "Lanternless Deep", "Thornwall Shelf", "The Ninth Cairn",
];

// Gear is the decision: every piece opens a gate AND is a verb in a fight, with limited charges.
// Spending the oil flask on wolves may leave the icefall shut; that tension is the game.
export const GEAR = {
  rope:     { glyph: "r", name: "coil of rope",  charges: 2, gate: "chasm",    verb: "bind an adjacent foe for 3 turns" },
  crampons: { glyph: "k", name: "crampons",      charges: 99, gate: "icefall", verb: "kick: shove a foe two tiles (never slide on ice)" },
  oil:      { glyph: "o", name: "oil flask",     charges: 2, gate: "icefall",  verb: "splash fire on the tile ahead, burning 3 turns" },
  lantern:  { glyph: "L", name: "storm lantern", charges: 3, gate: "dark",     verb: "flare: stun every foe that can see you" },
  salt:     { glyph: "s", name: "pouch of salt", charges: 2, gate: "curse",    verb: "ward the tile you stand on; foes will not enter" },
  bell:     { glyph: "b", name: "shepherd bell", charges: 2, gate: "beast",    verb: "ring: every foe flees or staggers" },
  bait:     { glyph: "m", name: "salted meat",   charges: 2, gate: "beast",    verb: "toss bait; hungry foes go eat instead of you" },
  spikes:   { glyph: "i", name: "iron spikes",   charges: 3, gate: "chasm",    verb: "set a trap on the tile ahead (also +1 strike)" },
  cloak:    { glyph: "c", name: "wool cloak",    charges: 99, gate: "thorn",   verb: "wrap up: brace twice as strong, thorns cannot bite" },
  mirror:   { glyph: "M", name: "mirror shard",  charges: 2, gate: "curse",    verb: "flash a wraith back; reveals exact intent damage" },
};

// Which gear can open which gate. Two answers per gate, so the pack you chose matters.
export const GATE_KEYS = {
  chasm: ["rope", "spikes"],
  icefall: ["crampons", "oil"],
  dark: ["lantern", "mirror"],
  thorn: ["cloak", "oil"],
  beast: ["bait", "bell"],
};
export const GATE_NAMES = {
  chasm: "a broken bridge over a chasm",
  icefall: "a sheer icefall",
  dark: "a lightless squeeze",
  thorn: "a wall of black thorn",
  beast: "a den something guards",
};

// Foes telegraph: intent is shown before it lands, so positioning is a real choice.
export const FOES = {
  wolf:   { glyph: "w", name: "pass wolf",  hp: 3, dmg: 2, speed: 1, habit: "circles, then lunges in a straight line" },
  ibex:   { glyph: "x", name: "old ibex",   hp: 4, dmg: 3, speed: 1, habit: "paws the ground, then charges; scree betrays it" },
  crow:   { glyph: "v", name: "thief crow", hp: 2, dmg: 1, speed: 1, habit: "steals a charge from your pack, then flees" },
  lynx:   { glyph: "l", name: "snow lynx",  hp: 3, dmg: 2, speed: 1, habit: "waits in cover, strikes from the side" },
  wraith: { glyph: "W", name: "curse wraith", hp: 4, dmg: 2, speed: 1, habit: "drifts through thorn and scree; light undoes it" },
  warden: { glyph: "G", name: "storm warden", hp: 5, dmg: 3, speed: 1, habit: "only walks the pass on the way back" },
  beast:  { glyph: "B", name: "the Beast of the Ninth Cairn", hp: 9, dmg: 3, speed: 1, habit: "the quest itself; drive it out, do not trade blows" },
};

export const QUESTS = {
  relic: { title: "Recover the relic", verb: "take the relic from the Ninth Cairn" },
  curse: { title: "Break the curse", verb: "break the curse-stone at the Ninth Cairn" },
  beast: { title: "Drive out the beast", verb: "drive the Beast from the Ninth Cairn" },
};

export const TILES = {
  "#": { name: "rock", solid: true },
  ".": { name: "path" },
  ",": { name: "grass" },
  "T": { name: "pine", solid: true },
  "^": { name: "scree (slides you downhill)" },
  "~": { name: "ice (you slide until something stops you)" },
  "*": { name: "black thorn (bites for 1)" },
  "=": { name: "bridge planks" },
  "_": { name: "chasm", solid: true },
  "+": { name: "open way" },
  "C": { name: "cairn (a true clue is carved here)" },
  "F": { name: "campfire (rest: heal 3, once)" },
  "S": { name: "shrine" },
  "%": { name: "berries (heal 3)" },
  ">": { name: "the way home" },
};
