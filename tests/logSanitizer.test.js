const { sanitizeLogObject } = require('../src/services/monitor/logSanitizer');

describe('logSanitizer', () => {
  test('redacts lid and jid strings', () => {
    const input = {
      userId: '12345@lid',
      chatId: '62812xxxxx@c.us',
      group: '123-456@g.us',
      nested: { from: 'foo@s.whatsapp.net' }
    };
    const output = sanitizeLogObject(input);
    expect(output.userId).toBe('[REDACTED_ID]');
    expect(output.chatId).toBe('[REDACTED_ID]');
    expect(output.group).toBe('[REDACTED_ID]');
    expect(output.nested.from).toBe('[REDACTED_ID]');
  });
});
