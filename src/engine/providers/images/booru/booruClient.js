function buildRequest({ siteConfig, tags, page, limit, rating, safeMode }) {
  const safeTags = Array.isArray(tags) ? tags.filter(Boolean) : [];
  const mergedTags = safeMode && rating ? safeTags.concat([rating]) : safeTags;
  return {
    url: siteConfig.apiUrl,
    method: 'GET',
    params: {
      tags: mergedTags.join(' '),
      page: page || 1,
      limit: limit || 20
    }
  };
}

async function fetchPosts() {
  return [];
}

function parseResponse(raw) {
  if (Array.isArray(raw)) return raw;
  return [];
}

function normalizeToUnifiedSchema(post, providerId) {
  if (!post) return null;
  return {
    title: post.title || 'Untitled',
    imageUrl: post.file_url || '',
    thumbnailUrl: post.preview_file_url || post.file_url || '',
    sourcePageUrl: post.source || '',
    sourceProvider: providerId,
    author: post.author || null,
    authorUrl: null,
    license: null,
    licenseUrl: null,
    tags: Array.isArray(post.tag_string) ? post.tag_string : [],
    width: post.image_width || null,
    height: post.image_height || null,
    publishedAt: post.created_at || null
  };
}

function buildStubResponse(providerId) {
  return {
    items: [],
    meta: {
      source: providerId,
      page: 1,
      nextCursor: null,
      hasMore: false,
      message: `Provider ${providerId} is currently disabled by default / requires approved API integration. This is a stub.`
    }
  };
}

function createBooruStubProvider(siteConfig) {
  return {
    id: siteConfig.id,
    type: 'images',
    priority: 1,
    requiredKeys: [],
    requiresKey: false,
    supportsPagination: { page: true, cursor: false },
    supportsDownload: false,
    supportsTags: true,
    safeModeAware: true,
    isStub: true,
    supports: { keyword: true, limit: true },
    async scrape() {
      return buildStubResponse(siteConfig.id);
    }
  };
}

module.exports = {
  buildRequest,
  fetchPosts,
  parseResponse,
  normalizeToUnifiedSchema,
  buildStubResponse,
  createBooruStubProvider
};
