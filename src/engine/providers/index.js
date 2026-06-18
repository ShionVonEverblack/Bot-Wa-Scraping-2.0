const config = require('../../config');
const unsplash = require('./images/unsplash.provider');
const pexels = require('./images/pexels.provider');
const wikimedia = require('./images/wikimedia.provider');
const openverse = require('./images/openverse.provider');
const flickr = require('./images/flickr.provider');
const pixabay = require('./images/pixabay.provider');
const googleImages = require('./images/google_images.provider');
const xImages = require('./images/x_images.provider');
const pixiv = require('./images/pixiv.provider');
const wikimediaCommons = require('./images/wikimedia_commons.provider');
const flickrCc = require('./images/flickr_cc.provider');
const redditImages = require('./images/reddit_images.provider');
const deviantart = require('./images/deviantart.provider');
const artstation = require('./images/artstation.provider');
const behance = require('./images/behance.provider');
const tumblr = require('./images/tumblr.provider');
const newgrounds = require('./images/newgrounds.provider');
const itch = require('./images/itch.provider');
const danbooru = require('./images/booru/danbooru.provider');
const gelbooru = require('./images/booru/gelbooru.provider');
const safebooru = require('./images/booru/safebooru.provider');
const konachan = require('./images/booru/konachan.provider');
const yandere = require('./images/booru/yandere.provider');
const archive = require('./images/archive.provider');
const nasa = require('./images/nasa.provider');
const europeana = require('./images/europeana.provider');
const met = require('./images/met.provider');
const rijksmuseum = require('./images/rijksmuseum.provider');
const crossref = require('./papers/crossref.provider');
const openalex = require('./papers/openalex.provider');
const semanticscholar = require('./papers/semanticscholar.provider');
const arxiv = require('./papers/arxiv.provider');
const doaj = require('./papers/doaj.provider');
const core = require('./papers/core.provider');
const openaire = require('./papers/openaire.provider');
const zenodoPaper = require('./papers/zenodo.provider');
const osf = require('./papers/osf.provider');
const pubmed = require('./papers/pubmed.provider');
const hal = require('./papers/hal.provider');
const scielo = require('./papers/scielo.provider');
const redalyc = require('./papers/redalyc.provider');
const ajol = require('./papers/ajol.provider');
const kaggle = require('./datasets/kaggle.provider');
const huggingface = require('./datasets/huggingface.provider');
const openml = require('./datasets/openml.provider');
const zenodoDataset = require('./datasets/zenodo.provider');
const datagov = require('./datasets/datacatalog.provider');
const worldbank = require('./datasets/worldbank.provider');
const figshare = require('./datasets/figshare.provider');
const dryad = require('./datasets/dryad.provider');
const dataverse = require('./datasets/dataverse.provider');
const owid = require('./datasets/owid.provider');
const duckduckgo = require('./general/duckduckgo.provider');
const wikipedia = require('./general/wikipedia.provider');
const ckan = require('./general/ckan.provider');
const socrata = require('./general/socrata.provider');
const github = require('./general/github.provider');
const filecrawler = require('./general/filecrawler.provider');
const puppeteer = require('./general/puppeteer.provider');
const htmlFallback = require('./fallback/html.provider');

const providers = [
  unsplash,
  pexels,
  wikimedia,
  wikimediaCommons,
  openverse,
  flickr,
  flickrCc,
  pixabay,
  redditImages,
  deviantart,
  artstation,
  behance,
  tumblr,
  newgrounds,
  itch,
  danbooru,
  gelbooru,
  safebooru,
  konachan,
  yandere,
  googleImages,
  xImages,
  pixiv,
  archive,
  nasa,
  europeana,
  met,
  rijksmuseum,
  crossref,
  openalex,
  semanticscholar,
  arxiv,
  doaj,
  core,
  openaire,
  zenodoPaper,
  osf,
  pubmed,
  hal,
  scielo,
  redalyc,
  ajol,
  kaggle,
  huggingface,
  openml,
  zenodoDataset,
  datagov,
  worldbank,
  figshare,
  dryad,
  dataverse,
  owid,
  duckduckgo,
  wikipedia,
  ckan,
  socrata,
  github,
  filecrawler,
  puppeteer,
  ...(config.enableHtmlFallback ? [htmlFallback] : [])
];

function isProviderEnabled(provider) {
  if (!provider) return false;
  switch (provider.id) {
    case 'google_images':
      return config.enableGoogleImages;
    case 'x_images':
      return config.enableXImages;
    case 'pixiv':
      return config.enablePixiv;
    case 'wikimedia_commons':
      return config.enableWikimediaCommons;
    case 'flickr_cc':
      return config.enableFlickrCc;
    case 'reddit_images':
      return config.enableReddit;
    case 'deviantart':
      return config.enableDeviantart;
    case 'artstation':
      return config.enableArtstation;
    case 'behance':
      return config.enableBehance;
    case 'tumblr':
      return config.enableTumblr;
    case 'newgrounds':
      return config.enableNewgrounds;
    case 'itch':
      return config.enableItch;
    case 'danbooru':
    case 'gelbooru':
    case 'konachan':
    case 'yandere':
      return config.enableBooruSites;
    case 'safebooru':
      return config.enableBooruSites && config.enableSafebooru;
    default:
      return true;
  }
}

function getProviderById(providerId) {
  return providers.find((provider) => provider.id === providerId);
}

function getProvidersByType(type) {
  const list = providers.filter((provider) => provider.type === type && isProviderEnabled(provider));
  const preferred = config.defaultProviderPriority[type] || [];
  if (preferred.length) {
    return list.sort((a, b) => {
      const idxA = preferred.indexOf(a.id);
      const idxB = preferred.indexOf(b.id);
      const scoreA = idxA === -1 ? 999 : idxA;
      const scoreB = idxB === -1 ? 999 : idxB;
      return scoreA - scoreB;
    });
  }
  return list.sort((a, b) => b.priority - a.priority);
}

function listProviders() {
  return providers.slice();
}

function getProviderKeyStatus(provider) {
  const requiredKeys = provider.requiredKeys || [];
  const missing = requiredKeys.filter((key) => !config[key]);
  return {
    ok: missing.length === 0,
    missing
  };
}

function supportsPagination(provider, mode) {
  if (!provider || !provider.supportsPagination) return false;
  if (!mode) return provider.supportsPagination.page || provider.supportsPagination.cursor;
  return Boolean(provider.supportsPagination[mode]);
}

function validateProviderSelection({ type, providerId }) {
  const provider = getProviderById(providerId);
  if (!provider) {
    return { ok: false, error: `Provider ${providerId} tidak ditemukan.` };
  }
  if (!isProviderEnabled(provider)) {
    return { ok: false, error: `Provider ${providerId} tidak aktif. Aktifkan via .env.` };
  }
  if (provider.type !== type) {
    return { ok: false, error: `Provider ${providerId} tidak mendukung type ${type}.` };
  }
  const keyStatus = getProviderKeyStatus(provider);
  if (!keyStatus.ok) {
    return {
      ok: false,
      error: `Provider ${providerId} membutuhkan API key. Lengkapi: ${keyStatus.missing.join(', ')}.`
    };
  }
  return { ok: true, provider };
}

module.exports = {
  getProvidersByType,
  getProviderById,
  listProviders,
  getProviderKeyStatus,
  validateProviderSelection,
  supportsPagination,
  isProviderEnabled
};
