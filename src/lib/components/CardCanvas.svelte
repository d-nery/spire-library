<script lang="ts">
  import { onMount } from "svelte";
  import type { PoolKey, FilterLine, Card } from "../types";
  import { ALL_CARDS, POOL_METADATA, sortCards, getCardImagePath } from "../cardsData";

  let {
    visiblePools = [] as PoolKey[],
    activeLines = [] as FilterLine[],
    sidebarWidth = 290,
    showUpgraded = false,
    showMultiplayer = true,
  } = $props();

  let zoomLevel = $state(1);

  let canvasContainer: HTMLDivElement;
  let canvasElement: HTMLCanvasElement;

  // Start panX past the 290px sidebar so the first column is unobstructed on initial load
  let panX = $state(340);
  let panY = $state(76);
  let isDragging = $state(false);
  const activePointers = new Map<number, { x: number; y: number }>();
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastPinchDist = 0;

  const imageCache = new Map<string, HTMLImageElement>();
  const loadingSet = new Set<string>();
  const failedSet = new Set<string>();

  const CARD_WIDTH = 160;
  const CARD_HEIGHT = 224;
  const CARD_GAP_X = 14;
  const CARD_GAP_Y = 14;
  const CARDS_PER_ROW = 5;
  const CELL_PADDING_X = 20;
  const CELL_PADDING_Y = 28;
  const COLUMN_WIDTH = CARDS_PER_ROW * CARD_WIDTH + (CARDS_PER_ROW - 1) * CARD_GAP_X + CELL_PADDING_X * 2;
  const COLUMN_GAP = 48;
  const FIRST_COLUMN_X = 64;
  const ROW_TITLE_WIDTH = 44;
  const COLUMN_HEADER_HEIGHT = 64;
  const ROW_GAP = 40;

  let layout = $derived.by(() => {
    let currentY = COLUMN_HEADER_HEIGHT + ROW_GAP;
    const rowLayouts: {
      line: FilterLine;
      y: number;
      height: number;
      cellCards: Record<PoolKey, Card[]>;
    }[] = [];

    for (const line of activeLines) {
      const cellCards = {} as Record<PoolKey, Card[]>;
      let maxCellHeight = 140;

      for (const pool of visiblePools) {
        const matching = ALL_CARDS.filter(
          (c) => c.color === pool && (showMultiplayer || !c.multiplayer_only) && line.predicate(c),
        );
        const sorted = sortCards(matching);
        cellCards[pool] = sorted;

        const rowsNeeded = Math.ceil(sorted.length / CARDS_PER_ROW);
        const cellHeight = rowsNeeded > 0 ? rowsNeeded * CARD_HEIGHT + (rowsNeeded - 1) * CARD_GAP_Y + CELL_PADDING_Y * 2 : 100;

        if (cellHeight > maxCellHeight) {
          maxCellHeight = cellHeight;
        }
      }

      rowLayouts.push({
        line,
        y: currentY,
        height: maxCellHeight,
        cellCards,
      });

      currentY += maxCellHeight + ROW_GAP;
    }

    return {
      totalWidth: FIRST_COLUMN_X + visiblePools.length * (COLUMN_WIDTH + COLUMN_GAP),
      totalHeight: currentY,
      rowLayouts,
    };
  });

  const poolIconCache = new Map<PoolKey, HTMLImageElement>();
  function getPoolIcon(pool: PoolKey): HTMLImageElement | null {
    const meta = POOL_METADATA[pool];
    if (!meta || !meta.icon) {
      return null;
    }
    if (poolIconCache.has(pool)) {
      return poolIconCache.get(pool)!;
    }
    const img = new Image();
    img.src = meta.icon;
    img.onload = () => {
      poolIconCache.set(pool, img);
      requestRender();
    };
    return null;
  }

  let backdropImage: HTMLImageElement | null = null;
  let backdropLoading = false;
  let backdropCanvas: HTMLCanvasElement | null = null;
  let cachedBackdropWidth = 0;
  let cachedBackdropHeight = 0;
  let cachedBackdropHasImg = false;

  function getBackdropImage(): HTMLImageElement | null {
    if (backdropImage) {
      return backdropImage;
    }
    if (!backdropLoading) {
      backdropLoading = true;
      const img = new Image();
      img.src = "/backgrounds/main_menu_bg.webp";
      img.onload = () => {
        backdropImage = img;
        requestRender();
      };
    }
    return null;
  }

  function getBackdropCanvas(width: number, height: number): HTMLCanvasElement {
    const bgImg = getBackdropImage();
    const hasImg = Boolean(bgImg);
    if (backdropCanvas && cachedBackdropWidth === width && cachedBackdropHeight === height && cachedBackdropHasImg === hasImg) {
      return backdropCanvas;
    }

    if (!backdropCanvas) {
      backdropCanvas = document.createElement("canvas");
    }
    backdropCanvas.width = width;
    backdropCanvas.height = height;
    cachedBackdropWidth = width;
    cachedBackdropHeight = height;
    cachedBackdropHasImg = hasImg;

    const bCtx = backdropCanvas.getContext("2d");
    if (!bCtx) {
      return backdropCanvas;
    }

    bCtx.fillStyle = "#091317";
    bCtx.fillRect(0, 0, width, height);

    if (bgImg) {
      bCtx.save();
      const scale = Math.max(width / bgImg.width, height / bgImg.height);
      const drawW = bgImg.width * scale;
      const drawH = bgImg.height * scale;
      const drawX = (width - drawW) / 2;
      const drawY = (height - drawH) / 2;
      bCtx.filter = "saturate(0.45) contrast(1.06)";
      bCtx.globalAlpha = 0.34;
      bCtx.drawImage(bgImg, drawX, drawY, drawW, drawH);
      bCtx.restore();

      bCtx.save();
      bCtx.globalCompositeOperation = "color";
      bCtx.fillStyle = "rgba(20, 74, 86, 0.72)";
      bCtx.fillRect(0, 0, width, height);
      bCtx.restore();
    }

    const cx = width * 0.55;
    const cy = height * 0.45;
    const radius = Math.max(width, height) * 0.78;
    const vignette = bCtx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius);
    vignette.addColorStop(0, "rgba(15, 40, 48, 0.34)");
    vignette.addColorStop(0.65, "rgba(9, 24, 30, 0.70)");
    vignette.addColorStop(1, "rgba(5, 11, 14, 0.92)");
    bCtx.fillStyle = vignette;
    bCtx.fillRect(0, 0, width, height);

    return backdropCanvas;
  }

  function drawOutlinedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fill: string, outlineWidth = 3) {
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.lineWidth = outlineWidth;
    ctx.strokeStyle = "#070e11";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }

  function loadImage(src: string, renderOnError = false): void {
    if (loadingSet.has(src) || failedSet.has(src) || imageCache.has(src)) {
      return;
    }
    loadingSet.add(src);
    const img = new Image();
    img.src = src;
    img.onload = () => {
      imageCache.set(src, img);
      loadingSet.delete(src);
      requestRender();
    };
    img.onerror = () => {
      failedSet.add(src);
      loadingSet.delete(src);
      if (renderOnError) {
        requestRender();
      }
    };
  }

  function getOrLoadImage(card: Card | null | undefined, isUpgraded: boolean): HTMLImageElement | null {
    if (!card || !card.name) {
      return null;
    }

    const primarySrc = getCardImagePath(card, isUpgraded);
    if (!primarySrc) {
      return null;
    }

    if (imageCache.has(primarySrc)) {
      return imageCache.get(primarySrc)!;
    }

    if (failedSet.has(primarySrc)) {
      // Non-upgradable cards (statuses, curses, quests) have no _upg render; fall back to the base image
      if (isUpgraded) {
        const baseSrc = getCardImagePath(card, false);
        if (imageCache.has(baseSrc)) {
          return imageCache.get(baseSrc)!;
        }
        loadImage(baseSrc, false);
      }
      return null;
    }

    loadImage(primarySrc, true);
    return null;
  }

  let animationFrameId: number | null = null;
  function requestRender() {
    if (!animationFrameId) {
      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null;
        renderCanvas();
      });
    }
  }

  export function resetZoomAndPan() {
    zoomLevel = 1;
    panX = sidebarWidth + 50;
    panY = 76;
    requestRender();
  }

  function getPinchState(): { centerX: number; centerY: number; dist: number } | null {
    if (activePointers.size < 2) {
      return null;
    }
    const [p1, p2] = Array.from(activePointers.values());
    return {
      centerX: (p1.x + p2.x) / 2,
      centerY: (p1.y + p2.y) / 2,
      dist: Math.hypot(p2.x - p1.x, p2.y - p1.y),
    };
  }

  function applyZoomAt(newZoom: number, clientX: number, clientY: number) {
    const clampedZoom = Math.min(3, Math.max(0.2, newZoom));
    if (canvasContainer) {
      const rect = canvasContainer.getBoundingClientRect();
      const pointerX = clientX - rect.left;
      const pointerY = clientY - rect.top;
      panX = pointerX - (pointerX - panX) * (clampedZoom / zoomLevel);
      panY = pointerY - (pointerY - panY) * (clampedZoom / zoomLevel);
    }
    zoomLevel = clampedZoom;
    requestRender();
  }

  function handlePointerDown(e: PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1) {
      return;
    }
    canvasContainer?.setPointerCapture?.(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    } else if (activePointers.size === 2) {
      isDragging = true;
      lastPinchDist = getPinchState()?.dist ?? 0;
    }
  }

  function handlePointerMove(e: PointerEvent) {
    if (!activePointers.has(e.pointerId)) {
      return;
    }

    if (activePointers.size >= 2) {
      const prevPinch = getPinchState();
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const nextPinch = getPinchState();
      if (prevPinch && nextPinch && lastPinchDist > 0 && nextPinch.dist > 0) {
        panX += nextPinch.centerX - prevPinch.centerX;
        panY += nextPinch.centerY - prevPinch.centerY;
        applyZoomAt(zoomLevel * (nextPinch.dist / lastPinchDist), nextPinch.centerX, nextPinch.centerY);
        lastPinchDist = nextPinch.dist;
      }
      return;
    }

    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    panX += e.clientX - lastPointerX;
    panY += e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    requestRender();
  }

  function handlePointerUp(e: PointerEvent) {
    activePointers.delete(e.pointerId);
    if (activePointers.size === 1) {
      const remaining = Array.from(activePointers.values())[0];
      lastPointerX = remaining.x;
      lastPointerY = remaining.y;
      lastPinchDist = 0;
    } else if (activePointers.size === 0) {
      isDragging = false;
      lastPinchDist = 0;
    }
  }

  function handleWheel(e: WheelEvent) {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    applyZoomAt(zoomLevel * zoomFactor, e.clientX, e.clientY);
  }

  function renderCanvas() {
    if (!canvasElement || !canvasContainer) {
      return;
    }
    const ctx = canvasElement.getContext("2d");
    if (!ctx) {
      return;
    }

    const width = canvasContainer.clientWidth;
    const height = canvasContainer.clientHeight;
    if (width <= 0 || height <= 0) {
      return;
    }

    if (canvasElement.width !== width || canvasElement.height !== height) {
      canvasElement.width = width;
      canvasElement.height = height;
    }

    ctx.drawImage(getBackdropCanvas(width, height), 0, 0);

    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoomLevel, zoomLevel);

    const viewportTopWorldY = (16 - panY) / zoomLevel;
    let colX = FIRST_COLUMN_X;

    for (let pIdx = 0; pIdx < visiblePools.length; pIdx++) {
      const pool = visiblePools[pIdx];
      const meta = POOL_METADATA[pool];

      for (const row of layout.rowLayouts) {
        const cards = row.cellCards[pool] || [];

        ctx.save();
        ctx.fillStyle = "rgba(15, 25, 30, 0.86)";
        ctx.beginPath();
        ctx.roundRect(colX, row.y, COLUMN_WIDTH, row.height, 10);
        ctx.fill();

        ctx.strokeStyle = "#253c46";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(colX + 1.5, row.y + 1.5, COLUMN_WIDTH - 3, row.height - 3, 9);
        ctx.stroke();

        ctx.strokeStyle = "#070e11";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(colX, row.y, COLUMN_WIDTH, row.height, 10);
        ctx.stroke();

        // Clamp the card count vertically so it remains visible inside tall cells while scrolling
        const cellTopY = row.y + 10;
        const cellBottomY = row.y + row.height - 26;
        const stickyCountY = Math.min(
          Math.max(cellTopY, viewportTopWorldY + COLUMN_HEADER_HEIGHT + 8),
          Math.max(cellTopY, cellBottomY),
        );

        ctx.font = "bold 15px Kreon, Georgia, serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        drawOutlinedText(ctx, `${cards.length}`, colX + 14, stickyCountY, cards.length > 0 ? "#e5c158" : "#617d8a", 3);

        ctx.restore();

        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          const cRow = Math.floor(i / CARDS_PER_ROW);
          const cCol = i % CARDS_PER_ROW;
          const cx = colX + CELL_PADDING_X + cCol * (CARD_WIDTH + CARD_GAP_X);
          const cy = row.y + CELL_PADDING_Y + cRow * (CARD_HEIGHT + CARD_GAP_Y);

          const screenCx = cx * zoomLevel + panX;
          const screenCy = cy * zoomLevel + panY;
          const screenCw = CARD_WIDTH * zoomLevel;
          const screenCh = CARD_HEIGHT * zoomLevel;

          if (screenCx + screenCw < 0 || screenCx > width || screenCy + screenCh < 0 || screenCy > height) {
            continue;
          }

          const img = getOrLoadImage(card, showUpgraded);

          if (img) {
            ctx.drawImage(img, cx, cy, CARD_WIDTH, CARD_HEIGHT);
          } else {
            ctx.save();
            ctx.fillStyle = "#1b272e";
            ctx.strokeStyle = meta.color + "80";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(cx, cy, CARD_WIDTH, CARD_HEIGHT, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#e5c158";
            ctx.font = "bold 13px Kreon, Georgia, serif";
            ctx.textAlign = "center";
            drawOutlinedText(ctx, card.name, cx + CARD_WIDTH / 2, cy + CARD_HEIGHT / 2, "#e5c158", 3);
            ctx.restore();
          }
        }
      }

      colX += COLUMN_WIDTH + COLUMN_GAP;
    }

    // Clamp vertical row headers to the visible edge past the sidebar without leaving the grid bounds
    const worldLeftBoundary = (sidebarWidth + 12 - panX) / zoomLevel;
    const startWorldX = FIRST_COLUMN_X - ROW_TITLE_WIDTH - 12;
    const endWorldX = FIRST_COLUMN_X + visiblePools.length * (COLUMN_WIDTH + COLUMN_GAP) - COLUMN_GAP - ROW_TITLE_WIDTH;

    const finalWorldX = Math.min(Math.max(worldLeftBoundary, startWorldX), Math.max(worldLeftBoundary, endWorldX));

    for (const row of layout.rowLayouts) {
      const screenRowY = row.y * zoomLevel + panY;
      const screenRowH = row.height * zoomLevel;

      if (screenRowY + screenRowH < 0 || screenRowY > height) {
        continue;
      }

      ctx.save();

      const rowGrad = ctx.createLinearGradient(finalWorldX, row.y, finalWorldX + ROW_TITLE_WIDTH, row.y);
      rowGrad.addColorStop(0, "#1e323a");
      rowGrad.addColorStop(1, "#142228");
      ctx.fillStyle = rowGrad;

      ctx.beginPath();
      ctx.roundRect(finalWorldX, row.y, ROW_TITLE_WIDTH, row.height, 9);
      ctx.fill();

      ctx.strokeStyle = "#d4af4c";
      ctx.lineWidth = Math.max(1, 1.5 / zoomLevel);
      ctx.beginPath();
      ctx.roundRect(finalWorldX + 1.5, row.y + 1.5, ROW_TITLE_WIDTH - 3, row.height - 3, 8);
      ctx.stroke();

      ctx.strokeStyle = "#070e11";
      ctx.lineWidth = Math.max(1.5, 2.5 / zoomLevel);
      ctx.beginPath();
      ctx.roundRect(finalWorldX, row.y, ROW_TITLE_WIDTH, row.height, 9);
      ctx.stroke();

      // Clip to the plaque interior so rotated filter names never overflow the row cell
      ctx.beginPath();
      ctx.roundRect(finalWorldX, row.y, ROW_TITLE_WIDTH, row.height, 9);
      ctx.clip();

      const maxAllowedWidth = Math.max(30, row.height - 32);
      let displayLabel = row.line.label.toUpperCase();
      ctx.font = "bold 16px Kreon, Georgia, serif";

      if (ctx.measureText(displayLabel).width > maxAllowedWidth) {
        while (displayLabel.length > 2 && ctx.measureText(displayLabel + "…").width > maxAllowedWidth) {
          displayLabel = displayLabel.slice(0, -1);
        }
        displayLabel += "…";
      }

      const labelWidth = ctx.measureText(displayLabel).width;
      const textMargin = Math.max(16, labelWidth / 2 + 12);

      const minTextY = row.y + textMargin;
      const maxTextY = row.y + row.height - textMargin;
      const viewportCenterY = (height / 2 - panY) / zoomLevel;

      const stickyTextY = minTextY >= maxTextY ? row.y + row.height / 2 : Math.min(Math.max(minTextY, viewportCenterY), maxTextY);

      ctx.save();
      ctx.translate(finalWorldX + ROW_TITLE_WIDTH / 2, stickyTextY);
      ctx.rotate(-Math.PI / 2);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      drawOutlinedText(ctx, displayLabel, 0, 0, "#e5c158", 3.5);

      ctx.restore();
      ctx.restore();
    }

    const maxHeaderY = layout.totalHeight - COLUMN_HEADER_HEIGHT;
    const stickyHeaderY = Math.min(Math.max(0, viewportTopWorldY), maxHeaderY);

    colX = FIRST_COLUMN_X;
    for (let pIdx = 0; pIdx < visiblePools.length; pIdx++) {
      const pool = visiblePools[pIdx];
      const meta = POOL_METADATA[pool];

      ctx.save();
      const hdrGrad = ctx.createLinearGradient(colX, stickyHeaderY, colX, stickyHeaderY + COLUMN_HEADER_HEIGHT);
      hdrGrad.addColorStop(0, "#2a5660");
      hdrGrad.addColorStop(1, "#19353c");
      ctx.fillStyle = hdrGrad;

      ctx.beginPath();
      ctx.roundRect(colX, stickyHeaderY, COLUMN_WIDTH, COLUMN_HEADER_HEIGHT, 9);
      ctx.fill();

      ctx.strokeStyle = "rgba(154, 226, 232, 0.32)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(colX + 2, stickyHeaderY + 2, COLUMN_WIDTH - 4, COLUMN_HEADER_HEIGHT - 4, 7);
      ctx.stroke();

      ctx.strokeStyle = "#070e11";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(colX, stickyHeaderY, COLUMN_WIDTH, COLUMN_HEADER_HEIGHT, 9);
      ctx.stroke();

      const poolIcon = getPoolIcon(pool);
      if (poolIcon) {
        ctx.drawImage(poolIcon, colX + 20, stickyHeaderY + 14, 36, 36);
      }

      ctx.font = "bold 22px Kreon, Georgia, serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      drawOutlinedText(ctx, meta.name.toUpperCase(), colX + (poolIcon ? 66 : 24), stickyHeaderY + 33, "#e5c158", 4);
      ctx.restore();

      colX += COLUMN_WIDTH + COLUMN_GAP;
    }

    ctx.restore();
  }

  $effect(() => {
    void [visiblePools, activeLines, sidebarWidth, zoomLevel, showUpgraded, showMultiplayer];
    requestRender();
  });

  onMount(() => {
    requestRender();
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => requestRender());
    }
    const handleResize = () => requestRender();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  bind:this={canvasContainer}
  onpointerdown={handlePointerDown}
  onpointermove={handlePointerMove}
  onpointerup={handlePointerUp}
  onpointercancel={handlePointerUp}
  onwheel={handleWheel}
  role="region"
  aria-label="Interactive Card Canvas Grid"
  tabindex="0"
  class="relative w-full h-full overflow-hidden bg-[#0a1216] select-none touch-none focus:outline-none {isDragging
    ? 'sts-canvas-grabbing'
    : 'sts-canvas-grab'}"
>
  <canvas bind:this={canvasElement} class="block w-full h-full"></canvas>
</div>
