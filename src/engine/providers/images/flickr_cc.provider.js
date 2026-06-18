const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

const LICENSE_MAP = {
  '0': { name: 'All Rights Reserved', url: null },
  '1': { name: 'CC BY-NC-SA 2.0', url: 'https://creativecommons.org/licenses/by-nc-sa/2.0/' },
  '2': { name: 'CC BY-NC 2.0', url: 'https://creativecommons.org/licenses/by-nc/2.0/' },
  '3': { name: 'CC BY-NC-ND 2.0', url: 'https://creativecommons.org/licenses/by-nc-nd/2.0/' },
  '4': { name: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/' },
  '5': { name: 'CC BY-SA 2.0', url: 'https://creativecommons.org/licenses/by-sa/2.0/' },
  '6': { name: 'CC BY-ND 2.0', url: 'https://creativecommons.org/licenses/by-nd/2.0/' },
  '7': { name: 'No known copyright restrictions', url: 'https://www.flickr.com/commons/usage/' },
  '8': { name: 'US Gov Work', url: 'https://www.usa.gov/government-works' },
  '9': { name: 'Public Domain Dedication (CC0)', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  '10': { name: 'Public Domain Mark', url: 'https://creativecommons.org/publicdomain/mark/1.0/' }
};

function normalizeList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

module.exports = {
  id: 'flickr_cc',
  type: 'images',
  priority: 8,
  requiredKeys: ['flickrApiKey'],
  requiresKey: true,
  supportsPagination: { page: true, cursor: false },
  supportsDownload: true,
  supportsTags: true,
  safeModeAware: true,
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1, safeMode = true }) {
    const start = Date.now();
    if (!config.enableFlickrCc) {
      return {
        items: [],
        meta: {
          source: 'flickr_cc',
          page,
          nextCursor: null,
          hasMore: false,
          tookMs: Date.now() - start
        }
      };
    }
    if (!config.flickrApiKey) {
      const err = new Error('FLICKR_API_KEY is not set');
      err.code = 'PROVIDER_MISSING_KEY';
      throw err;
    }

    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const currentPage = Math.max(Number(page) || 1, 1);
    const licenses = normalizeList(config.flickrLicenses);
    const safeSearch = safeMode || !config.enableNsfwSources ? 1 : 3;

    const response = await get('https://www.flickr.com/services/rest/', {
      params: {
        method: 'flickr.photos.search',
        api_key: config.flickrApiKey,
        text: keyword,
        license: licenses.join(','),
        media: 'photos',
        content_type: 1,
        safe_search: safeSearch,
        per_page: pageLimit,
        page: currentPage,
        format: 'json',
        nojsoncallback: 1,
        extras: 'url_o,url_l,url_c,url_m,owner_name,license,tags,date_upload,o_dims'
      }
    });

    const photos = response.data && response.data.photos && response.data.photos.photo
      ? response.data.photos.photo
      : [];
    const blockedWords = (config.nsfwBlocklistWords || []).map((word) => String(word).toLowerCase());
    const blockedTags = (config.nsfwBlocklistTags || []).map((word) => String(word).toLowerCase());

    const items = photos
      .map((photo) => {
        const imageUrl = photo.url_o || photo.url_l || photo.url_c || photo.url_m || '';
        const thumbnailUrl = photo.url_m || photo.url_c || imageUrl;
        const licenseMeta = LICENSE_MAP[String(photo.license || '')] || { name: String(photo.license || ''), url: null };
        const tags = photo.tags ? String(photo.tags).split(/\s+/).filter(Boolean) : [];
        return {
          title: photo.title || 'Untitled',
          imageUrl,
          thumbnailUrl,
          sourcePageUrl: photo.owner && photo.id ? `https://www.flickr.com/photos/${photo.owner}/${photo.id}` : '',
          sourceProvider: 'flickr_cc',
          author: photo.ownername || null,
          authorUrl: photo.owner ? `https://www.flickr.com/people/${photo.owner}` : null,
          license: licenseMeta.name || null,
          licenseUrl: licenseMeta.url || null,
          tags,
          width: photo.width_o ? Number(photo.width_o) : null,
          height: photo.height_o ? Number(photo.height_o) : null,
          publishedAt: photo.dateupload ? new Date(Number(photo.dateupload) * 1000).toISOString() : null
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

    const totalPages = response.data && response.data.photos ? Number(response.data.photos.pages || currentPage) : currentPage;
    const hasMore = currentPage < totalPages;
    return {
      items: safeItems,
      meta: {
        source: 'flickr_cc',
        page: currentPage,
        nextCursor: hasMore ? String(currentPage + 1) : null,
        hasMore,
        tookMs: Date.now() - start
      }
    };
  }
};
