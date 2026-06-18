const yargsParser = require('yargs-parser');
const handlers = require('./index');
const { splitArgs } = require('../utils/text');

function parseCommand(text) {
  const cleaned = String(text || '').replace(/[\u200E\u200F\u202A-\u202E]/g, '').trim();
  const parts = splitArgs(cleaned);
  while (parts[0] && parts[0].startsWith('@')) {
    parts.shift();
  }
  let command = (parts.shift() || '').toLowerCase();
  const prefixes = (require('../config').commandPrefixes || ['!', '/']);
  if (prefixes.some((prefix) => command.startsWith(prefix))) {
    command = command.slice(1);
  }
  const args = yargsParser(parts, {
    configuration: {
      'camel-case-expansion': false,
      'dot-notation': false,
      'short-option-groups': true
    }
  });
  return { command, args };
}

async function route({ message, client, chat }) {
  const { command, args } = parseCommand(message.body || '');
  const handler = handlers[command];
  if (!handler) {
    return { handled: false };
  }
  await handler({ message, client, chat, args });
  return { handled: true };
}

module.exports = {
  parseCommand,
  route
};
