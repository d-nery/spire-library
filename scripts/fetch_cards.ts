import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = path.resolve(import.meta.dir, "..");
const CARDS_JSON_PATH = path.join(ROOT_DIR, "cards.json");

const API_VERSION = "v0.114.0";
const CDN_VERSION = "0.114.0";
const forceRefresh = process.argv.includes("--force");

let all_cards: any[];

if (fs.existsSync(CARDS_JSON_PATH) && !process.argv.includes("--fetch-cards")) {
  console.log("Loading cards from local cards.json");
  all_cards = await Bun.file(CARDS_JSON_PATH).json();
} else {
  console.log(`Fetching all cards (${API_VERSION}) from API...`);
  const req = await fetch(`https://spire-codex.com/api/cards?lang=eng&version=${API_VERSION}`);

  if (!req.ok) {
    console.log("Error fetching cards");
    process.exit(1);
  }

  all_cards = await req.json();
  await Bun.write(CARDS_JSON_PATH, JSON.stringify(all_cards, null, 4));
}

const tasks: Array<{ dest: string; url: string }> = [];

for (const card of all_cards) {
  const color = ((card.color as string) || "colorless").toLowerCase();
  const colorDir = path.join(ROOT_DIR, "public", "cards", color);

  if (!fs.existsSync(colorDir)) {
    fs.mkdirSync(colorDir, { recursive: true });
  }

  const normName = (card.name as string).toLowerCase().replaceAll(" ", "_");
  const cdnSlug = ((card.id as string) || normName).toLowerCase();

  for (const [i, suffix] of [
    [0, ".webp"],
    [1, "_upg.webp"],
  ] as const) {
    const filename = normName + suffix;
    const dest = path.join(colorDir, filename);

    if (!forceRefresh && fs.existsSync(dest)) {
      continue;
    }

    const apiUrl = i === 1 ? card.image_url_card_upg : card.image_url_card;
    const cdnUrl = `https://cdn.spire-codex.com/cards-full/beta/${CDN_VERSION}/${cdnSlug}${suffix}`;
    const url = apiUrl && !apiUrl.includes("/stable/") ? apiUrl : cdnUrl;

    tasks.push({ dest, url });
  }
}

console.log(`Downloading ${tasks.length} card images...`);

const CONCURRENCY = 16;
let downloaded = 0;
let missing = 0;
let cursor = 0;

async function worker() {
  while (cursor < tasks.length) {
    const task = tasks[cursor++];
    try {
      const response = await fetch(task.url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) {
        missing++;
        continue;
      }
      await Bun.write(task.dest, response);
      downloaded++;
    } catch {
      missing++;
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
console.log(`Downloaded ${downloaded} images (${missing} unavailable/404).`);
