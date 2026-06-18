const config = require('../../config');

function shouldAskDelivery(chat) {
  return chat.isGroup && config.allowDmRedirect;
}

module.exports = {
  shouldAskDelivery
};
