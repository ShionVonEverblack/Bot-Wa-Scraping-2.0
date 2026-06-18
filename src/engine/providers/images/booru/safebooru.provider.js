const { createBooruStubProvider } = require('./booruClient');

module.exports = createBooruStubProvider({
  id: 'safebooru',
  apiUrl: 'https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1'
});
