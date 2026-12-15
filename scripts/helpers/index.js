'use strict';

const path = require('path');
const { stripHTML, unescapeHTML } = require('hexo-util');
const { sizeFromFile } = require('../lib/image-size');

const CJK_RE = /[\u3400-\u9fff\uf900-\ufaff]/g;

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

function wordCount(page) {
  const text = cleanText(page && page.content);
  const cjk = (text.match(CJK_RE) || []).length;
  const latin = (text.replace(CJK_RE, ' ').match(/[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*/g) || []).length;
  return cjk + latin;
}

function resolveAsset(page, raw) {
  if (!raw || typeof raw !== 'string') return '';
  if (/^(?:[a-z]+:)?\/\//i.test(raw) || raw.startsWith('/') || raw.startsWith('data:')) {
    return raw;
  }
  const base = (page && page.path ? page.path : '').replace(/\/+$/, '');
  return (base ? base + '/' : '') + raw.replace(/^\.?\//, '');
}

function resolveImageFile(page, raw) {
  if (!raw || typeof raw !== 'string') return '';
  if (/^(?:[a-z]+:)?\/\//i.test(raw) || raw.startsWith('data:')) return '';

  let clean = raw.split(/[?#]/)[0].replace(/\\/g, '/');
  try {
    clean = decodeURIComponent(clean);
  } catch (error) {
    // Keep the original path when decoding fails.
  }

  if (clean.startsWith('/')) {
    return path.join(hexo.source_dir, clean.replace(/^\/+/, ''));
  }

  let assetDir = page.asset_dir;
  if (!assetDir && page.source) {
    assetDir = path.join(hexo.source_dir, page.source.replace(/\.(md|markdown)$/i, ''));
  }
  if (!assetDir) return '';

  return path.join(assetDir, clean.replace(/^\.?\//, ''));
}

hexo.extend.helper.register('claudy_image_dimensions', function(page) {
  if (!page || !page.banner_img) return null;
  const filePath = resolveImageFile(page, page.banner_img);
  if (!filePath) return null;
  const size = sizeFromFile(filePath);
  return size && size.width > 0 && size.height > 0
    ? { width: size.width, height: size.height }
    : null;
});

hexo.extend.helper.register('claudy_to_array', function(collection) {
  return toArray(collection);
});

hexo.extend.helper.register('claudy_excerpt', function(page, length) {
  const limit = typeof length === 'number' ? length : 120;
  let text = cleanText((page && (page.excerpt || page.description || page.content)) || '');
  if (limit > 0 && text.length > limit) {
    text = text.slice(0, limit).trimEnd() + '…';
  }
  return text;
});

hexo.extend.helper.register('claudy_og_image', function(page) {
  if (!page) return '';
  return resolveAsset(page, page.og_img || page.cover || page.banner_img || '');
});

hexo.extend.helper.register('claudy_hero_image', function(page) {
  if (!page) return '';
  return resolveAsset(page, page.banner_img || '');
});

hexo.extend.helper.register('claudy_word_count', function(page) {
  return wordCount(page);
});

hexo.extend.helper.register('claudy_reading_time', function(page) {
  const theme = this.theme || {};
  const wpm = (theme.post && theme.post.words_per_minute) || 300;
  return Math.max(1, Math.ceil(wordCount(page) / wpm));
});

hexo.extend.helper.register('claudy_nav_active', function(item) {
  const current = ((this.page && this.page.path) || '')
    .replace(/index\.html$/, '')
    .replace(/^\/+/, '');
  const target = (item.url || '/').replace(/^\/+|\/+$/g, '');

  if (!target) {
    return current === '' || current === 'index.html' || /^page\/\d+\//.test(current);
  }
  return current === target || current.startsWith(target + '/');
});

hexo.extend.helper.register('claudy_top_tags', function(limit) {
  const site = this.site || {};
  const count = typeof limit === 'number' ? limit : 6;
  return toArray(site.tags || [])
    .sort((a, b) => (b.length || 0) - (a.length || 0))
    .slice(0, count);
});

hexo.extend.helper.register('claudy_group_posts_by_year', function(collection) {
  const posts = toArray(collection);
  const groups = new Map();
  posts.forEach(post => {
    const year = post.date && typeof post.date.format === 'function'
      ? post.date.format('YYYY')
      : String(new Date(post.date).getFullYear());
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(post);
  });
  return Array.from(groups, ([year, items]) => ({ year, posts: items }))
    .sort((a, b) => Number(b.year) - Number(a.year));
});

hexo.extend.helper.register('claudy_page_links', function(page, paginationDir) {
  const current = Number(page.current) || 1;
  const total = Number(page.total) || 1;
  if (total <= 1) return [];

  const dir = paginationDir || 'page';
  const base = page.base || '/';
  const makeUrl = n => {
    if (n === 1) return base;
    return String(base).replace(/\/?$/, '/') + dir + '/' + n + '/';
  };

  const numbers = new Set([1, total, current - 1, current, current + 1]);
  const sorted = Array.from(numbers).filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
  const links = [];
  let previous = 0;
  sorted.forEach(n => {
    if (previous && n - previous > 1) links.push({ ellipsis: true });
    links.push({ num: n, url: makeUrl(n), current: n === current });
    previous = n;
  });
  return links;
});

const UI_ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  'file-text': '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.07 0l2-2a5 5 0 0 0-7.07-7.07l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.07 0l-2 2A5 5 0 0 0 12 20.07l1.1-1.1"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>',
  bilibili: '<path d="M6 5 4 3m14 2 2-2M5 6h14a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z"/><path d="M8 11v2m8-2v2"/>'
};

hexo.extend.helper.register('claudy_icon', function(name, size) {
  const inner = UI_ICONS[name];
  if (!inner) return '';
  const s = Number(size) || 20;
  return `<svg class="icon icon--${name}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
});
