const { createBooruStubProvider } = require('./booruClient');

module.exports = createBooruStubProvider({
  id: 'danbooru',
  apiUrl: 'https://danbooru.donmai.us/posts.json'
});
