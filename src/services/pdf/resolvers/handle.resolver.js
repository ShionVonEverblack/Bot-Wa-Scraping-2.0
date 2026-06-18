const { request } = require('../../../utils/httpClient');
const urlResolver = require('./url.resolver');

async function resolveHandle(handle) {
  const handleUrl = `https://hdl.handle.net/${handle}`;
  try {
    const response = await request({
      url: handleUrl,
      method: 'GET',
      maxRedirects: 5
    });
    const finalUrl = response.request && response.request.res ? response.request.res.responseUrl : handleUrl;
    return urlResolver.resolve(finalUrl);
  } catch (err) {
    return {
      candidates: [],
      metadata: { source: 'handle', url: handleUrl },
      attempts: [{ source: 'handle', ok: false, message: err.message }],
      landingPage: handleUrl
    };
  }
}

module.exports = {
  resolve: resolveHandle
};
