import path from "node:path";

const ROOT_DIR = path.resolve(import.meta.dir, "..");
const CARDS_JSON_PATH = path.join(ROOT_DIR, "cards.json");

console.log("Processing cards.json...");
const cards = await Bun.file(CARDS_JSON_PATH).json();

// Reassign token and off-pool cards to their owning character or category pool (i.e.: Cards from the past)
const COLOR_REMAPS: Record<string, string[]> = {
  ironclad: ["Clash", "Dual Wield", "Entrench", "Giant Rock"],
  silent: ["Shiv", "Outmanuever", "Outmaneuver", "Caltrops"],
  regent: ["Minion Strike", "Minion Dive Bomb", "Minion Sacrifice", "Sovereign Blade"],
  necrobinder: ["Soul", "Sweeping Gaze"],
  defect: ["Fuel", "Rebound", "Rip and Tear", "Stack", "Hello World"],
  fool: [
    "Death",
    "Joy",
    "Judgement",
    "Justice",
    "Strength",
    "Temperance",
    "The Chariot",
    "The Devil",
    "The Emperor",
    "The Empress",
    "The Fool",
    "The Hanged Man",
    "The Hermit",
    "The Hierophant",
    "The High Priestess",
    "The Lovers",
    "The Magician",
    "The Moon",
    "The Shot",
    "The Star",
    "The Sun",
    "The Tower",
    "The World",
    "Wheel of Fortune",
  ],
  status: ["Amnesia", "Disintegration", "Mind Rot", "Sloth", "Waste Away"],
  event: ["Luminesce"],
};

const nameToColorMap = new Map<string, string>();
for (const [color, cardNames] of Object.entries(COLOR_REMAPS)) {
  for (const name of cardNames) {
    nameToColorMap.set(name.toLowerCase(), color);
  }
}

// Cards that let the player pick from revealed draw-pile cards rather than drawing directly
const CARD_CHOICE_TRUE_TARGETS = ["dredge", "foregone conclusion", "foregone conclusions", "ki chant"];

// Cards that create cards or mention drawing without actually drawing from the draw pile
const CARDS_DRAW_NULL_TARGETS = [
  "drain power",
  "charge!!",
  "pact's end",
  "make it so",
  "seance",
  "cacophony",
  "ensemble",
  "tune",
  "blade dance",
  "cloak and dagger",
  "reave",
  "grave warden",
  "hidden daggers",
  "up my sleeve",
  "spectrum shift",
  "capture spirit",
  "blade of ink",
  "bundle of joy",
  "glimpse beyond",
  "call of the void",
  "blade symphony",
  "mighty shield",
  "mighty weapon",
  "ecstasy",
  "jest",
  "punch of joy",
  "sorrowful strike",
  "vitriol",
];

const CARDS_DRAW_TRUE_TARGETS = ["dagger throw", "predator", "compile driver", "ennui", "motif", "optimism", "steady cadence"];

const CARD_CREATION_TRUE_TARGETS = [
  "adaptive strike",
  "anger",
  "blade dance",
  "blade of ink",
  "boost away",
  "bundle of joy",
  "calamity",
  "call of the void",
  "capture spirit",
  "cloak and dagger",
  "collision course",
  "creative ai",
  "dirge",
  "discovery",
  "distraction",
  "dual wield",
  "fan of knives",
  "fight through",
  "glimpse beyond",
  "grave warden",
  "gunk up",
  "heirloom hammer",
  "hello world",
  "hidden daggers",
  "infernal blade",
  "infinite blades",
  "jack of all trades",
  "jackpot",
  "juggling",
  "leading strike",
  "manifest authority",
  "metamorphosis",
  "nightmare",
  "overclock",
  "quasar",
  "reave",
  "sentry mode",
  "severance",
  "spectrum shift",
  "splash",
  "stoke",
  "storm of steel",
  "turbo",
  "undeath",
  "up my sleeve",
  "white noise",
  "abundance",
  "blade symphony",
  "mighty shield",
  "mighty weapon",
  "outrage",
  "blot out the sky",
  "brighten up",
  "ecstasy",
  "ennui",
  "florescence",
  "growth",
  "jest",
  "mourning blow",
  "mythic form",
  "punch of joy",
  "rummage",
  "self deprecate",
  "sorrowful strike",
  "vitriol",
];

// Cards that reduce costs, lose energy, or check cost thresholds rather than granting energy
const ENERGY_GAIN_NULL_TARGETS = [
  "amnesia",
  "banshee's cry",
  "danse macabre",
  "expect a fight",
  "heavenly drill",
  "melancholy",
  "right hand hand",
  "transfigure",
  "void",
];

const ENERGY_GAIN_TRUE_TARGETS = ["double energy", "subroutine"];

const UNUSED_CARD_FIELDS = [
  "image_url",
  "beta_image_url",
  "image_url_card",
  "image_url_card_upg",
  "description",
  "description_raw",
  "upgrade_description",
  "upgrade",
  "vars",
  "sources",
  "spawns_cards",
  "tags",
  "type_variants",
  "keywords_key",
  "rarity_key",
  "type_key",
  "compendium_order",
  "can_be_generated_in_combat",
  "damage",
  "hp_loss",
  "star_cost",
] as const;

const BOOLEAN_EFFECT_FIELDS = ["cards_draw", "card_creation", "card_choice"] as const;

for (const card of cards) {
  for (const field of UNUSED_CARD_FIELDS) {
    if (field in card) {
      delete card[field];
    }
  }

  const cardNameLower = (card.name as string).toLowerCase();
  const remappedColor = nameToColorMap.get(cardNameLower);
  if (remappedColor) {
    card.color = remappedColor;
  }

  if (CARD_CHOICE_TRUE_TARGETS.includes(cardNameLower)) {
    card.card_choice = true;
    card.cards_draw = null;
  }

  if (CARDS_DRAW_NULL_TARGETS.includes(cardNameLower)) {
    card.cards_draw = null;
  }

  if (CARD_CREATION_TRUE_TARGETS.includes(cardNameLower)) {
    card.card_creation = true;
  }

  if (CARDS_DRAW_TRUE_TARGETS.includes(cardNameLower)) {
    card.cards_draw = true;
  }

  if (cardNameLower === "blight strike") {
    card.powers_applied = [{ power: "Doom", power_key: "Doom", amount: 1 }];
  }

  for (const field of BOOLEAN_EFFECT_FIELDS) {
    const val = card[field];
    if (val != null && val !== false) {
      const boolVal = typeof val === "number" ? val > 0 : Boolean(val);
      card[field] = boolVal ? true : null;
    } else {
      card[field] = null;
    }
  }

  if (ENERGY_GAIN_NULL_TARGETS.includes(cardNameLower)) {
    card.energy_gain = null;
  } else if (ENERGY_GAIN_TRUE_TARGETS.includes(cardNameLower)) {
    card.energy_gain = 1;
  }
}

await Bun.write(CARDS_JSON_PATH, JSON.stringify(cards, null, 4));
console.log("Processed cards.json.");
