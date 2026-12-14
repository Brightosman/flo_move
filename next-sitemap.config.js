/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://www.floremoval.com',
  generateRobotsTxt: true,
  autoLastmod: false,
  exclude: ['/admin', '/admin/*', '/signin', '/signup', '/api/*'],
};
