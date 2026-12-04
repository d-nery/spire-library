import type { Card, PoolKey, PoolMeta, FilterLine, FilterCriteria, EffectId } from "./types";
import rawCards from "../../cards.json";

const TYPE_PRIORITY: Record<string, number> = {
  Attack: 0,
  Skill: 1,
  Power: 2,
  Status: 3,
  Curse: 4,
  Quest: 5,
};

export const POOL_ORDER: PoolKey[] = [
  "ironclad",
  "silent",
  "regent",
  "necrobinder",
  "defect",
  "fool",
  "colorless",
  "event",
  "curse",
  "status",
  "quest",
];

export const INITIAL_VISIBLE_POOLS: PoolKey[] = ["ironclad", "silent", "regent", "necrobinder", "defect", "fool"];

export const POOL_METADATA: Record<PoolKey, PoolMeta & { icon: string }> = {
  ironclad: {
    key: "ironclad",
    name: "Ironclad",
    icon: "/icons/ironclad.png",
    color: "#ef4444",
  },
  silent: {
    key: "silent",
    name: "Silent",
    icon: "/icons/silent.png",
    color: "#22c55e",
  },
  regent: {
    key: "regent",
    name: "Regent",
    icon: "/icons/regent.png",
    color: "#eab308",
  },
  necrobinder: {
    key: "necrobinder",
    name: "Necrobinder",
    icon: "/icons/necrobinder.png",
    color: "#a855f7",
  },
  defect: {
    key: "defect",
    name: "Defect",
    icon: "/icons/defect.png",
    color: "#06b6d4",
  },
  fool: {
    key: "fool",
    name: "Fool",
    icon: "/icons/fool.png",
    color: "#facc15",
  },
  colorless: {
    key: "colorless",
    name: "Colorless",
    icon: "/icons/colorless.png",
    color: "#94a3b8",
  },
  event: {
    key: "event",
    name: "Event",
    icon: "/icons/event.png",
    color: "#f97316",
  },
  curse: {
    key: "curse",
    name: "Curse",
    icon: "/icons/curses.png",
    color: "#64748b",
  },
  status: {
    key: "status",
    name: "Status",
    icon: "/icons/status.png",
    color: "#71717a",
  },
  quest: {
    key: "quest",
    name: "Quest",
    icon: "/icons/quests.png",
    color: "#ec4899",
  },
};

export const ALL_CARDS: Card[] = (rawCards as Card[]).map((c) => ({
  ...c,
  color: (c.color?.toLowerCase() || "colorless") as PoolKey,
}));

export const AVAILABLE_RARITIES = ["Basic", "Common", "Uncommon", "Rare", "Ancient", "Status", "Curse", "Token", "Event"];
export const AVAILABLE_TYPES = ["Attack", "Skill", "Power", "Status", "Curse", "Quest"];
export const AVAILABLE_COSTS = [0, 1, 2, 3, "4+", "X"];
export const AVAILABLE_POWERS = [
  "Aim",
  "Dexterity",
  "Doom",
  "Focus",
  "Intangible",
  "Plating",
  "Poison",
  "Strength",
  "Stretch",
  "Thorns",
  "Vigor",
  "Vulnerable",
  "Weak",
];
export const AVAILABLE_EFFECTS = [
  { id: "drawsCards", label: "Card Draw" },
  { id: "cardCreation", label: "Card Creation" },
  { id: "cardChoice", label: "Card Choice" },
  { id: "gainsEnergy", label: "Gain Energy" },
  { id: "multiplayerOnly", label: "Multiplayer Only" },
  { id: "gainsBlock", label: "Gains Block" },
  { id: "aoe", label: "AoE" },
  { id: "multiHit", label: "Multi Hit" },
] as const satisfies readonly { id: EffectId; label: string }[];
export const AVAILABLE_KEYWORDS = ["Eternal", "Ethereal", "Exhaust", "Innate", "Retain", "Sly", "Unplayable"];

export function sortCards(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    const priorityA = TYPE_PRIORITY[a.type] ?? 99;
    const priorityB = TYPE_PRIORITY[b.type] ?? 99;
    if (priorityA !== priorityB) {
      return priorityA - priorityB;
    }
    return a.name.localeCompare(b.name);
  });
}

export function getCardImagePath(card: { name?: string; color?: string } | null | undefined, isUpgraded = false): string {
  const name = card?.name;
  if (!name) {
    return "";
  }

  const color = (card.color || "colorless").toLowerCase();
  const normalized = name.toLowerCase().replace(/ /g, "_");
  if (!normalized) {
    return "";
  }

  return isUpgraded ? `/cards/${color}/${normalized}_upg.webp` : `/cards/${color}/${normalized}.webp`;
}

export function buildCriteriaPredicate(criteria: FilterCriteria, showMultiplayer = true): (card: Card) => boolean {
  return (card: Card) => {
    if (!showMultiplayer && card.multiplayer_only) {
      return false;
    }

    if (criteria.rarities && criteria.rarities.length > 0) {
      if (!criteria.rarities.includes(card.rarity)) {
        return false;
      }
    }

    if (criteria.types && criteria.types.length > 0) {
      if (!criteria.types.includes(card.type)) {
        return false;
      }
    }

    if (criteria.costs && criteria.costs.length > 0) {
      let matchCost = false;
      for (const cVal of criteria.costs) {
        if (cVal === "X" && (card.is_x_cost || card.is_x_star_cost)) {
          matchCost = true;
          break;
        } else if (cVal === "4+" && typeof card.cost === "number" && card.cost >= 4) {
          matchCost = true;
          break;
        } else if (typeof cVal === "number" && card.cost === cVal) {
          matchCost = true;
          break;
        }
      }
      if (!matchCost) {
        return false;
      }
    }

    if (criteria.powersApplied && criteria.powersApplied.length > 0) {
      if (!card.powers_applied || card.powers_applied.length === 0) {
        return false;
      }
      const cardPowers = new Set(card.powers_applied.map((p) => p.power || p.power_key));
      const matchPower = criteria.powersApplied.some((p) => cardPowers.has(p));
      if (!matchPower) {
        return false;
      }
    }

    if (criteria.effects && criteria.effects.length > 0) {
      for (const eff of criteria.effects) {
        if (eff === "drawsCards") {
          if (!card.cards_draw) {
            return false;
          }
        } else if (eff === "cardCreation") {
          if (!card.card_creation) {
            return false;
          }
        } else if (eff === "cardChoice") {
          if (!card.card_choice) {
            return false;
          }
        } else if (eff === "gainsEnergy") {
          if (!card.energy_gain || card.energy_gain <= 0) {
            return false;
          }
        } else if (eff === "multiplayerOnly") {
          if (!card.multiplayer_only) {
            return false;
          }
        } else if (eff === "gainsBlock") {
          const hasBlock = card.block != null && (typeof card.block === "number" ? card.block > 0 : true);
          if (!hasBlock) {
            return false;
          }
        } else if (eff === "aoe") {
          const isAoE = card.target != null && card.target.toLowerCase() === "allenemies";
          if (!isAoE) {
            return false;
          }
        } else if (eff === "multiHit") {
          const isMulti = card.hit_count != null && card.hit_count > 1;
          if (!isMulti) {
            return false;
          }
        }
      }
    }

    if (criteria.keywords && criteria.keywords.length > 0) {
      if (!card.keywords || card.keywords.length === 0) {
        return false;
      }
      const cardKeywords = new Set(card.keywords);
      const matchKw = criteria.keywords.some((k) => cardKeywords.has(k));
      if (!matchKw) {
        return false;
      }
    }

    return true;
  };
}

export const STARTER_RARITY_FILTERS: FilterLine[] = [
  {
    id: "rarity-basic",
    label: "Basic Cards",
    category: "rarity",
    criteria: { rarities: ["Basic"] },
    predicate: buildCriteriaPredicate({ rarities: ["Basic"] }),
  },
  {
    id: "rarity-common",
    label: "Common Cards",
    category: "rarity",
    criteria: { rarities: ["Common"] },
    predicate: buildCriteriaPredicate({ rarities: ["Common"] }),
  },
  {
    id: "rarity-uncommon",
    label: "Uncommon Cards",
    category: "rarity",
    criteria: { rarities: ["Uncommon"] },
    predicate: buildCriteriaPredicate({ rarities: ["Uncommon"] }),
  },
  {
    id: "rarity-rare",
    label: "Rare Cards",
    category: "rarity",
    criteria: { rarities: ["Rare"] },
    predicate: buildCriteriaPredicate({ rarities: ["Rare"] }),
  },
  {
    id: "rarity-ancient",
    label: "Ancient Cards",
    category: "rarity",
    criteria: { rarities: ["Ancient"] },
    predicate: buildCriteriaPredicate({ rarities: ["Ancient"] }),
  },
];

export const INITIAL_FILTER_LINES: FilterLine[] = [...STARTER_RARITY_FILTERS];
