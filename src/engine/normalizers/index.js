const imageNormalizer = require('./image.normalizer');
const paperNormalizer = require('./paper.normalizer');
const datasetNormalizer = require('./dataset.normalizer');
const generalNormalizer = require('./general.normalizer');

function normalize(type, items) {
  switch (type) {
    case 'images':
      return imageNormalizer.normalize(items);
    case 'papers':
      return paperNormalizer.normalize(items);
    case 'datasets':
      return datasetNormalizer.normalize(items);
    case 'general':
    default:
      return generalNormalizer.normalize(items);
  }
}

module.exports = {
  normalize
};
