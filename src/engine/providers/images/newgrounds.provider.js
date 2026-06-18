module.exports = {
  id: 'newgrounds',
  type: 'images',
  priority: 1,
  requiredKeys: [],
  requiresKey: false,
  supportsPagination: { page: false, cursor: false },
  supportsDownload: false,
  supportsTags: true,
  safeModeAware: true,
  isStub: true,
  supports: { keyword: true, limit: true },
  async scrape() {
    return {
      items: [],
      meta: {
        source: 'newgrounds',
        page: 1,
        nextCursor: null,
        hasMore: false,
        message: 'Provider newgrounds is currently disabled by default / requires approved API integration. This is a stub.'
      }
    };
  }
};
