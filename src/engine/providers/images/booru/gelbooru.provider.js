const { createBooruStubProvider } = require('./booruClient');

module.exports = createBooruStubProvider({
  id: 'gelbooru',
  apiUrl: 'https://gelbooru.com/index.php?page=dapi&s=post&q=index&json=1'
});
