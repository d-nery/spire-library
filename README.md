# Spire Library

An interactive card matrix and filter explorer for _Slay the Spire II_.

## Development

```sh
bun install
bun run dev
```

### Scripts

- `bun run dev` — Start the Vite development server
- `bun run build` — Build static production output to `dist/`
- `bun run preview` — Preview the production build locally
- `bun run check` — Run TypeScript typechecking, `oxlint`, and `oxfmt --check`
- `bun run fmt` — Format source files with `oxfmt`
- `bun run fetch-cards` — Download card renders (pass `--fetch-cards` to refresh `cards.json` from the API, `--force` to re-download images)
- `bun run process-cards` — Normalize pool mappings, effect flags, and prune unused fields in `cards.json`

## Attributions

- **Mega Crit** — _Slay the Spire II_, card designs, card art, icons, and UI sprites.
- **Spire Codex** ([spire-codex.com](https://spire-codex.com)) — Structured card metadata API and card render CDN.
