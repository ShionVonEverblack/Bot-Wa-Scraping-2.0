const config = require('../config');
const COMMANDS = [
  'menu',
  'help',
  'scrape',
  'status',
  'cancel',
  'history',
  'next',
  'continue',
  'watch',
  'unwatch',
  'watches',
  'settings',
  'lang',
  'how',
  'paper',
  'resolve',
  'send',
  'compress',
  'ai',
  'analyze',
  'analisa',
  'health'
];

function splitArgs(text) {
  if (!text) return [];
  const pattern = /"([^"]*)"|'([^']*)'|(\S+)/g;
  const parts = [];
  let match;
  while ((match = pattern.exec(text)) !== null) {
    parts.push(match[1] || match[2] || match[3]);
  }
  return parts;
}

function cleanKeyword(value) {
  if (!value) return '';
  return String(value).trim();
}

function startsWithCommand(text) {
  const parts = splitArgs(String(text || '').trim().toLowerCase());
  while (parts[0] && parts[0].startsWith('@')) {
    parts.shift();
  }
  const first = parts[0];
  if (!first) return false;
  const prefixes = config.commandPrefixes && config.commandPrefixes.length ? config.commandPrefixes : ['!', '/'];
  if (!prefixes.some((prefix) => first.startsWith(prefix))) return false;
  const normalized = first.slice(1);
  return COMMANDS.includes(normalized);
}

function isWizardTrigger(text) {
  const lowered = String(text || '').toLowerCase();
  if (!lowered.trim()) return false;
  const triggers = [
    'hai',
    'halo',
    'p',
    'carikan',
    'tolong cari',
    'bot cariin',
    'butuh data',
    'cari',
    'search',
    'download',
    'pdf',
    'paper',
    'dataset',
    'image'
  ];
  return triggers.some((trigger) => lowered.startsWith(trigger) || lowered.includes(trigger));
}

module.exports = {
  splitArgs,
  cleanKeyword,
  startsWithCommand,
  isWizardTrigger
};
