const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

function stripHtml(input) {
  return String(input || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

module.exports = {
  id: 'wikimedia_commons',
  type: 'images',
  priority: 10,
  requiredKeys: [],
  requiresKey: false,
  supportsPagination: { page: true, cursor: false },
  supportsDownload: true,
  supportsTags: true,
  safeModeAware: true,
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1, safeMode = true }) {
    const start = Date.now();
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const currentPage = Math.max(Number(page) || 1, 1);
    if (!config.enableWikimediaCommons) {
      return {
        items: [],
        meta: {
          source: 'wikimedia_commons',
          page: currentPage,
          nextCursor: null,
          hasMore: false,
          tookMs: Date.now() - start
        }
      };
    }

    const response = await get('https://commons.wikimedia.org/w/api.php', {
      params: {
        action: 'query',
        format: 'json',
        generator: 'search',
        gsrsearch: keyword,
        gsrlimit: pageLimit,
        gsrnamespace: 6,
        gsroffset: (currentPage - 1) * pageLimit,
        prop: 'imageinfo',
        iiprop: 'url|size|extmetadata'
      }
    });

    const pages = response.data && response.data.query && response.data.query.pages
      ? Object.values(response.data.query.pages)
      : [];
    const blockedWords = (config.nsfwBlocklistWords || []).map((word) => String(word).toLowerCase());
    const blockedTags = (config.nsfwBlocklistTags || []).map((word) => String(word).toLowerCase());

    const items = pages
      .map((pageItem) => {
        const info = pageItem.imageinfo && pageItem.imageinfo[0] ? pageItem.imageinfo[0] : {};
        const metadata = info.extmetadata || {};
        const title = stripHtml(pageItem.title || '').replace(/^File:/i, '').trim();
        const tags = [];
        const categories = metadata.Categories ? stripHtml(metadata.Categories.value || '').split('|') : [];
        categories.forEach((category) => {
          const clean = stripHtml(category);
          if (clean) tags.push(clean);
        });
        return {
          title: title || 'Untitled',
          imageUrl: info.url || '',
          thumbnailUrl: info.thumburl || info.url || '',
          sourcePageUrl: info.descriptionurl || '',
          sourceProvider: 'wikimedia_commons',
          author: metadata.Artist ? stripHtml(metadata.Artist.value) : null,
          authorUrl: null,
          license: metadata.LicenseShortName ? stripHtml(metadata.LicenseShortName.value) : null,
          licenseUrl: metadata.LicenseUrl ? stripHtml(metadata.LicenseUrl.value) : null,
          tags,
          width: info.width || null,
          height: info.height || null,
          publishedAt: metadata.DateTime ? stripHtml(metadata.DateTime.value) : null
        };
      })
      .filter((item) => item.imageUrl);

    const safeItems = safeMode
      ? items.filter((item) => {
          const haystack = `${item.title} ${(item.tags || []).join(' ')}`.toLowerCase();
          const hasBlockedWord = blockedWords.some((word) => word && haystack.includes(word));
          const hasBlockedTag = (item.tags || []).some((tag) => blockedTags.includes(String(tag).toLowerCase()));
          return !hasBlockedWord && !hasBlockedTag;
        })
      : items;

    const hasMore = safeItems.length === pageLimit;
    return {
      items: safeItems,
      meta: {
        source: 'wikimedia_commons',
        page: currentPage,
        nextCursor: hasMore ? String(currentPage + 1) : null,
        hasMore,
        tookMs: Date.now() - start
      }
    };
  }
};
