const { createBooruStubProvider } = require('./booruClient');

module.exports = createBooruStubProvider({
  id: 'yandere',
  apiUrl: 'https://yande.re/post.json'
});
