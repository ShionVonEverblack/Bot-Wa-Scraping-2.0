function bold(text) {
  return `*${text}*`;
}

function code(text) {
  return `\`${text}\``;
}

function separator() {
  return '────────────';
}

function bullets(lines) {
  return lines.map((line) => `- ${line}`).join('\n');
}

function numbered(lines) {
  return lines.map((line, index) => `${index + 1}. ${line}`).join('\n');
}

function section(title, body) {
  return `${bold(title)}\n${body}`;
}

function examples(lines) {
  const items = lines.map((line) => code(line));
  return section('Examples', bullets(items));
}

function actions(lines) {
  return section('Next actions', numbered(lines));
}

function footer(text) {
  return text || '';
}

function header({ botName, version, mode, title }) {
  const nameLine = `${bold(botName)} v${version}`;
  const contextLine = `Context: ${mode === 'group' ? 'Group' : 'DM'}`;
  const titleLine = title ? `${bold(title)}` : null;
  return [nameLine, contextLine, titleLine].filter(Boolean).join('\n');
}

function splitToTwo(text, maxLen = 1800) {
  if (text.length <= maxLen) return [text];
  const paragraphs = text.split('\n\n');
  const parts = [];
  let current = '';
  for (const para of paragraphs) {
    const next = current ? `${current}\n\n${para}` : para;
    if (next.length <= maxLen || current.length === 0) {
      current = next;
      continue;
    }
    parts.push(current);
    current = para;
    if (parts.length === 1 && current.length > maxLen) {
      break;
    }
  }
  if (current) parts.push(current);
  if (parts.length <= 2) return parts;
  const joined = parts.join('\n\n');
  const mid = Math.floor(joined.length / 2);
  const splitAt = joined.lastIndexOf('\n', mid);
  const first = joined.slice(0, splitAt > 0 ? splitAt : mid).trim();
  const second = joined.slice(splitAt > 0 ? splitAt : mid).trim();
  return [first, second].filter(Boolean).slice(0, 2);
}

module.exports = {
  bold,
  code,
  separator,
  bullets,
  numbered,
  section,
  examples,
  actions,
  footer,
  header,
  splitToTwo
};
