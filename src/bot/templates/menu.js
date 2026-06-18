const config = require('../../config');
const pkg = require('../../../package.json');
const { renderHowIndex, renderTopic, findTopic } = require('./how');
const {
  header,
  separator,
  section,
  bullets,
  numbered,
  examples,
  actions,
  footer,
  splitToTwo,
  code
} = require('./style');

const SECTION_LIST = [
  { key: 'wizard', label: 'Wizard (guided search)' },
  { key: 'scrape', label: 'Scrape (commands)' },
  { key: 'jobs', label: 'Jobs (status/history/next/cancel)' },
  { key: 'watch', label: 'Watch (subscriptions)' },
  { key: 'ai', label: 'AI (chat/summary/vision)' },
  { key: 'formats', label: 'Formats (json/jsonl/csv/tsv/excel/sql)' },
  { key: 'providers', label: 'Providers (auto routing + forcing)' },
  { key: 'privacy', label: 'Privacy (group rules + DM delivery)' },
  { key: 'how', label: 'How (full manual)' }
];

function getHeader(mode, title) {
  return header({
    botName: config.botName,
    version: pkg.version,
    mode,
    title
  });
}

function renderHomeDM(context) {
  const quickStart = section('Quick Start', bullets([
    'Start wizard: say "hai" or "carikan data ..."',
    `Use command: ${code('/scrape "keyword" --type papers --limit 5')}`,
    `Download paper: ${code('/paper <doi|arxiv|pmcid|url>')}`,
    `Check job: ${code('/status <jobId>')} or ${code('/next <jobId>')}`
  ]));

  const sectionLines = SECTION_LIST.map((item, index) => `${index + 1}. ${item.label}`);
  const mainSections = section('Main Sections', sectionLines.join('\n'));

  const contextLines = [];
  if (context.activeJobs && context.activeJobs.length) {
    contextLines.push(`Active Jobs: ${context.activeJobs.join(', ')}`);
  }
  if (context.watchesCount) {
    contextLines.push(`Active Watches: ${context.watchesCount} (${code('!watches')})`);
  }
  if (context.lastJobId && context.hasMoreForLastJob) {
    contextLines.push(`Continue: ${code(`!next ${context.lastJobId}`)}`);
  }
  if (!contextLines.length) contextLines.push('No active jobs or watches.');
  const contextSummary = section('Context Summary', bullets(contextLines));

  const suggestions = [];
  if (context.lastJobId && context.hasMoreForLastJob) {
    suggestions.push(`Try ${code(`!next ${context.lastJobId}`)} to continue results`);
  }
  if (context.lastJobType && ['papers', 'datasets'].includes(context.lastJobType)) {
    suggestions.push(`Subscribe updates with ${code('!watch "<keyword>" --type papers --every weekly')}`);
  }
  suggestions.push(`Open manual: ${code('!menu how')}`);
  const doNow = section('Do This Now', bullets(suggestions));

  const content = [
    getHeader('dm', 'Home'),
    separator(),
    'What you can do here: start a search, check jobs, or read the full manual.',
    separator(),
    quickStart,
    separator(),
    mainSections,
    separator(),
    contextSummary,
    separator(),
    doNow,
    separator(),
    actions([
      'Reply with section number (1-9)',
      `Type ${code('/menu how')} for full manual`,
      `Type ${code('/menu short')} for compact menu`
    ]),
    footer('Type `!menu home` to return anytime.')
  ].join('\n\n');

  const actionMap = {};
  SECTION_LIST.forEach((item, index) => {
    actionMap[String(index + 1)] = { type: 'section', section: item.key };
  });
  actionMap['how'] = { type: 'section', section: 'how' };
  actionMap['short'] = { type: 'short' };

  return { messages: splitToTwo(content, 1800), page: 'home', actionMap };
}

function renderHomeGroup() {
  const content = [
    getHeader('group', 'Menu (Compact)'),
    separator(),
    bullets([
      'Mention bot atau gunakan command agar direspon.',
      `Quick: ${code('/menu')} ${code('/scrape')} ${code('/status <jobId>')}`,
      `DM me for full menu: send ${code('/menu full')} in private chat.`
    ])
  ].join('\n');
  return { messages: [content], page: 'home', actionMap: {} };
}

function renderHomeCompactDM() {
  const content = [
    getHeader('dm', 'Menu (Compact)'),
    separator(),
    bullets([
      `Quick: ${code('/menu')} ${code('/scrape')} ${code('/status <jobId>')}`,
      `Manual: ${code('/menu how')} or ${code('/how')}`,
      `Full menu: ${code('/menu full')}`
    ])
  ].join('\n');
  return { messages: [content], page: 'home', actionMap: {} };
}

function renderSectionPage({ sectionKey, mode }) {
  if (mode === 'group') {
    const label = SECTION_LIST.find((item) => item.key === sectionKey);
    const title = label ? label.label : 'Section';
    const content = [
      getHeader('group', `${title} (Compact)`),
      separator(),
      bullets([
        'Detail lengkap tersedia di DM untuk menghindari spam grup.',
        `Kirim ${code(`/menu ${sectionKey}`)} di DM untuk membaca panduan.`,
        `Butuh manual lengkap? ${code('/menu how')}`
      ])
    ].join('\n');
    return { messages: [content], page: `section:${sectionKey}`, actionMap: {} };
  }

  const templates = {
    wizard: {
      title: 'Wizard',
      what: 'Guided, step-by-step flow to request data.',
      actions: [
        'Start with greeting (hai/halo) or natural request',
        'Reply with numbers or "skip" for defaults',
        'Cancel anytime with `cancel`/`batal`'
      ],
      examples: ['hai', 'bot find papers about diffusion models'],
      next: ['How: Wizard manual', 'Menu home'],
      nextMap: { '1': { type: 'how-topic', topic: 'wizard' }, '2': { type: 'home' } }
    },
    scrape: {
      title: 'Scrape',
      what: 'Power-user command mode with full control.',
      actions: [
        'Use `/scrape "keyword"`',
        'Flags: `--type --format --limit --delivery --provider --provider-fallback --page --cursor --ai --sort --dedupe --image-mode --max-image-mb --max-total-mb`',
        'Group chats require mention or command'
      ],
      examples: ['/scrape "cats" --type images --limit 5', '/scrape "GNN" --type papers --ai summary'],
      next: ['How: CLI manual', 'Menu home'],
      nextMap: { '1': { type: 'how-topic', topic: 'cli' }, '2': { type: 'home' } }
    },
    jobs: {
      title: 'Jobs',
      what: 'Track job progress and manage queue.',
      actions: [
        '`/status <jobId>` to check',
        '`/next <jobId>` to continue',
        '`/cancel <jobId>` or `/history`'
      ],
      examples: ['/status J123456', '/next J123456'],
      next: ['How: Job system', 'Menu home'],
      nextMap: { '1': { type: 'how-topic', topic: 'jobs' }, '2': { type: 'home' } }
    },
    watch: {
      title: 'Watch',
      what: 'Subscribe for updates (papers/datasets).',
      actions: [
        '`/watch "keyword" --type papers|datasets --every daily|weekly`',
        '`/watches` list active subscriptions',
        '`/unwatch <watchId>` to stop'
      ],
      examples: ['/watch "diffusion models" --type papers --every weekly', '/watches'],
      next: ['How: Watch mode', 'Menu home'],
      nextMap: { '1': { type: 'how-topic', topic: 'watch' }, '2': { type: 'home' } }
    },
    ai: {
      title: 'AI',
      what: 'Chat, summarization, and vision analysis.',
      actions: [
        'Providers: Gemini, OpenAI, Grok (xAI), Groq (Groq Cloud)',
        'Group: mention bot + question',
        'Summarize: `--ai summary` (creates summary.txt)',
        'Vision: reply image + `/analyze`',
        'Set default via `.env`: `AI_PROVIDER=groq` (requires `GROQ_API_KEY`)'
      ],
      examples: ['@Bot explain RAG', '/scrape "climate dataset" --type datasets --ai summary'],
      next: ['How: AI features', 'Menu home'],
      nextMap: { '1': { type: 'how-topic', topic: 'ai' }, '2': { type: 'home' } }
    },
    formats: {
      title: 'Formats',
      what: 'Pick output format based on your workflow.',
      actions: [
        'JSON for integration',
        'CSV/TSV/Excel for spreadsheets',
        'HTML/SQL/TXT/JSONL for reports or pipelines'
      ],
      examples: ['/scrape "ml" --type general --format csv', '/scrape "papers" --type papers --format excel'],
      next: ['How: Output formats', 'Menu home'],
      nextMap: { '1': { type: 'how-topic', topic: 'formats' }, '2': { type: 'home' } }
    },
    providers: {
      title: 'Providers',
      what: 'Auto routing or force a provider.',
      actions: [
        'Images (active): wikimedia_commons, flickr_cc, unsplash, pexels, pixabay, wikimedia, openverse, flickr, reddit_images, deviantart, nasa, europeana, met, rijksmuseum, archive',
        'Images (opt-in API): google_images, x_images, pixiv, reddit_images, deviantart',
        'Images (stub/disabled default): artstation, behance, tumblr, newgrounds, itch, danbooru, gelbooru, safebooru, konachan, yandere',
        'Papers: openalex, semanticscholar, crossref, arxiv, doaj, core, openaire, zenodo, osf, pubmed, hal',
        'Datasets: kaggle, huggingface, openml, zenodo, datagov, worldbank, figshare, dryad, dataverse, owid',
        'General: wikipedia, duckduckgo, ckan, socrata, github, filecrawler, puppeteer',
        'Auto route tidak memilih provider stub; gunakan `--provider <id>` untuk paksa provider.',
        'Pagination support varies by provider (use `!next` when available).'
      ],
      examples: ['/scrape "doi" --type papers --provider openalex', '/scrape "workspace" --type images --provider auto'],
      next: ['How: Providers', 'Menu home'],
      nextMap: { '1': { type: 'how-topic', topic: 'providers' }, '2': { type: 'home' } }
    },
    privacy: {
      title: 'Privacy',
      what: 'Group safety, DM routing, and rate limits.',
      actions: [
        'Group requires mention or command',
        'Use `--delivery dm` for private results',
        'Allowlist/denylist in `.env`'
      ],
      examples: ['@Bot ringkas topik ini', '/scrape "paper" --type papers --delivery dm'],
      next: ['How: Privacy & limits', 'Menu home'],
      nextMap: { '1': { type: 'how-topic', topic: 'privacy' }, '2': { type: 'home' } }
    }
  };

  if (sectionKey === 'how') {
    return null;
  }

  const data = templates[sectionKey];
  if (!data) return null;

  const content = [
    getHeader(mode, data.title),
    separator(),
    `What you can do here: ${data.what}`,
    separator(),
    section('Core actions', bullets(data.actions)),
    separator(),
    examples(data.examples),
    separator(),
    actions(data.next),
    footer('Type `/menu back` or `/menu home` to return.')
  ].join('\n\n');

  return {
    messages: splitToTwo(content, 1800),
    page: `section:${sectionKey}`,
    actionMap: data.nextMap || {}
  };
}

function renderMenu({ section, mode, context, topic, short }) {
  if (section === 'how') {
    if (topic) {
      return renderTopic({ key: topic, mode, botName: config.botName, version: pkg.version });
    }
    return renderHowIndex({ mode, botName: config.botName, version: pkg.version });
  }

  if (!section || section === 'home') {
    if (mode === 'group') {
      return renderHomeGroup();
    }
    if (short) {
      return renderHomeCompactDM();
    }
    return renderHomeDM(context || {});
  }

  const page = renderSectionPage({ sectionKey: section, mode });
  if (page) return page;

  return mode === 'group' ? renderHomeGroup() : renderHomeDM(context || {});
}

function normalizeSection(input) {
  if (!input) return null;
  const text = String(input).toLowerCase().trim();
  if (text === 'home' || text === 'back') return text;
  const numeric = Number.parseInt(text, 10);
  if (!Number.isNaN(numeric) && numeric >= 1 && numeric <= SECTION_LIST.length) {
    return SECTION_LIST[numeric - 1].key;
  }
  const match = SECTION_LIST.find((item) => item.key === text);
  return match ? match.key : null;
}

module.exports = {
  SECTION_LIST,
  renderMenu,
  normalizeSection,
  findHowTopic: findTopic
};
