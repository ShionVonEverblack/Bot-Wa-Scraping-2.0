module.exports = async function helpHandler({ client, chat, args }) {
  const topic = (args._[0] || '').toLowerCase();
  const topics = {
    scraping: `*Help: Scraping*\n${'`/scrape "keyword" --type papers --format json --limit 10`'}\nFlags: --type, --format, --limit, --delivery, --provider, --provider-fallback, --page, --cursor, --dedupe, --sort, --ai summary, --image-mode meta|files|both, --max-image-mb, --max-total-mb`,
    jobs: `*Help: Jobs*\n${'`/status <jobId>`'}\n${'`/next <jobId>`'}\n${'`/continue <jobId> --page 3`'}\n${'`/cancel <jobId>`'}`,
    watch: `*Help: Watch*\n${'`/watch "keyword" --type papers --every daily`'}\n${'`/watches`'}\n${'`/unwatch <watchId>`'}`,
    ai: `*Help: AI*\n${'`/ai <question>`'}\n${'`/scrape "keyword" --ai summary`'}\nReply image + ${'`/analyze`'}`
  };

  if (topic && topics[topic]) {
    await client.sendMessage(chat.id._serialized, topics[topic]);
    return;
  }

  const help = `*Help*\n\nGunakan command berikut:\n- /menu: tampilkan fitur lengkap\n- /menu short | /menu full | /menu <section>\n- /how | /how <topic>\n- /scrape <keyword> --type images|papers|datasets|general --format json|jsonl|csv|tsv|html|excel|sql|txt --limit 10 --delivery dm|group --ai summary\n- /paper <identifier>\n- /resolve <identifier>\n- /send <jobId>\n- /compress <jobId>\n- /status <jobId>\n- /next <jobId>\n- /continue <jobId> --page 3\n- /watch <keyword> --type papers|datasets --every daily|weekly\n- /watches\n- /unwatch <watchId>\n- /settings\n- /lang id|en\n- /health\n\nWizard mode aktif jika kamu menyapa atau minta data tanpa command.\nGunakan /help <topic> (scraping/jobs/watch/ai).`;

  await client.sendMessage(chat.id._serialized, help);
};
