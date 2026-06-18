const config = require('../../config');

const STRINGS = {
  id: {
    'wizard.intent': 'Mau cari apa? (default: General)\n\n1. Images\n2. Papers\n3. Datasets\n4. General Search\n5. Download Paper (PDF)\n\nReply angka/teks atau ketik skip.',
    'wizard.keyword': 'Ketik keyword-nya:',
    'wizard.format': 'Output format? (default: JSON)\n\n1. JSON\n2. CSV\n3. HTML\n4. Excel\n5. SQL\n\nReply angka/teks atau ketik skip.',
    'wizard.provider': 'Provider? (default: auto). Ketik id provider atau skip.',
    'wizard.delivery': 'Kirim ke grup atau DM? (default: DM)\n\n1. Group\n2. DM\n\nReply angka/teks atau ketik skip.',
    'wizard.limit': 'Mau berapa hasil? (1-50, default: 10)\nReply angka atau skip.',
    'wizard.confirm': 'Konfirmasi? (ya/tidak)',
    'wizard.pdfPrompt': 'Punya identifier/link? (DOI/arXiv/PMCID/PMID/URL)\nKetik identifier atau "skip" untuk cari dulu.',
    'wizard.identifierInvalid': 'Identifier tidak dikenali. Coba DOI/arXiv/PMCID/PMID/URL atau ketik skip.',
    'wizard.cancelled': 'Wizard dibatalkan.',
    'wizard.expired': 'Session wizard kadaluarsa. Mulai lagi dengan sapaan atau permintaan data.',
    'wizard.invalidChoice': 'Pilihan tidak valid. Coba pilih 1-4.',
    'wizard.keywordEmpty': 'Keyword tidak boleh kosong.',
    'wizard.formatInvalid': 'Format tidak valid.',
    'wizard.providerInvalid': 'Provider tidak valid.',
    'wizard.deliveryInvalid': 'Pilihan delivery tidak valid.',
    'wizard.limitInvalid': 'Limit harus 1-{{max}}.',
    'wizard.confirmPrompt': 'Ringkasan request:\n- Type: {{type}}\n- Keyword: {{keyword}}\n- Format: {{format}}\n- Provider: {{provider}}\n- Limit: {{limit}}\n- Delivery: {{delivery}}\n\n{{confirmPrompt}}',
    'wizard.confirmDownload': 'Ringkasan download:\n- Identifier: {{identifier}}\n- Detected: {{detected}}\n- Delivery: {{delivery}}\n\n{{confirmPrompt}}',
    'wizard.confirmRepeat': 'Konfirmasi? (ya/tidak)',
    'wizard.jobAck': '✅ Job dibuat: {{jobId}}\n📌 Type: {{type}}\n🔎 Keyword: "{{keyword}}"\n⏳ Status: {{status}}\nCek: !status {{jobId}}',
    'lang.set': 'Bahasa diatur ke {{locale}}.',
    'lang.usage': 'Gunakan: !lang id|en atau /lang id|en'
  },
  en: {
    'wizard.intent': 'What do you want to search? (default: General)\n\n1. Images\n2. Papers\n3. Datasets\n4. General Search\n5. Download Paper (PDF)\n\nReply with number/text or type skip.',
    'wizard.keyword': 'Type the keyword:',
    'wizard.format': 'Output format? (default: JSON)\n\n1. JSON\n2. CSV\n3. HTML\n4. Excel\n5. SQL\n\nReply with number/text or type skip.',
    'wizard.provider': 'Provider? (default: auto). Type provider id or skip.',
    'wizard.delivery': 'Send to group or DM? (default: DM)\n\n1. Group\n2. DM\n\nReply with number/text or type skip.',
    'wizard.limit': 'How many results? (1-50, default: 10)\nReply with number or skip.',
    'wizard.confirm': 'Confirm? (yes/no)',
    'wizard.pdfPrompt': 'Do you have an identifier/link? (DOI/arXiv/PMCID/PMID/URL)\nSend it or type "skip" to search first.',
    'wizard.identifierInvalid': 'Identifier not recognized. Try DOI/arXiv/PMCID/PMID/URL or type skip.',
    'wizard.cancelled': 'Wizard cancelled.',
    'wizard.expired': 'Wizard session expired. Start again by greeting or requesting data.',
    'wizard.invalidChoice': 'Invalid choice. Please pick 1-4.',
    'wizard.keywordEmpty': 'Keyword cannot be empty.',
    'wizard.formatInvalid': 'Invalid format.',
    'wizard.providerInvalid': 'Invalid provider.',
    'wizard.deliveryInvalid': 'Invalid delivery option.',
    'wizard.limitInvalid': 'Limit must be 1-{{max}}.',
    'wizard.confirmPrompt': 'Request summary:\n- Type: {{type}}\n- Keyword: {{keyword}}\n- Format: {{format}}\n- Provider: {{provider}}\n- Limit: {{limit}}\n- Delivery: {{delivery}}\n\n{{confirmPrompt}}',
    'wizard.confirmDownload': 'Download summary:\n- Identifier: {{identifier}}\n- Detected: {{detected}}\n- Delivery: {{delivery}}\n\n{{confirmPrompt}}',
    'wizard.confirmRepeat': 'Confirm? (yes/no)',
    'wizard.jobAck': '✅ Job created: {{jobId}}\n📌 Type: {{type}}\n🔎 Keyword: "{{keyword}}"\n⏳ Status: {{status}}\nCheck: !status {{jobId}}',
    'lang.set': 'Language set to {{locale}}.',
    'lang.usage': 'Usage: !lang id|en or /lang id|en'
  }
};

function interpolate(text, vars) {
  if (!vars) return text;
  return text.replace(/{{(\w+)}}/g, (_, key) => (vars[key] !== undefined ? String(vars[key]) : ''));
}

function t(locale, key, vars) {
  const lang = STRINGS[locale] ? locale : config.defaultLocale;
  const value = STRINGS[lang][key] || STRINGS[config.defaultLocale][key] || key;
  return interpolate(value, vars);
}

module.exports = {
  t
};
