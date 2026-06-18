const menuHandler = require('./menu.handler');

module.exports = async function howHandler({ message, client, chat, args }) {
  return menuHandler.handleHowCommand({ message, client, chat, args });
};
