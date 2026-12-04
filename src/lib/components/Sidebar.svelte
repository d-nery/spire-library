<script lang="ts">
  import type { PoolKey, FilterLine } from "../types";
  import { POOL_ORDER, POOL_METADATA, INITIAL_VISIBLE_POOLS, STARTER_RARITY_FILTERS } from "../cardsData";
  import FilterBuilderModal from "./FilterBuilderModal.svelte";

  let {
    visiblePools = $bindable<PoolKey[]>(INITIAL_VISIBLE_POOLS),
    activeLines = $bindable<FilterLine[]>([]),
    isCollapsed = $bindable(false),
    showUpgraded = $bindable(false),
    showMultiplayer = $bindable(true),
    onResetZoom = () => {},
  } = $props();

  let isModalOpen = $state(false);

  function togglePool(pool: PoolKey) {
    if (visiblePools.includes(pool)) {
      if (visiblePools.length > 1) {
        visiblePools = visiblePools.filter((p) => p !== pool);
      }
    } else {
      visiblePools = [...visiblePools, pool];
    }
  }

  function addCustomFilter(filter: FilterLine) {
    activeLines = [...activeLines, filter];
  }

  function removeFilterLine(id: string) {
    if (activeLines.length > 1) {
      activeLines = activeLines.filter((l) => l.id !== id);
    }
  }

  function resetToDefaults() {
    visiblePools = [...INITIAL_VISIBLE_POOLS];
    activeLines = [...STARTER_RARITY_FILTERS];
    showUpgraded = false;
    showMultiplayer = true;
    onResetZoom();
  }
</script>

<button
  onclick={() => (isCollapsed = !isCollapsed)}
  class="fixed top-4 z-50 p-2.5 sts-bevel-btn group transition-all duration-300"
  style="left: {isCollapsed ? '16px' : '302px'};"
  title={isCollapsed ? "Open Filter Panel" : "Close Filter Panel"}
  aria-label={isCollapsed ? "Open Filter Panel" : "Close Filter Panel"}
>
  <img
    src="/icons/filter.png"
    alt="Filter"
    class="w-6 h-6 object-contain transition-transform duration-150 group-hover:scale-110"
  />
</button>

<aside
  class="fixed top-0 left-0 bottom-0 z-40 flex flex-col sts-sidebar-surface transition-all duration-300 ease-in-out select-none overflow-hidden"
  style="width: {isCollapsed ? '0px' : '290px'}; opacity: {isCollapsed ? 0 : 1}; pointer-events: {isCollapsed ? 'none' : 'auto'};"
>
  <div class="flex-1 overflow-y-auto px-4 py-5 space-y-5 min-w-[288px]">
    <section class="space-y-2.5">
      <div class="sts-header-bar px-3 py-1.5 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="text-[#e5c158] font-bold text-base tracking-wide sts-text-outline">Card Pools</span>
          <img src="/ui/sort_descending.webp" alt="" class="w-3.5 h-3.5 object-contain opacity-90" />
        </div>
        <span class="text-sm font-bold text-[#fff6e0] sts-text-outline-sm">{visiblePools.length}</span>
      </div>

      <div class="grid grid-cols-4 gap-2 px-0.5 pt-0.5">
        {#each POOL_ORDER as pool}
          {@const meta = POOL_METADATA[pool]}
          {@const isVisible = visiblePools.includes(pool)}
          <button
            onclick={() => togglePool(pool)}
            class="h-12 flex items-center justify-center relative group
              {isVisible ? 'sts-bevel-btn is-active' : 'sts-socket opacity-45 grayscale hover:opacity-85 hover:grayscale-0'}"
            title={meta.name}
          >
            <img
              src={meta.icon}
              alt={meta.name}
              class="w-7 h-7 object-contain transition-transform duration-150 group-hover:scale-110 drop-shadow-[0_2px_2px_rgba(0,0,0,0.75)]"
            />
          </button>
        {/each}
      </div>
    </section>

    <section class="space-y-2.5">
      <div class="sts-header-bar px-3 py-1.5 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="text-[#e5c158] font-bold text-base tracking-wide sts-text-outline">Filter Lines</span>
          <img src="/ui/sort_descending.webp" alt="" class="w-3.5 h-3.5 object-contain opacity-90" />
        </div>
        <span class="text-sm font-bold text-[#fff6e0] sts-text-outline-sm">{activeLines.length}</span>
      </div>

      <div class="space-y-1.5">
        {#each activeLines as line (line.id)}
          <div class="sts-slate-plaque flex items-center justify-between px-2 py-0.5 text-sm group">
            <div class="flex items-center gap-2 truncate">
              <span class="w-1.5 h-4 rounded-sm bg-[#e5c158] border border-[#081014] shrink-0"></span>
              <span class="font-semibold text-[#fff6e0] sts-text-outline-sm truncate">{line.label}</span>
            </div>

            {#if activeLines.length > 1}
              <button
                onclick={() => removeFilterLine(line.id)}
                class="ml-1 shrink-0 w-6 h-6 flex items-center justify-center opacity-75 hover:opacity-100 hover:scale-110 transition-all"
                title="Remove Filter Line"
                aria-label="Remove {line.label}"
              >
                <img src="/ui/delete_button.webp" alt="Remove" class="w-5 h-5 object-contain" />
              </button>
            {/if}
          </div>
        {/each}
      </div>

      <div class="pt-1">
        <button
          onclick={() => (isModalOpen = true)}
          class="w-full py-2.5 sts-bevel-btn is-active flex items-center justify-center gap-2 px-4 text-sm font-bold text-[#e5c158] sts-text-outline tracking-wide"
        >
          <img src="/icons/filter.png" alt="" class="w-4 h-4 object-contain" />
          <span>Add Custom Filter Row</span>
        </button>
      </div>
    </section>

    <section class="space-y-2.5">
      <div class="sts-header-bar px-3 py-1.5 flex items-center gap-2">
        <span class="text-[#e5c158] font-bold text-base tracking-wide sts-text-outline">Options</span>
      </div>

      <div class="space-y-2 px-1 pt-0.5">
        <label for="show-multiplayer-checkbox" class="flex items-center gap-2.5 py-1 group select-none">
          <input id="show-multiplayer-checkbox" type="checkbox" bind:checked={showMultiplayer} class="sr-only" />
          <img
            src={showMultiplayer ? "/ui/checkbox_ticked.webp" : "/ui/checkbox_unticked.webp"}
            alt=""
            class="w-6 h-6 object-contain shrink-0 transition-transform duration-100 group-hover:scale-105"
          />
          <span class="text-[15px] font-bold text-[#e5c158] sts-text-outline">Multiplayer Cards</span>
        </label>

        <label for="show-upgraded-checkbox" class="flex items-center gap-2.5 py-1 group select-none">
          <input id="show-upgraded-checkbox" type="checkbox" bind:checked={showUpgraded} class="sr-only" />
          <img
            src={showUpgraded ? "/ui/checkbox_ticked.webp" : "/ui/checkbox_unticked.webp"}
            alt=""
            class="w-6 h-6 object-contain shrink-0 transition-transform duration-100 group-hover:scale-105"
          />
          <span class="text-[15px] font-bold text-[#e5c158] sts-text-outline">View Upgrades</span>
        </label>
      </div>
    </section>

    <div class="pt-2 -ml-4 pr-8">
      <button
        onclick={resetToDefaults}
        class="w-48 h-12 sts-ribbon-back flex items-center justify-center pr-4 text-sm font-bold text-[#fff6e0] sts-text-outline tracking-wide"
      >
        <span>Reset Defaults</span>
      </button>
    </div>
  </div>

  <footer
    class="shrink-0 min-w-[288px] px-4 py-2.5 border-t border-[#3b6069]/35 bg-[#0a1317]/65 flex items-center justify-between gap-2 text-[11px] leading-snug text-[#7e9ba7]"
  >
    <p>Assets © Mega Crit · Unofficial fan tool.</p>
    <a
      href="https://github.com/d-nery/spire-library"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="GitHub repository"
      title="GitHub repository"
      class="inline-flex items-center justify-center shrink-0 text-[#9ec0cc] hover:text-[#e5c158] transition-colors"
    >
      <svg class="w-4 h-4 fill-current" viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
        />
      </svg>
    </a>
  </footer>
</aside>

<FilterBuilderModal isOpen={isModalOpen} {activeLines} onClose={() => (isModalOpen = false)} onAddFilter={addCustomFilter} />
