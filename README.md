# WhatsApp All-in-One Data Assistant Bot

Production-grade WhatsApp bot (Node.js + whatsapp-web.js, CommonJS) that provides wizard-driven and CLI-style data requests, pluggable scraping, async job queue, AI summarization/vision, and DOI PDF delivery.

## Features

- Wizard mode (state machine) + CLI commands
- Provider router with `--provider` override and pagination (`!next`)
- Smart dedupe + relevance scoring
- Watch mode (daily/weekly notifications)
- Cache + circuit breaker for provider resilience
- Async job queue with persistence (JSON store) and resume after restart
- Output formats: JSON, JSONL, CSV, TSV, HTML, Excel (XLSX), SQL, TXT
- Image download policy: only JPG/PNG (auto convert from WEBP/GIF/SVG)
- Image providers opt-in (Google Images API, X API, Pixiv OAuth)
- Only official APIs for Google/X/Pixiv (no ToS-violating scraping)
- Paper downloader (DOI/arXiv/PMID/PMCID/URL) with legal OA-only PDF delivery
- AI chat, summary, and vision analysis (with safety filters)
- Privacy controls + allowlist/denylist for users/groups
- Language toggle via `!lang id|en`

## Requirements

- Node.js LTS (>= 18)
- WhatsApp account for QR login

## Installation

```bash
npm install
```

Create env file:

```bash
cp .env.example .env
```

Fill API keys and limits in `.env`.

## Run

```bash
npm start
```

Scan the QR code shown in the terminal using WhatsApp.

## Commands

```text
/menu
/menu short | /menu full | /menu <section>
/how | /how <topic>
/help
/scrape <keyword> --type images|papers|datasets|general --format json|jsonl|csv|tsv|html|excel|sql|txt --limit 10 --delivery dm|group --ai summary --image-mode meta|files|both
/paper <identifier>
/resolve <identifier>
/send <jobId>
/compress <jobId>
/status <jobId>
/next <jobId>
/continue <jobId> --page 3
/cancel <jobId>
/history
/watch <keyword> --type papers|datasets --every daily|weekly
/watches
/unwatch <watchId>
/ai <question>
/settings
/lang id|en
/health
```

Examples:

```text
/scrape "graph neural networks" --type papers --limit 5
/scrape "jakarta skyline" --type images --format excel
/scrape "open data covid" --type datasets --ai summary
/scrape "space nebula" --type images --provider google_images --image-mode meta --format json
/scrape "cats" --type images --provider x_images --image-mode meta
/scrape "illustration sunset" --type images --provider pixiv --image-mode meta
/paper 10.1038/s41586-020-2649-2
/next J12345
/watch "graph neural networks" --type papers --every weekly
/lang en
```

Common flags:

```text
--provider auto|id
--provider-fallback true|false
--type images|papers|datasets|general
--format json|jsonl|csv|tsv|html|excel|sql|txt
--limit <n>
--delivery dm|group
--page <n>
--cursor <token>
--ai summary
--dedupe off|exact|smart
--sort relevance|recency|citations
--image-mode meta|files|both (images)
--max-image-mb <n>
--max-total-mb <n>
```

## Wizard Mode

Send a greeting or natural request such as:

- "hai"
- "carikan data tentang climate change"

Wizard flow:

1. Ask intent (Images/Papers/Datasets/General)
2. Ask keyword
3. Ask format
4. Ask provider (optional)
5. Ask delivery (group vs DM if in group)
6. Ask limit
7. Confirm

You can cancel anytime with `cancel` or `batal`.

## AI Features

- Group chat AI: mention the bot and ask a question (non-command).
- Summarization: add `--ai summary` to scrape command.
- Vision: reply to an image and send `!analyze` or `!analisa`.

## Watch Mode

Use `!watch` to subscribe to daily/weekly updates for papers or datasets. The bot will notify you only when new items appear.

## Paper Downloader (PDF)

Gunakan `!paper <identifier>` untuk mengunduh PDF secara legal (open-access/preprint). Identifier yang didukung:
DOI, arXiv, PMID/PMCID, URL publisher, Handle, Zenodo, OSF, HAL, SSRN, RePEc, ISBN/ISSN (mode discovery).

Jika tidak ada OA PDF, bot mengirim metadata + link resmi (tanpa bypass paywall). Jika file terlalu besar, bot akan meminta konfirmasi `!send <jobId>` atau `!compress <jobId>`.

## Job Store & Outputs

- Jobs stored in `jobs/<jobId>.json`
- Output files stored in `outputs/<jobId>/`
- Outputs older than 3 days are auto-cleaned (configurable via `.env`)
- Untuk `images` di grup, default metadata-only. Gunakan `--image-mode files|both` jika ingin file gambar.

Artifacts:

- `raw.json`
- `result.<ext>`
- `summary.txt` (if AI summary)
- `paper.pdf` (if DOI found)
- `bundle.zip` (if packaging triggered)

## Docker

```bash
docker build -t wa-data-assistant .

docker run -it --rm \
  -v $PWD/auth:/app/auth \
  -v $PWD/jobs:/app/jobs \
  -v $PWD/outputs:/app/outputs \
  -v $PWD/watches:/app/watches \
  -v $PWD/reports:/app/reports \
  -v $PWD/cache:/app/cache \
  -v $PWD/locales:/app/locales \
  -v $PWD/.env:/app/.env \
  wa-data-assistant
```

For docker-compose:

```bash
docker compose up --build
```

## Design Notes

- Architecture follows Service-Repository pattern.
- Providers are pluggable; `scrapeEngine` picks by priority and throttles each provider.
- Wizard is a state machine with per-user session and timeout.
- Job queue uses Bottleneck and persists job state to JSON files.

## Troubleshooting

- If providers fail, check API keys in `.env`.
- If bot does not respond in group, mention it or use a command.
- For Puppeteer issues in Linux/Docker, install Chromium dependencies or run with appropriate flags.
- Untuk general scraping via Puppeteer, aktifkan `ENABLE_PUPPETEER_GENERAL=true` dan set `BRAVE_EXECUTABLE`/`PUPPETEER_EXECUTABLE`.
- Jika PDF terlalu besar, bot akan meminta konfirmasi `!send <jobId>` atau `!compress <jobId>`.
 - Jika bot stuck CONNECTED, hapus `.wwebjs_cache/` lalu `auth/` dan scan QR ulang.
 - Coba set `WEB_VERSION_CACHE=remote` + `WEB_VERSION_REMOTE_PATH` untuk mengunci versi WhatsApp Web.
 - Gunakan `/health` untuk status bot.
 - Jika masih stuck, coba browser Chrome dengan `PUPPETEER_EXECUTABLE` atau naikkan `AUTH_TIMEOUT_MS`.

## Image Providers (Opt-in)

Provider berikut nonaktif by default dan butuh API/OAuth:
- Google Images: `ENABLE_GOOGLE_IMAGES=true`, `GOOGLE_CSE_API_KEY`, `GOOGLE_CSE_CX`
- X Images: `ENABLE_X_IMAGES=true`, `X_BEARER_TOKEN`
- Pixiv: `ENABLE_PIXIV=true`, `PIXIV_CLIENT_ID`, `PIXIV_REFRESH_TOKEN` (opsional `PIXIV_CLIENT_SECRET`)
- Token Pixiv disimpan di `PIXIV_TOKEN_STORE` (default `cache/pixiv-token.json`).

## Testing

```bash
npm test
```
