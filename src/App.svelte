<script lang="ts">
  import Sidebar from "./lib/components/Sidebar.svelte";
  import CardCanvas from "./lib/components/CardCanvas.svelte";
  import type { PoolKey, FilterLine, FilterCriteria } from "./lib/types";
  import { INITIAL_VISIBLE_POOLS, INITIAL_FILTER_LINES, buildCriteriaPredicate } from "./lib/cardsData";

  const STORAGE_KEY_LINES = "spire_library_active_lines";
  const STORAGE_KEY_POOLS = "spire_library_visible_pools";
  const STORAGE_KEY_SHOW_UPGRADED = "spire_library_show_upgraded";
  const STORAGE_KEY_SHOW_MULTIPLAYER = "spire_library_show_multiplayer";

  interface StoredFilterLine {
    id?: string;
    label?: string;
    category?: "rarity" | "custom";
    criteria?: FilterCriteria;
  }

  function readStorage<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        return JSON.parse(raw) as T;
      }
    } catch {
      // Ignore corrupt or blocked storage entries
    }
    return fallback;
  }

  function writeStorage(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota or private-browsing storage failures
    }
  }

  function loadSavedActiveLines(): FilterLine[] {
    const parsed = readStorage<StoredFilterLine[]>(STORAGE_KEY_LINES, []);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...INITIAL_FILTER_LINES];
    }

    return parsed.map((item) => ({
      id: item.id || `line-${Date.now()}`,
      label: item.label || "Filter Line",
      category: item.category || "custom",
      criteria: item.criteria || {},
      predicate: buildCriteriaPredicate(item.criteria || {}),
    }));
  }

  function loadSavedVisiblePools(): PoolKey[] {
    const parsed = readStorage<PoolKey[]>(STORAGE_KEY_POOLS, []);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...INITIAL_VISIBLE_POOLS];
  }

  let visiblePools = $state<PoolKey[]>(loadSavedVisiblePools());
  let activeLines = $state<FilterLine[]>(loadSavedActiveLines());
  let isCollapsed = $state(false);
  let showUpgraded = $state<boolean>(readStorage(STORAGE_KEY_SHOW_UPGRADED, false));
  let showMultiplayer = $state<boolean>(readStorage(STORAGE_KEY_SHOW_MULTIPLAYER, true));

  let sidebarWidth = $derived(isCollapsed ? 0 : 290);

  let canvasRef: CardCanvas;

  $effect(() => {
    writeStorage(
      STORAGE_KEY_LINES,
      activeLines.map(({ id, label, category, criteria }) => ({ id, label, category, criteria })),
    );
  });

  $effect(() => {
    writeStorage(STORAGE_KEY_POOLS, visiblePools);
  });

  $effect(() => {
    writeStorage(STORAGE_KEY_SHOW_UPGRADED, showUpgraded);
  });

  $effect(() => {
    writeStorage(STORAGE_KEY_SHOW_MULTIPLAYER, showMultiplayer);
  });
</script>

<div class="relative w-screen h-screen overflow-hidden bg-[#0a1216] flex">
  <Sidebar
    bind:visiblePools
    bind:activeLines
    bind:isCollapsed
    bind:showUpgraded
    bind:showMultiplayer
    onResetZoom={() => canvasRef?.resetZoomAndPan()}
  />

  <main class="flex-1 w-full h-full relative">
    <CardCanvas bind:this={canvasRef} {visiblePools} {activeLines} {sidebarWidth} {showUpgraded} {showMultiplayer} />
  </main>
</div>
