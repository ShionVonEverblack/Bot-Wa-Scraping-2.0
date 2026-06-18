const fs = require('fs');
const puppeteer = require('puppeteer-core');
const config = require('../../../config');

function resolveExecutable() {
  const envPath = config.puppeteerExecutable || config.braveExecutable;
  if (envPath && fs.existsSync(envPath)) return envPath;
  const candidates = [
    'C:\\\\Program Files\\\\BraveSoftware\\\\Brave-Browser\\\\Application\\\\brave.exe',
    'C:\\\\Program Files (x86)\\\\BraveSoftware\\\\Brave-Browser\\\\Application\\\\brave.exe'
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

module.exports = {
  id: 'puppeteer',
  type: 'general',
  priority: 1,
  requiredKeys: [],
  supportsPagination: { page: false, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit }) {
    if (!config.enablePuppeteerGeneral) {
      return { items: [], meta: { source: 'puppeteer', hasMore: false, page: 1 } };
    }

    const executablePath = resolveExecutable();
    if (!executablePath) {
      throw new Error('Puppeteer executable not found. Set BRAVE_EXECUTABLE or PUPPETEER_EXECUTABLE.');
    }

    const browser = await puppeteer.launch({
      headless: config.puppeteerHeadless,
      executablePath,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
      const page = await browser.newPage();
      const searchUrl = `https://duckduckgo.com/?q=${encodeURIComponent(keyword)}`;
      await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: config.httpTimeoutMs });
      await page.waitForTimeout(1000);

      const items = await page.evaluate((maxItems) => {
        const results = [];
        const nodes = document.querySelectorAll('a.result__a');
        nodes.forEach((node) => {
          if (results.length >= maxItems) return;
          const title = node.textContent.trim();
          const url = node.href;
          if (title && url) {
            results.push({ title, url, snippet: '' });
          }
        });
        return results;
      }, limit);

      return {
        items: (items || []).map((item) => ({
          title: item.title,
          snippet: item.snippet || '',
          url: item.url,
          source: 'puppeteer'
        })),
        meta: {
          source: 'puppeteer',
          page: 1,
          nextCursor: null,
          hasMore: false
        }
      };
    } finally {
      await browser.close();
    }
  }
};
