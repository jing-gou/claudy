'use strict';

const fs = require('fs');
const path = require('path');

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

function themeConfig() {
  return hexo.theme.config || {};
}

hexo.extend.generator.register('claudy_archive', function(locals) {
  const theme = themeConfig();
  if (theme.archive && theme.archive.enable === false) return;

  const sourcePage = path.join(hexo.source_dir, 'archives', 'index.md');
  if (fs.existsSync(sourcePage)) return;

  return {
    path: 'archives/index.html',
    layout: 'archive',
    data: {
      title: '归档',
      posts: toArray(locals.posts.sort('-date'))
    }
  };
});

hexo.extend.generator.register('claudy_categories', function(locals) {
  const theme = themeConfig();
  if (theme.categories && theme.categories.enable === false) return;

  const categories = toArray(locals.categories.sort('name'));
  const routes = [{
    path: 'categories/index.html',
    layout: 'categories',
    data: {
      title: '分类',
      categories
    }
  }];

  categories.forEach(category => {
    const posts = toArray(category.posts.sort('-date'));
    if (!posts.length) return;

    const base = String(category.path || '').replace(/^\/+/, '');
    if (!base) return;

    routes.push({
      path: (base.endsWith('/') ? base : base + '/') + 'index.html',
      layout: 'category',
      data: {
        title: category.name,
        category,
        posts
      }
    });
  });

  return routes;
});

hexo.extend.generator.register('claudy_tags', function(locals) {
  const theme = themeConfig();
  if (theme.tags && theme.tags.enable === false) return;

  const tags = toArray(locals.tags)
    .sort((a, b) => (b.length || 0) - (a.length || 0));

  return {
    path: 'tags/index.html',
    layout: 'tags',
    data: {
      title: '标签',
      tags
    }
  };
});

hexo.extend.generator.register('claudy_404', function() {
  const theme = themeConfig();
  const config = theme.page404 || {};
  if (config.enable === false) return;

  if (fs.existsSync(path.join(hexo.source_dir, '404.html'))) return;

  return {
    path: '404.html',
    layout: '404',
    data: {
      title: config.title || '404'
    }
  };
});
