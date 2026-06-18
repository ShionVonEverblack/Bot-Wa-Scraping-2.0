const { createBooruStubProvider } = require('./booruClient');

module.exports = createBooruStubProvider({
  id: 'konachan',
  apiUrl: 'https://konachan.com/post.json'
});
