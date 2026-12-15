'use strict';

const { stripHTML, unescapeHTML } = require('hexo-util');

function toArray(collection) {
  if (!collection) return [];
  if (Array.isArray(collection)) return collection;
  if (typeof collection.toArray === 'function') return collection.toArray();
  if (typeof collection.each === 'function') {
    const result = [];
    collection.each(item => result.push(item));
    return result;
  }
  return Array.from(collection);
}

function cleanText(html) {
  return unescapeHTML(stripHTML(html || ''))
    .replace(/\s+/g, ' ')
    .trim();
}

hexo.extend.generator.register('claudy_search_index', function(locals) {
  const theme = hexo.theme.config || {};
  const config = theme.search || {};
  if (config.enable === false) return;

  const root = hexo.config.root || '/';
  const rootPrefix = root.endsWith('/') ? root : root + '/';
  const limit = Number(config.content_length) || 6000;

  const posts = toArray(locals.posts.sort('-date')).map(post => {
    const content = cleanText(post.content).slice(0, limit);
    const excerpt = cleanText(post.excerpt || post.description || content).slice(0, 160);
    const tags = toArray(post.tags).map(tag => tag.name);
    const categories = toArray(post.categories).map(category => category.name);

    return {
      title: post.title || '',
      url: rootPrefix + String(post.path || '').replace(/^\/+/, ''),
      date: post.date && typeof post.date.format === 'function'
        ? post.date.format('YYYY-MM-DD')
        : String(post.date).slice(0, 10),
      tags,
      categories,
      excerpt,
      content
    };
  });

  return {
    path: String(config.path || '/search.json').replace(/^\/+/, ''),
    data: JSON.stringify(posts)
  };
});
