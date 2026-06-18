const config = require('../../config');
const {
  header,
  separator,
  section,
  bullets,
  examples,
  actions,
  footer,
  splitToTwo
} = require('./style');

const TOPICS = [
  { key: 'wizard', title: 'Wizard Mode (interactive flow)', keywords: ['wizard', 'flow', 'interactive'] },
  { key: 'cli', title: 'CLI Commands (power user mode)', keywords: ['cli', 'commands', 'command'] },
  { key: 'providers', title: 'Scraping Types & Providers', keywords: ['providers', 'provider', 'types', 'scraping'] },
  { key: 'pagination', title: 'Pagination & Continuation', keywords: ['pagination', 'next', 'cursor', 'page'] },
  { key: 'doi', title: 'Download Paper (PDF)', keywords: ['doi', 'pdf', 'paper', 'download'] },
  { key: 'ai', title: 'AI Features', keywords: ['ai', 'summary', 'vision', 'analyze'] },
  { key: 'jobs', title: 'Job System', keywords: ['jobs', 'status', 'cancel', 'history'] },
  { key: 'formats', title: 'Output Formats & Exports', keywords: ['formats', 'export', 'json', 'csv', 'excel', 'sql'] },
  { key: 'packaging', title: 'Packaging & Delivery', keywords: ['packaging', 'zip', 'delivery', 'dm', 'group'] },
  { key: 'privacy', title: 'Privacy, Security & Rate Limits', keywords: ['privacy', 'security', 'rate', 'cooldown', 'allowlist'] },
  { key: 'watch', title: 'Watch Mode', keywords: ['watch', 'subscribe', 'daily', 'weekly'] },
  { key: 'troubleshooting', title: 'Troubleshooting', keywords: ['troubleshooting', 'error', 'problem', 'fix'] }
];

function findTopic(input) {
  if (!input) return null;
  const text = String(input).toLowerCase().trim();
  const byNumber = Number.parseInt(text, 10);
  if (!Number.isNaN(byNumber) && byNumber >= 1 && byNumber <= TOPICS.length) {
    return TOPICS[byNumber - 1].key;
  }
  const direct = TOPICS.find((topic) => topic.key === text);
  if (direct) return direct.key;
  const byKeyword = TOPICS.find((topic) => topic.keywords.some((key) => text.includes(key)));
  return byKeyword ? byKeyword.key : null;
}

function renderHowIndex({ mode, botName, version }) {
  if (mode === 'group') {
    const compact = [
      header({ botName, version, mode, title: 'How Manual (Summary)' }),
      separator(),
      bullets([
        'Panduan lengkap tersedia di DM untuk menghindari spam grup.',
        'Buka DM lalu ketik: `!menu how` atau `/how`.',
        'Topik: wizard, commands, providers, pagination, PDF, AI, jobs, formats, delivery, privacy, watch, troubleshooting.'
      ])
    ].join('\n');
    return { messages: [compact], page: 'how-index', actionMap: {} };
  }

  const lines = TOPICS.map((topic, index) => `${index + 1}. ${topic.title}`);
  const content = [
    header({ botName, version, mode, title: 'How Manual (Topic Index)' }),
    separator(),
    section('Pilih topik', lines.join('\n')),
    separator(),
    bullets([
      'Balas dengan angka atau kata kunci (contoh: "1" atau "wizard").',
      'Ketik `skip` untuk keluar.',
      'Ketik `!menu home` untuk kembali.'
    ])
  ].join('\n');

  const actionMap = {};
  TOPICS.forEach((topic, index) => {
    actionMap[String(index + 1)] = { type: 'how-topic', topic: topic.key };
  });

  return { messages: [content], page: 'how-index', actionMap };
}

function renderTopic({ key, mode, botName, version }) {
  if (mode === 'group') {
    const compact = [
      header({ botName, version, mode, title: 'How Manual' }),
      separator(),
      bullets([
        'Detail manual tersedia di DM.',
        'Kirim `!menu how` di DM untuk melihat topik.',
        'Contoh: `!menu how wizard`'
      ])
    ].join('\n');
    return { messages: [compact], page: `how-topic:${key}`, actionMap: {} };
  }

  const topic = TOPICS.find((item) => item.key === key);
  const title = topic ? topic.title : 'How Manual';

  const sections = [];

  if (key === 'wizard') {
    sections.push(section('What it is', bullets([
      'Mode tanya-jawab interaktif untuk request data tanpa command.',
      'Cocok untuk pengguna baru yang ingin langkah terarah.'
    ])));
    sections.push(section('When to use', bullets([
      'Saat belum hafal format command.',
      'Saat ingin cepat dengan default (cukup ketik "skip").'
    ])));
    sections.push(section('How to use', bullets([
      'Mulai dengan sapaan atau permintaan natural (mis. "hai", "carikan data ...").',
      'Ikuti langkah: intent -> keyword -> format -> provider -> delivery -> limit -> konfirmasi.',
      'Gunakan quick replies: angka 1-4, kata seperti "papers", atau "skip".',
      'Bisa dibatalkan kapan saja dengan `cancel`/`batal`.',
      'Jika tidak ada respons 3-5 menit, wizard otomatis reset.'
    ])));
    sections.push(examples([
      'hai',
      'bot cariin paper tentang diffusion models'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Di grup, delivery default DM jika diaktifkan.',
      'Gunakan "skip" untuk memakai default format/limit.'
    ])));
    sections.push(section('Related commands', bullets([
      '`!menu wizard`',
      '`!scrape "keyword" --type papers`'
    ])));
  }

  if (key === 'cli') {
    sections.push(section('What it is', bullets([
      'Mode command line untuk pengguna power user.',
      'Memberi kontrol penuh atas provider, format, sorting, dan pagination.'
    ])));
    sections.push(section('When to use', bullets([
      'Butuh hasil cepat dan spesifik.',
      'Ingin menggunakan provider tertentu.'
    ])));
    sections.push(section('How to use', bullets([
      'Format dasar: `/scrape "keyword" --type papers --limit 10`.',
      'Gunakan tanda kutip untuk keyword multi-kata.',
      'Flags utama: `--type --format --limit --delivery --provider --provider-fallback --page --cursor --ai --sort --dedupe --image-mode --max-image-mb --max-total-mb`.',
      'Di grup, gunakan mention atau command agar bot merespons.'
    ])));
    sections.push(examples([
      '/scrape "graph neural networks" --type papers --limit 10 --ai summary',
      '/scrape "sushi" --type general --format html --limit 15 --delivery dm'
    ]));
    sections.push(section('Flag utama (penjelasan)', bullets([
      '`--type` pilih jenis data: images|papers|datasets|general.',
      '`--format` format output: json|jsonl|csv|tsv|html|excel|sql|txt.',
      '`--limit` jumlah hasil (1-50).',
      '`--delivery` pengiriman hasil: dm|group.',
      '`--provider` paksa provider tertentu atau auto.',
      '`--provider-fallback` izinkan fallback saat provider gagal (true/false).',
      '`--page` pagination berbasis angka halaman.',
      '`--cursor` pagination berbasis token (advanced).',
      '`--image-mode` pilih: meta|files|both (default meta).',
      '`--max-image-mb` batas ukuran per gambar.',
      '`--max-total-mb` batas total semua gambar per job.',
      '`--ai` aktifkan AI summary (gunakan `summary`).',
      '`--sort` urutkan hasil: relevance|recency|citations.',
      '`--dedupe` hapus duplikat: off|exact|smart.'
    ])));
    sections.push(section('Tips & gotchas', bullets([
      '`--provider auto` memakai router cerdas.',
      'Default ranking: relevance + smart dedupe (ubah via `--sort`/`--dedupe`).',
      'Gunakan `--sort recency|citations` untuk papers.',
      'Ubah bahasa wizard dengan `!lang id|en`.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/scrape`',
      '`/help scraping`'
    ])));
  }

  if (key === 'providers') {
    sections.push(section('What it is', bullets([
      'Bot memiliki beberapa provider per tipe data.',
      'Router otomatis memilih provider terbaik berdasarkan keyword.'
    ])));
    sections.push(section('When to use', bullets([
      'Saat butuh sumber tertentu (mis. OpenAlex untuk DOI).',
      'Saat provider tertentu sedang down.'
    ])));
    sections.push(section('How to use', bullets([
      'Images (active): wikimedia_commons, flickr_cc, unsplash, pexels, pixabay, wikimedia, openverse, flickr, reddit_images, deviantart, nasa, europeana, met, rijksmuseum, archive.',
      'Images (opt-in API): google_images, x_images, pixiv, reddit_images, deviantart.',
      'Images (stub/disabled-by-default): artstation, behance, tumblr, newgrounds, itch, danbooru, gelbooru, safebooru, konachan, yandere.',
      'Papers: OpenAlex, Semantic Scholar, CrossRef, arXiv, DOAJ, CORE, OpenAIRE, Zenodo, OSF, PubMed, HAL, SciELO, Redalyc, AJOL.',
      'Datasets: Kaggle, Hugging Face, OpenML, Zenodo, data.gov (CKAN), World Bank, Figshare, Dryad, Dataverse, Our World in Data.',
      'General: Wikipedia, DuckDuckGo, CKAN, Socrata, GitHub, File Crawler, Puppeteer (opsional).',
      'Paksa provider dengan `--provider <id>`, atau pakai auto-router.'
    ])));
    sections.push(examples([
      '/scrape "10.1145/3290605.3300233" --type papers --provider openalex',
      '/scrape "minimalist workspace" --type images --provider unsplash',
      '/scrape "space nebula" --type images --provider google_images --image-mode meta --format json',
      '/scrape "cats" --type images --provider x_images --image-mode meta',
      '/scrape "illustration sunset" --type images --provider pixiv --image-mode meta'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Provider tertentu butuh API key di `.env` dan ada yang disabled default (opt-in).',
      'Provider stub tidak dipakai di auto mode; jika dipaksa dan masih disabled, bot akan menolak.',
      'Jika provider error, router akan fallback (kecuali `--provider-fallback false`).',
      'Bot tidak melakukan scraping yang melanggar ToS; hanya API resmi.',
      'Image download hanya JPG/PNG (WEBP/GIF/SVG dikonversi).',
      'Cache singkat + circuit breaker otomatis mencegah spam ke API yang bermasalah.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/menu providers`',
      '`/scrape --provider`'
    ])));
  }

  if (key === 'pagination') {
    sections.push(section('What it is', bullets([
      'Pagination memungkinkan melanjutkan hasil tanpa ulang dari awal.',
      '`--page` untuk pagination berbasis page, `--cursor` untuk cursor.'
    ])));
    sections.push(section('When to use', bullets([
      'Hasil lebih dari limit pertama.',
      'Ingin menelusuri halaman berikutnya.'
    ])));
    sections.push(section('How to use', bullets([
      'Saat scrape: gunakan `--page 1` atau `--cursor <token>` (advanced).',
      'Lanjutkan dengan `!next <jobId>`.',
      'Jika provider tidak mendukung pagination, bot akan memberi tahu.'
    ])));
    sections.push(examples([
      '/scrape "reinforcement learning" --type papers --limit 10 --page 1',
      '/next J123456'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Gunakan `/continue <jobId> --page 3` untuk lompat.',
      'Jika `hasMore=false`, `next` tidak tersedia.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/next <jobId>`',
      '`/continue <jobId> --page N`'
    ])));
  }

  if (key === 'doi') {
    sections.push(section('What it is', bullets([
      'Fitur download paper (PDF) dari identifier resmi secara legal (open-access/preprint).',
      'Mendukung DOI, arXiv, PMID/PMCID, URL publisher, handle, Zenodo, OSF, HAL, SSRN, RePEc, ISBN/ISSN (discovery).'
    ])));
    sections.push(section('When to use', bullets([
      'Saat sudah punya identifier/link paper.',
      'Saat ingin PDF langsung, bukan sekadar metadata.'
    ])));
    sections.push(section('How to use', bullets([
      'Gunakan `!paper <identifier>` untuk download PDF.',
      'Gunakan `!resolve <identifier>` untuk melihat sumber kandidat tanpa download.',
      'Jika pakai `!scrape "<doi/url>" --type papers`, bot otomatis masuk mode download.',
      'Jika OA tidak ada, bot mengirim metadata + link resmi (tanpa bypass paywall).'
    ])));
    sections.push(examples([
      '/paper 10.1038/s41586-020-2649-2',
      '/paper arXiv:2401.01234'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Tidak semua paper punya OA PDF; bot akan memberi link resmi.',
      'Jika file terlalu besar, bot akan minta konfirmasi `!send <jobId>` atau `!compress <jobId>`.',
      'PDF disimpan di `outputs/<jobId>/paper.pdf`.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/paper <identifier>`',
      '`/resolve <identifier>`',
      '`/send <jobId>`',
      '`/compress <jobId>`',
      '`/scrape --type papers`'
    ])));
  }

  if (key === 'ai') {
    sections.push(section('What it is', bullets([
      'AI chat di grup (mention bot) dan di DM.',
      'Ringkasan hasil scrape dan analisis gambar.',
      'Provider didukung: Gemini, OpenAI, Grok (xAI), Groq (Groq Cloud).'
    ])));
    sections.push(section('When to use', bullets([
      'Butuh ringkasan cepat dari data.',
      'Ingin deskripsi gambar.'
    ])));
    sections.push(section('How to use', bullets([
      'Group chat: mention bot + pertanyaan (non-command).',
      'Summarization: gunakan `--ai summary`, hasil di `summary.txt`.',
      'Vision: reply gambar lalu kirim `!analyze`/`!analisa`.',
      'Untuk Groq: set `.env` `AI_PROVIDER=groq` dan isi `GROQ_API_KEY`.',
      'Untuk Grok (xAI): set `.env` `AI_PROVIDER=grok` dan isi `XAI_API_KEY`.'
    ])));
    sections.push(examples([
      '@Bot jelaskan RAG dengan sederhana',
      '/scrape "climate change dataset" --type datasets --ai summary'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'AI memiliki filter keamanan, rahasia akan disensor.',
      'Gunakan DM untuk pertanyaan sensitif.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/ai <question>`',
      '`/analyze`'
    ])));
  }

  if (key === 'jobs') {
    sections.push(section('What it is', bullets([
      'Setiap request membuat job async di queue.',
      'Status: QUEUED -> RUNNING -> COMPLETED/FAILED/CANCELLED.'
    ])));
    sections.push(section('When to use', bullets([
      'Ingin cek progres atau hasil.',
      'Mau batalkan job yang berjalan.'
    ])));
    sections.push(section('How to use', bullets([
      'Cek: `/status <jobId>`.',
      'Batalkan: `/cancel <jobId>`.',
      'Riwayat: `/history`.',
      'Job dapat resume setelah restart.'
    ])));
    sections.push(examples([
      '/status J123456',
      '/cancel J123456'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Output ada di `outputs/<jobId>/` (raw.json, result.*, summary.txt, paper.pdf, bundle.zip).',
      'Job card mengirim ringkasan + next actions.',
      'Daily report tersimpan di `reports/` dan log berbentuk JSON terstruktur.',
      `Outputs lebih lama dari ${config.outputCleanupDays} hari akan dibersihkan otomatis.`
    ])));
    sections.push(section('Related commands', bullets([
      '`/status`',
      '`/cancel`',
      '`/history`'
    ])));
  }

  if (key === 'formats') {
    sections.push(section('What it is', bullets([
      'Bot mendukung JSON, JSONL, CSV, TSV, HTML, Excel, SQL, TXT.',
      'Format dipilih via `--format`.'
    ])));
    sections.push(section('When to use', bullets([
      'CSV/Excel untuk spreadsheet.',
      'JSON untuk integrasi API.',
      'HTML untuk laporan cepat.'
    ])));
    sections.push(section('How to use', bullets([
      'Gunakan `--format json|jsonl|csv|tsv|html|excel|sql|txt`.',
      'CSV memiliki header konsisten dan escape yang aman.',
      'SQL mencakup CREATE TABLE + INSERT.'
    ])));
    sections.push(examples([
      '/scrape "machine learning" --type general --format csv',
      '/scrape "deep learning papers" --type papers --format excel'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Excel dibuat sebagai file .xlsx.',
      'JSON memiliki metadata + items.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/scrape --format`',
      '`/menu formats`'
    ])));
  }

  if (key === 'packaging') {
    sections.push(section('What it is', bullets([
      'Hasil bisa dikirim ke DM atau grup.',
      'Output bisa di-zip otomatis jika besar.'
    ])));
    sections.push(section('When to use', bullets([
      'Pilih DM untuk hasil private.',
      'Zip berguna jika banyak file.'
    ])));
    sections.push(section('How to use', bullets([
      'Gunakan `--delivery dm|group` saat scrape.',
      `Zip otomatis jika >${config.zipFileThreshold} file atau >${config.zipSizeThresholdMb}MB.`,
      'Job card menampilkan top 3 hasil + next actions.',
      'Untuk images, default meta-only (khususnya di grup). Gunakan `--image-mode files|both` jika ingin file.'
    ])));
    sections.push(examples([
      '/scrape "ui design inspiration" --type images --delivery dm --limit 25',
      '/scrape "papers LLM" --type papers --delivery dm'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Di grup, jika memilih DM, grup hanya diberi notifikasi singkat.',
      'Zip file bernama `bundle.zip`.',
      'File besar akan meminta konfirmasi `!send <jobId>` atau `!compress <jobId>`.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/scrape --delivery`',
      '`/status`'
    ])));
  }

  if (key === 'privacy') {
    sections.push(section('What it is', bullets([
      'Bot menerapkan strict mention di grup.',
      'Tersedia allowlist/denylist dan cooldown per user.'
    ])));
    sections.push(section('When to use', bullets([
      'Butuh kontrol siapa yang boleh memakai bot.',
      'Mencegah spam di grup.'
    ])));
    sections.push(section('How to use', bullets([
      'Di grup, mention bot atau gunakan command agar direspon.',
      'Atur `ALLOW_*` / `DENY_*` di `.env`.',
      'Cooldown default 10-20 detik per user.'
    ])));
    sections.push(examples([
      '@Bot bantu ringkas topik ini',
      '/scrape "data mining" --type papers --delivery dm'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'AI output disaring agar tidak bocorkan rahasia.',
      'Jika allowlist diisi, hanya ID tersebut yang boleh.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/menu privacy`',
      '`/settings`'
    ])));
  }

  if (key === 'watch') {
    sections.push(section('What it is', bullets([
      'Watch mode memantau query papers/datasets secara berkala.',
      'Notifikasi hanya jika ada item baru.'
    ])));
    sections.push(section('When to use', bullets([
      'Memantau topik riset atau dataset baru.',
      'Butuh update mingguan.'
    ])));
    sections.push(section('How to use', bullets([
      'Subscribe: `/watch "keyword" --type papers|datasets --every daily|weekly`.',
      'Cek: `/watches`.',
      'Stop: `/unwatch <watchId>`.'
    ])));
    sections.push(examples([
      '/watch "diffusion models" --type papers --every weekly --limit 10',
      '/watches'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Default delivery DM.',
      'Hanya item baru yang dikirim.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/watch`',
      '`/watches`',
      '`/unwatch`'
    ])));
  }

  if (key === 'troubleshooting') {
    sections.push(section('What it is', bullets([
      'Panduan cepat untuk error umum.',
      'Solusi praktis tanpa perlu baca README.'
    ])));
    sections.push(section('When to use', bullets([
      'Job gagal, provider tidak respon, atau tidak ada hasil.'
    ])));
    sections.push(section('How to fix', bullets([
      'Provider down/circuit open: coba provider lain atau tunggu beberapa menit.',
      'Rate limit (429): kurangi limit atau coba lagi nanti.',
      'Kaggle auth missing: isi `KAGGLE_USERNAME` + `KAGGLE_KEY`.',
      'No OA PDF: gunakan metadata/link publisher.',
      'File terlalu besar: gunakan `!send <jobId>` atau `!compress <jobId>`.',
      'Puppeteer general tidak jalan: set `ENABLE_PUPPETEER_GENERAL=true` dan `BRAVE_EXECUTABLE`.',
      'Pagination not supported: gunakan provider lain.',
      'Wizard timeout: mulai ulang dengan sapaan.'
    ])));
    sections.push(examples([
      '/scrape "data science" --type datasets --provider kaggle',
      '/scrape "paper X" --type papers --provider openalex'
    ]));
    sections.push(section('Tips & gotchas', bullets([
      'Cek `.env` untuk API key yang kosong.',
      'Gunakan `!status <jobId>` untuk detail.'
    ])));
    sections.push(section('Related commands', bullets([
      '`/status`',
      '`/help`'
    ])));
  }

  const content = [
    header({ botName, version, mode, title }),
    separator(),
    ...sections,
    separator(),
    actions(['How index', 'Menu home']),
    footer('Type `/menu back` or `/menu home` to return.')
  ].join('\n\n');

  const messages = splitToTwo(content, 1800);
  const actionMap = {
    '1': { type: 'how-index' },
    '2': { type: 'home' }
  };

  return { messages, page: `how-topic:${key}`, actionMap };
}

module.exports = {
  TOPICS,
  findTopic,
  renderHowIndex,
  renderTopic
};
