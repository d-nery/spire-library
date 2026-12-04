<script lang="ts">
  import type { FilterLine, FilterCriteria, EffectId } from "../types";
  import {
    ALL_CARDS,
    AVAILABLE_RARITIES,
    AVAILABLE_TYPES,
    AVAILABLE_COSTS,
    AVAILABLE_POWERS,
    AVAILABLE_EFFECTS,
    AVAILABLE_KEYWORDS,
    buildCriteriaPredicate,
  } from "../cardsData";

  let {
    isOpen = false,
    activeLines = [] as FilterLine[],
    onClose = () => {},
    onAddFilter = (filter: FilterLine) => {},
  } = $props();

  let customTitle = $state("");
  let selectedRarities = $state<string[]>([]);
  let selectedTypes = $state<string[]>([]);
  let selectedCosts = $state<(number | string)[]>([]);
  let selectedPowers = $state<string[]>([]);
  let selectedEffects = $state<EffectId[]>([]);
  let selectedKeywords = $state<string[]>([]);

  const TYPE_ICONS: Record<string, string> = {
    Attack: "/ui/type_sort_attack.webp",
    Skill: "/ui/type_sort_skill.webp",
    Power: "/ui/type_sort_power.webp",
    Status: "/ui/type_sort_other.webp",
    Curse: "/ui/type_sort_other.webp",
    Quest: "/ui/type_sort_other.webp",
  };

  const RARITY_TEXT_CLASSES: Record<string, string> = {
    Basic: "text-[#fff6e0]",
    Common: "text-[#fff6e0]",
    Uncommon: "text-[#7be3f0]",
    Rare: "text-[#e5c158]",
    Ancient: "text-[#f093d5]",
    Event: "text-[#89e0a6]",
    Token: "text-[#c2a8f0]",
    Status: "text-[#b7c7cf]",
    Curse: "text-[#cf8a96]",
  };

  let criteria = $derived<FilterCriteria>({
    rarities: selectedRarities,
    types: selectedTypes,
    costs: selectedCosts,
    powersApplied: selectedPowers,
    effects: selectedEffects,
    keywords: selectedKeywords,
  });

  let predicate = $derived(buildCriteriaPredicate(criteria));
  let matchingCount = $derived(ALL_CARDS.filter((c) => predicate(c)).length);

  function getNormalizedCriteriaKey(c?: FilterCriteria): string {
    if (!c) {
      return "";
    }
    const norm = (arr?: (string | number)[]) => (arr && arr.length > 0 ? [...arr].map(String).sort().join(",") : "");
    return [norm(c.rarities), norm(c.types), norm(c.costs), norm(c.powersApplied), norm(c.effects), norm(c.keywords)].join("|");
  }

  let matchingCardIds = $derived(
    ALL_CARDS.filter((c) => predicate(c))
      .map((c) => c.id)
      .sort()
      .join(","),
  );

  let isAlreadyPresent = $derived.by(() => {
    const currentKey = getNormalizedCriteriaKey(criteria);
    if (!currentKey || currentKey === "|||||") {
      return false;
    }

    return activeLines.some((line) => {
      if (line.criteria && getNormalizedCriteriaKey(line.criteria) === currentKey) {
        return true;
      }
      if (line.predicate) {
        const lineCardIds = ALL_CARDS.filter((c) => line.predicate(c))
          .map((c) => c.id)
          .sort()
          .join(",");
        if (lineCardIds && lineCardIds === matchingCardIds) {
          return true;
        }
      }
      return false;
    });
  });

  let isCreateDisabled = $derived(matchingCount === 0 || isAlreadyPresent);

  let generatedTitle = $derived.by(() => {
    if (customTitle.trim()) {
      return customTitle.trim();
    }

    const parts: string[] = [];
    if (selectedRarities.length > 0) {
      parts.push(selectedRarities.join("/"));
    }
    if (selectedTypes.length > 0) {
      parts.push(selectedTypes.join("/"));
    }
    if (selectedCosts.length > 0) {
      parts.push(`Cost ${selectedCosts.join("/")}`);
    }
    if (selectedPowers.length > 0) {
      parts.push(`Applies ${selectedPowers.join("/")}`);
    }
    if (selectedEffects.length > 0) {
      const labels = selectedEffects.map((e) => AVAILABLE_EFFECTS.find((x) => x.id === e)?.label).filter(Boolean);
      parts.push(labels.join("/"));
    }
    if (selectedKeywords.length > 0) {
      parts.push(`[${selectedKeywords.join("/")}]`);
    }

    return parts.length > 0 ? parts.join(" • ") : "Custom Filter";
  });

  function toggleArrayItem<T>(arr: T[], item: T): T[] {
    return arr.includes(item) ? arr.filter((i) => i !== item) : [...arr, item];
  }

  function handleReset() {
    customTitle = "";
    selectedRarities = [];
    selectedTypes = [];
    selectedCosts = [];
    selectedPowers = [];
    selectedEffects = [];
    selectedKeywords = [];
  }

  function handleCreate() {
    if (isCreateDisabled) {
      return;
    }

    const finalFilter: FilterLine = {
      id: `custom-${Date.now()}`,
      label: generatedTitle,
      category: "custom",
      criteria: { ...criteria },
      predicate,
    };

    onAddFilter(finalFilter);
    handleReset();
    onClose();
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (isOpen && e.key === "Escape") {
      onClose();
    }
  }}
/>

{#if isOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    onclick={(e) => {
      if (e.target === e.currentTarget) {
        onClose();
      }
    }}
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050a0d]/80 select-none"
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create Custom Filter Row"
      class="relative w-full max-w-2xl sts-popup-panel flex flex-col max-h-[86vh]"
    >
      <div class="pb-3 mb-3 border-b-2 border-[#081014]/60 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 sts-bevel-btn flex items-center justify-center p-1.5">
            <img src="/icons/filter.png" alt="Filter" class="w-5 h-5 object-contain" />
          </div>
          <h2 class="text-xl font-bold text-[#e5c158] sts-text-outline tracking-wide">Create Custom Filter Row</h2>
        </div>

        <button
          type="button"
          onclick={onClose}
          class="w-8 h-8 sts-bevel-btn flex items-center justify-center text-[#fff6e0] hover:text-[#e5c158] font-bold text-base sts-text-outline-sm"
          aria-label="Close modal"
        >
          ✕
        </button>
      </div>

      <div class="flex-1 overflow-y-auto pr-2 space-y-4">
        <div class="space-y-1.5">
          <label
            for="filter-title-input"
            class="text-xs font-bold text-[#e5c158] uppercase tracking-wider sts-text-outline-sm block"
          >
            Custom Row Title (Optional)
          </label>
          <input
            id="filter-title-input"
            type="text"
            bind:value={customTitle}
            placeholder={generatedTitle}
            class="w-full px-3.5 py-2 rounded-md bg-[#121c21] border-2 border-[#081014] shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] text-sm text-[#fff6e0] placeholder-[#748e99] focus:outline-none focus:border-[#e5c158] transition-colors"
          />
        </div>

        <div class="space-y-2 bg-[#131e24]/85 border-2 border-[#081014] rounded-md p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]">
          <div class="sts-header-bar px-2.5 py-1 flex items-center gap-2">
            <span class="text-xs font-bold text-[#e5c158] uppercase tracking-wider sts-text-outline-sm">1. Card Rarity</span>
          </div>
          <div class="flex flex-wrap gap-2 pt-0.5">
            {#each AVAILABLE_RARITIES as rarity}
              {@const isSelected = selectedRarities.includes(rarity)}
              <button
                type="button"
                aria-pressed={isSelected}
                onclick={() => (selectedRarities = toggleArrayItem(selectedRarities, rarity))}
                class="px-2.5 py-1 text-xs font-bold flex items-center
                  {isSelected ? 'sts-bevel-btn is-active' : 'sts-socket text-[#8ba5b2] hover:text-[#fff6e0]'}"
              >
                <span class="{isSelected ? (RARITY_TEXT_CLASSES[rarity] ?? 'text-[#fff6e0]') : ''} sts-text-outline-sm"
                  >{rarity}</span
                >
              </button>
            {/each}
          </div>
        </div>

        <div class="space-y-2 bg-[#131e24]/85 border-2 border-[#081014] rounded-md p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]">
          <div class="sts-header-bar px-2.5 py-1 flex items-center gap-2">
            <span class="text-xs font-bold text-[#e5c158] uppercase tracking-wider sts-text-outline-sm">2. Card Type</span>
          </div>
          <div class="flex flex-wrap gap-2 pt-0.5">
            {#each AVAILABLE_TYPES as type}
              {@const isSelected = selectedTypes.includes(type)}
              <button
                type="button"
                aria-pressed={isSelected}
                onclick={() => (selectedTypes = toggleArrayItem(selectedTypes, type))}
                class="px-3 py-1.5 text-xs font-bold flex items-center gap-2
                  {isSelected ? 'sts-bevel-btn is-active text-[#e5c158]' : 'sts-socket text-[#9cb4bf] hover:text-[#fff6e0]'}"
              >
                <img src={TYPE_ICONS[type] ?? "/ui/type_sort_other.webp"} alt="" class="w-4 h-4 object-contain" />
                <span class="sts-text-outline-sm">{type}</span>
              </button>
            {/each}
          </div>
        </div>

        <div class="space-y-2 bg-[#131e24]/85 border-2 border-[#081014] rounded-md p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]">
          <div class="sts-header-bar px-2.5 py-1 flex items-center gap-2">
            <img src="/ui/ironclad_energy_icon.webp" alt="" class="w-4 h-4 object-contain" />
            <span class="text-xs font-bold text-[#e5c158] uppercase tracking-wider sts-text-outline-sm">3. Energy Cost</span>
          </div>
          <div class="flex flex-wrap gap-2 pt-0.5">
            {#each AVAILABLE_COSTS as cost}
              {@const isSelected = selectedCosts.includes(cost)}
              <button
                type="button"
                aria-pressed={isSelected}
                onclick={() => (selectedCosts = toggleArrayItem(selectedCosts, cost))}
                class="min-w-[54px] px-3 py-1.5 text-sm font-bold flex items-center justify-center
                  {isSelected
                  ? 'sts-bevel-btn is-active text-[#e5c158]'
                  : 'sts-bevel-btn text-[#fff6e0] opacity-75 hover:opacity-100'}"
              >
                <span class="sts-text-outline-sm">{cost}</span>
              </button>
            {/each}
          </div>
        </div>

        <div class="space-y-2 bg-[#131e24]/85 border-2 border-[#081014] rounded-md p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]">
          <div class="sts-header-bar px-2.5 py-1 flex items-center gap-2">
            <span class="text-xs font-bold text-[#e5c158] uppercase tracking-wider sts-text-outline-sm">4. Powers Applied</span>
          </div>
          <div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1 pt-0.5">
            {#each AVAILABLE_POWERS as power}
              {@const isSelected = selectedPowers.includes(power)}
              <button
                type="button"
                aria-pressed={isSelected}
                onclick={() => (selectedPowers = toggleArrayItem(selectedPowers, power))}
                class="px-2.5 py-1 text-xs font-bold flex items-center
                  {isSelected ? 'sts-bevel-btn is-active text-[#e5c158]' : 'sts-socket text-[#9cb4bf] hover:text-[#fff6e0]'}"
              >
                <span class="sts-text-outline-sm">{power}</span>
              </button>
            {/each}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div
            class="space-y-2 bg-[#131e24]/85 border-2 border-[#081014] rounded-md p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]"
          >
            <div class="sts-header-bar px-2.5 py-1 flex items-center gap-1.5">
              <img src="/ui/card_icon.webp" alt="" class="w-3.5 h-3.5 object-contain" />
              <span class="text-xs font-bold text-[#e5c158] uppercase tracking-wider sts-text-outline-sm">5. Effects</span>
            </div>
            <div class="flex flex-wrap gap-1.5 pt-0.5">
              {#each AVAILABLE_EFFECTS as eff}
                {@const isSelected = selectedEffects.includes(eff.id)}
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onclick={() => (selectedEffects = toggleArrayItem(selectedEffects, eff.id))}
                  class="px-2.5 py-1 text-xs font-bold flex items-center
                    {isSelected ? 'sts-bevel-btn is-active text-[#e5c158]' : 'sts-socket text-[#9cb4bf] hover:text-[#fff6e0]'}"
                >
                  <span class="sts-text-outline-sm">{eff.label}</span>
                </button>
              {/each}
            </div>
          </div>

          <div
            class="space-y-2 bg-[#131e24]/85 border-2 border-[#081014] rounded-md p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]"
          >
            <div class="sts-header-bar px-2.5 py-1 flex items-center gap-1.5">
              <img src="/ui/star_icon.webp" alt="" class="w-3.5 h-3.5 object-contain" />
              <span class="text-xs font-bold text-[#e5c158] uppercase tracking-wider sts-text-outline-sm">6. Keywords</span>
            </div>
            <div class="flex flex-wrap gap-1.5 pt-0.5">
              {#each AVAILABLE_KEYWORDS as kw}
                {@const isSelected = selectedKeywords.includes(kw)}
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onclick={() => (selectedKeywords = toggleArrayItem(selectedKeywords, kw))}
                  class="px-2.5 py-1 text-xs font-bold flex items-center
                    {isSelected ? 'sts-bevel-btn is-active text-[#e5c158]' : 'sts-socket text-[#9cb4bf] hover:text-[#fff6e0]'}"
                >
                  <span class="sts-text-outline-sm">{kw}</span>
                </button>
              {/each}
            </div>
          </div>
        </div>
      </div>

      <div class="pt-3 mt-3 border-t-2 border-[#081014]/60 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <button
            type="button"
            onclick={handleReset}
            class="px-3 py-1.5 sts-bevel-btn text-xs font-bold text-[#fff6e0] sts-text-outline-sm"
          >
            Clear
          </button>

          {#if matchingCount === 0}
            <span
              class="text-xs font-bold text-[#ff8787] bg-[#361316]/90 border-2 border-[#081014] px-2.5 py-1 rounded-md sts-text-outline-sm"
            >
              0 matching cards
            </span>
          {:else if isAlreadyPresent}
            <span
              class="text-xs font-bold text-[#ffd26b] bg-[#36270e]/90 border-2 border-[#081014] px-2.5 py-1 rounded-md sts-text-outline-sm"
            >
              Identical row already exists
            </span>
          {:else}
            <span class="text-sm font-bold text-[#fff6e0] sts-text-outline-sm">
              <strong class="text-[#e5c158]">{matchingCount}</strong> matching cards
            </span>
          {/if}
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            onclick={onClose}
            class="w-28 h-11 sts-ribbon-cancel flex items-center justify-center text-sm font-bold text-[#fff6e0] sts-text-outline"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isCreateDisabled}
            onclick={handleCreate}
            class="w-36 h-11 sts-ribbon-confirm flex items-center justify-center text-sm font-bold sts-text-outline
              {isCreateDisabled ? 'opacity-45 grayscale text-[#9ab0bc]' : 'text-[#e5c158]'}"
          >
            Add Row
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}
