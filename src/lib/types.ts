export interface PowerApplied {
  power: string;
  power_key?: string;
  amount?: number;
}

export interface Card {
  id: string;
  name: string;
  cost?: number | string | null;
  is_x_cost?: boolean | null;
  is_x_star_cost?: boolean | null;
  type: string;
  rarity: string;
  target?: string;
  color: string;
  block?: number | string | null;
  hit_count?: number | null;
  powers_applied?: PowerApplied[] | null;
  cards_draw?: boolean | null;
  card_creation?: boolean | null;
  card_choice?: boolean | null;
  energy_gain?: number | null;
  keywords?: string[] | null;
  multiplayer_only?: boolean | null;
}

export type PoolKey =
  | "ironclad"
  | "silent"
  | "regent"
  | "necrobinder"
  | "defect"
  | "fool"
  | "colorless"
  | "event"
  | "curse"
  | "status"
  | "quest";

export interface PoolMeta {
  key: PoolKey;
  name: string;
  color: string;
}

export type EffectId =
  | "drawsCards"
  | "cardCreation"
  | "cardChoice"
  | "gainsEnergy"
  | "multiplayerOnly"
  | "gainsBlock"
  | "aoe"
  | "multiHit";

export interface FilterCriteria {
  rarities?: string[];
  types?: string[];
  costs?: (number | string)[];
  powersApplied?: string[];
  effects?: EffectId[];
  keywords?: string[];
}

export interface FilterLine {
  id: string;
  label: string;
  category: "rarity" | "custom";
  criteria?: FilterCriteria;
  predicate: (card: Card) => boolean;
}
