const { t } = require('../../services/i18n/i18n');

function getPrompts(locale) {
  return {
    INTENT_PROMPT: t(locale, 'wizard.intent'),
    KEYWORD_PROMPT: t(locale, 'wizard.keyword'),
    FORMAT_PROMPT: t(locale, 'wizard.format'),
    PROVIDER_PROMPT: t(locale, 'wizard.provider'),
    DELIVERY_PROMPT: t(locale, 'wizard.delivery'),
    LIMIT_PROMPT: t(locale, 'wizard.limit'),
    CONFIRM_PROMPT: t(locale, 'wizard.confirm'),
    PDF_PROMPT: t(locale, 'wizard.pdfPrompt')
  };
}

module.exports = {
  getPrompts
};
