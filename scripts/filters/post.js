'use strict';

const path = require('path');
const { sizeFromFile } = require('../lib/image-size');

function getAttr(tag, name) {
  const match = tag.match(new RegExp('\\b' + name + '="([^"]*)"', 'i'));
  return match ? match[1] : '';
}

function imageDimensions(tag) {
  const width = Number(getAttr(tag, 'width'));
  const height = Number(getAttr(tag, 'height'));
  return width > 0 && height > 0 ? { width, height } : null;
}

function themeConfig() {
  return (hexo.theme && hexo.theme.config) || {};
}

function resolveImagePath(post, src) {
  if (!src || /^(?:[a-z]+:)?\/\//i.test(src) || src.startsWith('data:')) return '';

  let clean = String(src).split(/[?#]/)[0].replace(/\\/g, '/');
  try {
    clean = decodeURIComponent(clean);
  } catch (error) {
    // Keep the original path when decoding fails.
  }

  if (clean.startsWith('/')) {
    return path.join(hexo.source_dir, clean.replace(/^\/+/, ''));
  }

  let assetDir = post.asset_dir;
  if (!assetDir && post.source) {
    assetDir = path.join(hexo.source_dir, post.source.replace(/\.(md|markdown)$/i, ''));
  }
  if (!assetDir) return '';

  return path.join(assetDir, clean.replace(/^\.?\//, ''));
}

function addDimensions(tag, post) {
  if (imageDimensions(tag)) return tag;
  if (/\bwidth=/i.test(tag) || /\bheight=/i.test(tag)) return tag;

  const src = getAttr(tag, 'src');
  const filePath = resolveImagePath(post, src);
  if (!filePath) return tag;

  const size = sizeFromFile(filePath);
  if (!size) return tag;

  return tag.replace(/<img\b/i, `<img width="${size.width}" height="${size.height}"`);
}

function orientationOf(tag) {
  const size = imageDimensions(tag);
  if (!size) return 'unknown';
  if (size.height > size.width) return 'portrait';
  if (size.height === size.width) return 'square';
  return 'landscape';
}

function captionFor(tag) {
  const text = getAttr(tag, 'alt') || getAttr(tag, 'title');
  if (!text) return '';
  return `<span class="image-caption" aria-hidden="true">${text}</span>`;
}

function renderSingle(imageTag, betweenParagraphs, enoughFollowingText) {
  const theme = themeConfig();
  const mode = (theme.post && theme.post.image_inset) || 'auto';
  const orientation = orientationOf(imageTag);
  const inline = betweenParagraphs && enoughFollowingText;
  let inset = false;

  if (mode === 'always') {
    inset = true;
  } else if (mode === 'auto' && inline) {
    inset = orientation === 'portrait' || orientation === 'square';
  }

  const orientationClass = orientation === 'unknown' ? '' : ` image-single--${orientation}`;
  const frame = `<div class="image-frame">${imageTag}${captionFor(imageTag)}</div>`;
  return `<figure class="image-single${orientationClass}${inset ? ' is-inset' : ''}" data-orientation="${orientation}" data-inline="${inline ? 'true' : 'false'}">${frame}</figure>`;
}

function renderGallery(images) {
  const count = images.length;
  let modifier = 'image-gallery--many';
  if (count === 2) modifier = 'image-gallery--2';
  else if (count === 3) modifier = 'image-gallery--3';
  else if (count === 4) modifier = 'image-gallery--4';

  const figures = images.map(tag => `<figure class="image-gallery__figure">${tag}${captionFor(tag)}</figure>`).join('');
  return `<div class="image-gallery ${modifier}" data-count="${count}">${figures}</div>`;
}

function betweenParagraphs(html, match) {
  const before = html.slice(0, match.start);
  const after = html.slice(match.end);
  return /<\/p>\s*$/.test(before) && /^\s*<p\b/i.test(after);
}

function followingTextLength(html, match) {
  const after = html.slice(match.end);
  const paragraph = after.match(/^\s*<p\b[^>]*>([\s\S]*?)<\/p>/i);
  if (!paragraph) return 0;
  return paragraph[1]
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, '')
    .length;
}

function wrapImages(html, post) {
  const theme = themeConfig();
  const pattern = /<p>\s*(<img\b[^>]*>)\s*<\/p>/gi;
  const matches = [];
  let match;

  while ((match = pattern.exec(html))) {
    matches.push({
      start: match.index,
      end: pattern.lastIndex,
      image: match[1]
    });
  }

  if (!matches.length) return html;

  const galleryEnabled = !theme.post || theme.post.gallery !== false;
  let output = '';
  let cursor = 0;
  let index = 0;

  while (index < matches.length) {
    let end = index + 1;
    while (end < matches.length && /^\s*$/.test(html.slice(matches[end - 1].end, matches[end].start))) {
      end += 1;
    }

    const group = matches.slice(index, end);
    output += html.slice(cursor, group[0].start);

    if (group.length === 1) {
      const between = betweenParagraphs(html, group[0]);
      const enough = between && followingTextLength(html, group[0]) >= 80;
      output += renderSingle(group[0].image, between, enough);
    } else if (galleryEnabled) {
      output += renderGallery(group.map(item => item.image));
    } else {
      output += html.slice(group[0].start, group[group.length - 1].end);
    }

    cursor = group[group.length - 1].end;
    index = end;
  }

  output += html.slice(cursor);
  return output;
}

hexo.extend.filter.register('after_post_render', function(data) {
  if (!data || typeof data.content !== 'string') return data;

  // Add intrinsic dimensions so the browser can reserve space before images load.
  data.content = data.content.replace(/<img\b[^>]*>/gi, tag => addDimensions(tag, data));

  // Let the browser defer off-screen images.
  data.content = data.content.replace(/<img\b(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"');

  // Group consecutive image-only paragraphs and mark single images for optional inset layout.
  data.content = wrapImages(data.content, data);

  // Make wide Markdown tables scrollable. Highlight.js also emits tables,
  // so park code figures first and only wrap tables outside them.
  const figures = [];
  let content = data.content.replace(/<figure class="highlight[\s\S]*?<\/figure>/gi, figure => {
    figures.push(figure);
    return `\n@@CLAUDY_HIGHLIGHT_${figures.length - 1}@@\n`;
  });

  content = content.replace(/<table\b[\s\S]*?<\/table>/gi, table => `<div class="table-wrap">${table}</div>`);
  content = content.replace(/@@CLAUDY_HIGHLIGHT_(\d+)@@/g, (placeholder, index) => figures[Number(index)] || placeholder);

  data.content = content;
  return data;
});
