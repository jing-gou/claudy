(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */

  var THEME_KEY = 'claudy-theme';
  var themeToggle = document.querySelector('[data-theme-toggle]');
  var systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  function readStoredTheme() {
    try {
      var value = localStorage.getItem(THEME_KEY);
      return value === 'light' || value === 'dark' ? value : '';
    } catch (error) {
      return '';
    }
  }

  function updateThemeLabel() {
    if (!themeToggle) return;
    var isDark = root.getAttribute('data-theme') === 'dark';
    var label = isDark ? body.dataset.themeLightLabel : body.dataset.themeDarkLabel;
    if (label) {
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
  }

  function applyTheme(value, persist) {
    root.setAttribute('data-theme', value);
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, value);
      } catch (error) {}
    }
    updateThemeLabel();
  }

  updateThemeLabel();

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  if (typeof systemTheme.addEventListener === 'function') {
    systemTheme.addEventListener('change', function (event) {
      if (!readStoredTheme()) applyTheme(event.matches ? 'dark' : 'light', false);
    });
  }

  /* ---------- Dialogs ---------- */

  function syncLock() {
    root.classList.toggle('is-locked', !!document.querySelector('dialog[open]'));
  }

  function showDialog(dialog) {
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    syncLock();
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      syncLock();
    }
  }

  document.querySelectorAll('dialog').forEach(function (dialog) {
    dialog.addEventListener('close', syncLock);
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeDialog(dialog);
    });
  });

  /* ---------- Mobile drawer ---------- */

  var drawer = document.getElementById('mobile-menu');
  var menuToggle = document.querySelector('[data-menu-toggle]');

  function openDrawer() {
    if (!drawer) return;
    var search = document.getElementById('search-dialog');
    if (search && search.open) closeDialog(search);
    showDialog(drawer);
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    closeDialog(drawer);
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', openDrawer);
  }

  if (drawer) {
    drawer.querySelectorAll('[data-menu-close]').forEach(function (button) {
      button.addEventListener('click', closeDrawer);
    });
    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeDrawer);
    });
    drawer.addEventListener('close', function () {
      if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    });
  }

  /* ---------- Search ---------- */

  var searchDialog = document.getElementById('search-dialog');
  var searchInput = searchDialog ? searchDialog.querySelector('[data-search-input]') : null;
  var searchInitial = searchDialog ? searchDialog.querySelector('[data-search-initial]') : null;
  var searchResults = searchDialog ? searchDialog.querySelector('[data-search-results]') : null;
  var searchUrl = body.getAttribute('data-search-url');
  var searchIndex = null;
  var searchLoading = false;
  var searchFailed = false;
  var selectedResult = -1;

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function loadSearchIndex() {
    if (searchIndex || searchLoading || !searchUrl) return;
    searchLoading = true;
    fetch(searchUrl, { credentials: 'same-origin' })
      .then(function (response) {
        if (!response.ok) throw new Error('Search index request failed');
        return response.json();
      })
      .then(function (data) {
        searchIndex = Array.isArray(data) ? data : [];
        searchFailed = false;
        if (searchInput && searchInput.value.trim()) renderSearch();
      })
      .catch(function () {
        searchFailed = true;
        if (searchInput && searchInput.value.trim()) renderSearch();
      })
      .finally(function () {
        searchLoading = false;
      });
  }

  function appendHighlighted(parent, text, tokens) {
    var value = String(text || '');
    if (!tokens.length) {
      parent.appendChild(document.createTextNode(value));
      return;
    }
    var pattern = new RegExp('(' + tokens.map(escapeRegExp).join('|') + ')', 'gi');
    var parts = value.split(pattern);
    var tokenSet = new Set(tokens.map(function (token) { return token.toLowerCase(); }));

    parts.forEach(function (part) {
      if (!part) return;
      if (tokenSet.has(part.toLowerCase())) {
        var mark = document.createElement('mark');
        mark.textContent = part;
        parent.appendChild(mark);
      } else {
        parent.appendChild(document.createTextNode(part));
      }
    });
  }

  function makeSnippet(item, tokens) {
    var text = item.content || item.excerpt || '';
    if (!text) return '';
    var lower = text.toLowerCase();
    var position = -1;
    tokens.forEach(function (token) {
      var found = lower.indexOf(token);
      if (found !== -1 && (position === -1 || found < position)) position = found;
    });
    if (position === -1) return text.slice(0, 150) + (text.length > 150 ? '…' : '');

    var start = Math.max(0, position - 36);
    var end = Math.min(text.length, position + 130);
    return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
  }

  function scoreItem(item, tokens) {
    var title = String(item.title || '').toLowerCase();
    var tags = (item.tags || []).join(' ').toLowerCase();
    var categories = (item.categories || []).join(' ').toLowerCase();
    var content = String(item.content || '').toLowerCase();
    var score = 0;

    for (var i = 0; i < tokens.length; i += 1) {
      var token = tokens[i];
      var hit = false;
      if (title.indexOf(token) !== -1) { score += 120; hit = true; }
      if (tags.indexOf(token) !== -1) { score += 45; hit = true; }
      if (categories.indexOf(token) !== -1) { score += 30; hit = true; }
      if (content.indexOf(token) !== -1) { score += 8; hit = true; }
      if (!hit) return -1;
    }
    return score;
  }

  function setSearchState(mode) {
    if (!searchInitial || !searchResults) return;
    searchInitial.hidden = mode !== 'initial';
    searchResults.hidden = mode === 'initial';
  }

  function renderSearchError() {
    if (!searchResults) return;
    searchResults.textContent = '';
    var empty = document.createElement('div');
    empty.className = 'search-empty';
    var dot = document.createElement('span');
    dot.className = 'search-empty__dot';
    dot.setAttribute('aria-hidden', 'true');
    var text = document.createElement('p');
    text.textContent = body.dataset.searchError || 'Search is unavailable.';
    empty.appendChild(dot);
    empty.appendChild(text);
    searchResults.appendChild(empty);
    setSearchState('results');
  }

  function setSelectedResult(index) {
    if (!searchResults) return;
    var links = Array.prototype.slice.call(searchResults.querySelectorAll('.search-result'));
    if (!links.length) {
      selectedResult = -1;
      return;
    }
    selectedResult = (index + links.length) % links.length;
    links.forEach(function (link, linkIndex) {
      link.classList.toggle('is-selected', linkIndex === selectedResult);
      if (linkIndex === selectedResult) link.scrollIntoView({ block: 'nearest' });
    });
  }

  function renderSearch() {
    if (!searchDialog || !searchInput || !searchResults) return;
    var query = searchInput.value.trim();

    if (!query) {
      selectedResult = -1;
      searchResults.textContent = '';
      setSearchState('initial');
      return;
    }

    if (searchFailed) {
      renderSearchError();
      return;
    }

    if (!searchIndex) {
      setSearchState('initial');
      return;
    }

    var tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    var matches = searchIndex
      .map(function (item) {
        return { item: item, score: scoreItem(item, tokens) };
      })
      .filter(function (entry) {
        return entry.score >= 0;
      })
      .sort(function (a, b) {
        return b.score - a.score || String(b.item.date).localeCompare(String(a.item.date));
      })
      .slice(0, 20)
      .map(function (entry) {
        return entry.item;
      });

    searchResults.textContent = '';
    selectedResult = -1;

    if (!matches.length) {
      var empty = document.createElement('div');
      empty.className = 'search-empty';
      var dot = document.createElement('span');
      dot.className = 'search-empty__dot';
      dot.setAttribute('aria-hidden', 'true');
      var text = document.createElement('p');
      text.textContent = body.dataset.searchEmpty || 'No results';
      empty.appendChild(dot);
      empty.appendChild(text);
      searchResults.appendChild(empty);
      setSearchState('results');
      return;
    }

    matches.forEach(function (item) {
      var link = document.createElement('a');
      link.className = 'search-result';
      link.href = item.url;

      var title = document.createElement('span');
      title.className = 'search-result__title';
      appendHighlighted(title, item.title, tokens);

      var snippet = document.createElement('span');
      snippet.className = 'search-result__snippet';
      appendHighlighted(snippet, makeSnippet(item, tokens), tokens);

      link.appendChild(title);
      link.appendChild(snippet);
      link.addEventListener('click', function () {
        closeDialog(searchDialog);
      });
      searchResults.appendChild(link);
    });

    setSearchState('results');
  }

  function openSearch() {
    if (!searchDialog) return;
    if (drawer && drawer.open) closeDialog(drawer);
    showDialog(searchDialog);
    loadSearchIndex();
    if (searchInput) {
      window.requestAnimationFrame(function () {
        searchInput.focus({ preventScroll: true });
        if (!searchInput.value) renderSearch();
      });
    }
  }

  function closeSearch() {
    closeDialog(searchDialog);
  }

  document.querySelectorAll('[data-search-open]').forEach(function (button) {
    button.addEventListener('click', openSearch);
  });

  if (searchDialog) {
    searchDialog.querySelectorAll('[data-search-close]').forEach(function (button) {
      button.addEventListener('click', closeSearch);
    });
    if (searchInput) {
      var inputTimer = null;
      searchInput.addEventListener('input', function () {
        window.clearTimeout(inputTimer);
        inputTimer = window.setTimeout(renderSearch, 100);
      });
      searchInput.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setSelectedResult(selectedResult + 1);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          setSelectedResult(selectedResult - 1);
        } else if (event.key === 'Enter') {
          var links = searchResults ? searchResults.querySelectorAll('.search-result') : [];
          var target = selectedResult >= 0 ? links[selectedResult] : links[0];
          if (target) {
            event.preventDefault();
            target.click();
          }
        }
      });
    }
  }

  document.addEventListener('keydown', function (event) {
    var key = event.key;
    var tag = document.activeElement && document.activeElement.tagName;
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable);

    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'k') {
      event.preventDefault();
      if (searchDialog && searchDialog.open) closeSearch();
      else openSearch();
      return;
    }

    if (key === '/' && !typing && !searchDialog?.open && !drawer?.open) {
      event.preventDefault();
      openSearch();
      return;
    }

    if (searchDialog && searchDialog.open && key === 'Escape') {
      event.preventDefault();
      closeSearch();
    }
  });

  /* ---------- Table of contents ---------- */

  var article = document.querySelector('[data-article]');
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.post__toc a[href^="#"], .toc-inline a[href^="#"]'));
  var tocContainers = Array.prototype.slice.call(document.querySelectorAll('.post__toc, .toc-inline__body'));
  var tocHeadings = [];

  if (article && tocLinks.length) {
    var tocMap = new Map();
    tocLinks.forEach(function (link) {
      var id;
      try {
        id = decodeURIComponent(link.getAttribute('href').slice(1));
      } catch (error) {
        id = link.getAttribute('href').slice(1);
      }
      if (!tocMap.has(id)) tocMap.set(id, []);
      tocMap.get(id).push(link);
    });

    tocHeadings = Array.prototype.slice.call(article.querySelectorAll('.prose h1[id], .prose h2[id], .prose h3[id], .prose h4[id], .prose h5[id], .prose h6[id]')).filter(function (heading) {
      return tocMap.has(heading.id);
    });

    var activeHeading = '';

    function updateTocIndicator(container) {
      var indicator = container.querySelector('[data-toc-indicator]');
      if (!indicator) return;

      var active = container.querySelector('.toc a.is-active, .toc__list a.is-active');
      if (!active) {
        indicator.style.opacity = '0';
        return;
      }

      var containerRect = container.getBoundingClientRect();
      var linkRect = active.getBoundingClientRect();
      if (!linkRect.height || !containerRect.height) {
        indicator.style.opacity = '0';
        return;
      }

      var top = linkRect.top - containerRect.top + container.scrollTop;
      indicator.style.height = linkRect.height + 'px';
      indicator.style.transform = 'translate3d(0,' + top + 'px,0)';
      indicator.style.opacity = '1';
      container.classList.add('has-toc-indicator');
    }

    function updateTocIndicators() {
      tocContainers.forEach(updateTocIndicator);
    }

    function setActiveHeading(id) {
      if (id === activeHeading) return;
      activeHeading = id;
      tocLinks.forEach(function (link) {
        var linkId;
        try {
          linkId = decodeURIComponent(link.getAttribute('href').slice(1));
        } catch (error) {
          linkId = link.getAttribute('href').slice(1);
        }
        link.classList.toggle('is-active', linkId === id);
        if (linkId === id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      updateTocIndicators();
    }

    function updateToc() {
      if (!tocHeadings.length) return;
      var current = tocHeadings[0];
      for (var i = 0; i < tocHeadings.length; i += 1) {
        if (tocHeadings[i].getBoundingClientRect().top <= 120) current = tocHeadings[i];
        else break;
      }
      if (current && current.id) setActiveHeading(current.id);
    }

    var tocTicking = false;
    window.addEventListener('scroll', function () {
      if (tocTicking) return;
      tocTicking = true;
      window.requestAnimationFrame(function () {
        updateToc();
        tocTicking = false;
      });
    }, { passive: true });
    window.addEventListener('resize', function () {
      updateToc();
      updateTocIndicators();
    });

    document.querySelectorAll('.toc-inline').forEach(function (details) {
      details.addEventListener('toggle', updateTocIndicators);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateTocIndicators);
    }

    updateToc();
    updateTocIndicators();

    tocLinks.forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

        var href = link.getAttribute('href');
        if (!href || href.charAt(0) !== '#') return;

        var id;
        try {
          id = decodeURIComponent(href.slice(1));
        } catch (error) {
          id = href.slice(1);
        }

        var target = document.getElementById(id);
        if (!target) return;

        event.preventDefault();

        var header = document.querySelector('.site-header');
        var scrollMargin = parseFloat(window.getComputedStyle(target).scrollMarginTop);
        if (!scrollMargin) scrollMargin = (header ? header.offsetHeight : 72) + 20;
        var top = window.scrollY + target.getBoundingClientRect().top - scrollMargin;

        window.scrollTo({
          top: Math.max(0, top),
          behavior: reduceMotion ? 'auto' : 'smooth'
        });

        if (window.location.hash !== href) {
          try {
            window.history.pushState(null, '', href);
          } catch (error) {
            window.location.hash = href;
          }
        }

        target.classList.remove('is-toc-target');
        void target.offsetWidth;
        target.classList.add('is-toc-target');
        window.setTimeout(function () {
          target.classList.remove('is-toc-target');
        }, 1200);

        target.setAttribute('tabindex', '-1');
        try {
          target.focus({ preventScroll: true });
        } catch (error) {}

        target.addEventListener('blur', function () {
          target.removeAttribute('tabindex');
        }, { once: true });

        window.setTimeout(function () {
          if (document.activeElement !== target) target.removeAttribute('tabindex');
        }, 1500);
      });
    });
  }

  /* ---------- Reading progress and back-to-top ---------- */

  var progressBar = document.querySelector('[data-progress-bar]');
  var toTop = document.querySelector('[data-to-top]');

  function updateReadingState() {
    if (progressBar && article) {
      var rect = article.getBoundingClientRect();
      var articleTop = window.scrollY + rect.top;
      var maxScroll = Math.max(article.offsetHeight - window.innerHeight + 180, 1);
      var progress = Math.min(1, Math.max(0, (window.scrollY - articleTop + 100) / maxScroll));
      progressBar.style.width = (progress * 100).toFixed(2) + '%';
    }
    if (toTop) toTop.classList.toggle('is-visible', window.scrollY > 640);
  }

  if (progressBar || toTop) {
    var readingTicking = false;
    window.addEventListener('scroll', function () {
      if (readingTicking) return;
      readingTicking = true;
      window.requestAnimationFrame(function () {
        updateReadingState();
        readingTicking = false;
      });
    }, { passive: true });
    window.addEventListener('resize', updateReadingState);
    updateReadingState();
  }

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Code copy ---------- */

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } catch (error) {}
    textarea.remove();
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  document.querySelectorAll('figure.highlight').forEach(function (figure) {
    if (figure.querySelector('.code-toolbar')) return;
    var code = figure.querySelector('td.code pre') || figure.querySelector('pre');
    if (!code) return;

    var language = Array.prototype.slice.call(figure.classList).filter(function (name) {
      return name !== 'highlight';
    })[0] || 'code';
    var languageLabels = {
      plaintext: 'TEXT',
      text: 'TEXT',
      js: 'JS',
      ts: 'TS',
      html: 'HTML',
      css: 'CSS',
      bash: 'BASH',
      shell: 'SHELL',
      json: 'JSON',
      yaml: 'YAML',
      md: 'MD'
    };
    var toolbar = document.createElement('div');
    toolbar.className = 'code-toolbar';
    var label = document.createElement('span');
    label.textContent = languageLabels[language.toLowerCase()] || language.toUpperCase();
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy';
    button.textContent = body.dataset.copyLabel || 'Copy';

    button.addEventListener('click', function () {
      copyText(code.innerText).then(function () {
        button.textContent = body.dataset.copiedLabel || 'Copied';
        button.classList.add('is-copied');
        window.setTimeout(function () {
          button.textContent = body.dataset.copyLabel || 'Copy';
          button.classList.remove('is-copied');
        }, 1600);
      });
    });

    toolbar.appendChild(label);
    toolbar.appendChild(button);
    figure.insertBefore(toolbar, figure.firstChild);
  });

  /* ---------- Post hero tone ---------- */

  var hero = document.querySelector('[data-post-hero]');
  var heroImage = hero ? hero.querySelector('.post-hero__image') : null;

  function setHeroTone() {
    if (!hero || !heroImage) return;
    try {
      var canvas = document.createElement('canvas');
      var width = 40;
      var height = 40;
      canvas.width = width;
      canvas.height = height;
      var context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(heroImage, 0, 0, width, height);

      var startY = Math.floor(height * 0.5);
      var sampleWidth = Math.floor(width * 0.65);
      var pixels = context.getImageData(0, startY, sampleWidth, height - startY).data;
      var sum = 0;
      var count = 0;

      for (var i = 0; i < pixels.length; i += 4) {
        sum += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
        count += 1;
      }

      var luminance = count ? (sum / count) / 255 : 0;
      hero.setAttribute('data-hero-tone', luminance > 0.52 ? 'light' : 'dark');
    } catch (error) {
      hero.setAttribute('data-hero-tone', 'dark');
    }
  }

  if (hero && heroImage) {
    if (heroImage.complete && heroImage.naturalWidth) setHeroTone();
    else heroImage.addEventListener('load', setHeroTone, { once: true });
    heroImage.addEventListener('error', function () {
      hero.setAttribute('data-hero-tone', 'dark');
    }, { once: true });
  }

  /* ---------- Home preview rows ---------- */

  var homeRows = Array.prototype.slice.call(document.querySelectorAll('[data-home-row]'));

  function canPreview() {
    return window.matchMedia('(min-width: 769px)').matches;
  }

  function clearHomePreviewNames() {
    homeRows.forEach(function (row) {
      var stage = row.querySelector('.home-row__stage');
      if (stage) stage.style.viewTransitionName = '';
    });
  }

  function loadHomePreview(row) {
    var image = row.querySelector('[data-home-preview]');
    if (!image || !image.dataset.src || image.getAttribute('src')) return;

    image.src = image.dataset.src;
    if (image.complete && image.naturalWidth) {
      image.classList.add('is-loaded');
    } else {
      image.addEventListener('load', function () {
        image.classList.add('is-loaded');
      }, { once: true });
    }
  }

  function activateHomeRow(row) {
    if (!canPreview()) return;
    clearHomePreviewNames();
    var stage = row.querySelector('.home-row__stage');
    if (stage) stage.style.viewTransitionName = 'post-hero';
    loadHomePreview(row);
  }

  function deactivateHomeRow(row) {
    var link = row.querySelector('.home-row__main');
    if (link && link.matches(':focus-visible')) return;
    row.classList.remove('is-preview-active');
    var stage = row.querySelector('.home-row__stage');
    if (stage) stage.style.viewTransitionName = '';
  }

  function scheduleHomeDeactivate(row, type) {
    window.clearTimeout(row.__leaveTimer);
    if (type === 'pen') {
      row.__leaveTimer = window.setTimeout(function () {
        deactivateHomeRow(row);
      }, 180);
    } else {
      deactivateHomeRow(row);
    }
  }

  homeRows.forEach(function (row) {
    var link = row.querySelector('.home-row__main');
    if (!link) return;

    row.__pointerActive = false;
    row.__lastPointerType = '';
    row.__leaveTimer = null;

    row.addEventListener('pointerdown', function (event) {
      row.__lastPointerType = event.pointerType || '';
    });

    row.addEventListener('pointerenter', function (event) {
      if (!canPreview()) return;
      var type = event.pointerType || '';
      if (type !== 'pen' && type !== 'mouse') {
        if (type || !window.matchMedia('(any-pointer: fine)').matches) return;
      }
      window.clearTimeout(row.__leaveTimer);
      row.__lastPointerType = type;
      row.__pointerActive = true;
      row.classList.add('is-preview-active');
      activateHomeRow(row);
    });

    row.addEventListener('pointerleave', function (event) {
      if (event.pointerType === 'touch') return;
      row.__pointerActive = false;
      scheduleHomeDeactivate(row, event.pointerType || '');
    });

    row.addEventListener('pointercancel', function (event) {
      row.__pointerActive = false;
      scheduleHomeDeactivate(row, event.pointerType || '');
    });

    link.addEventListener('focus', function () {
      if (!canPreview()) return;
      if (!link.matches(':focus-visible')) return;
      window.clearTimeout(row.__leaveTimer);
      row.classList.add('is-preview-active');
      activateHomeRow(row);
    });

    link.addEventListener('click', function () {
      if (!canPreview()) return;
      window.clearTimeout(row.__leaveTimer);
      var type = row.__lastPointerType;
      if (!row.classList.contains('is-preview-active') && type !== 'pen' && type !== 'mouse') return;
      activateHomeRow(row);
    });

    link.addEventListener('blur', function () {
      if (row.__pointerActive) return;
      deactivateHomeRow(row);
    });
  });

  window.addEventListener('resize', function () {
    if (canPreview()) return;
    homeRows.forEach(function (row) {
      row.__pointerActive = false;
      row.classList.remove('is-preview-active');
      var stage = row.querySelector('.home-row__stage');
      if (stage) stage.style.viewTransitionName = '';
    });
  });

  /* ---------- Image galleries ---------- */

  var galleries = Array.prototype.slice.call(document.querySelectorAll('.image-gallery'));

  function layoutGallery(gallery) {
    if (!gallery.__claudyFigures) {
      gallery.__claudyFigures = Array.prototype.slice.call(gallery.querySelectorAll('.image-gallery__figure'));
      if (!gallery.__claudyFigures.length) {
        gallery.__claudyFigures = Array.prototype.slice.call(gallery.querySelectorAll('img')).map(function (image) {
          var figure = document.createElement('figure');
          figure.className = 'image-gallery__figure';
          image.parentNode.insertBefore(figure, image);
          figure.appendChild(image);
          return figure;
        });
      }
    }
    var figures = gallery.__claudyFigures;
    if (!figures.length) return;

    var width = gallery.clientWidth;
    if (!width) return;

    var gap = 10;
    var count = figures.length;
    var maxItems = width < 600 ? 2 : (count <= 3 ? count : 3);
    var rowCount = Math.ceil(count / maxItems);
    var baseSize = Math.floor(count / rowCount);
    var extra = count % rowCount;
    var cursor = 0;

    gallery.textContent = '';
    gallery.classList.add('is-justified');

    for (var rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
      var rowSize = baseSize + (rowIndex < extra ? 1 : 0);
      var rowFigures = figures.slice(cursor, cursor + rowSize);
      cursor += rowSize;

      var ratioSum = 0;
      rowFigures.forEach(function (figure) {
        var image = figure.querySelector('img');
        if (!image) return;
        var imageWidth = Number(image.getAttribute('width')) || image.naturalWidth || 4;
        var imageHeight = Number(image.getAttribute('height')) || image.naturalHeight || 3;
        ratioSum += imageWidth / imageHeight;
      });
      if (!ratioSum) ratioSum = 1;

      var idealHeight = (width - gap * (rowFigures.length - 1)) / ratioSum;
      var rowHeight = Math.min(idealHeight, 320);
      var row = document.createElement('div');
      row.className = 'image-gallery__row';

      rowFigures.forEach(function (figure) {
        var image = figure.querySelector('img');
        if (!image) return;
        var imageWidth = Number(image.getAttribute('width')) || image.naturalWidth || 4;
        var imageHeight = Number(image.getAttribute('height')) || image.naturalHeight || 3;
        var ratio = imageWidth / imageHeight;
        var item = document.createElement('div');
        item.className = 'image-gallery__item';
        item.style.width = (ratio * rowHeight) + 'px';
        item.style.height = rowHeight + 'px';
        item.appendChild(figure);
        row.appendChild(item);
      });

      gallery.appendChild(row);
    }
  }

  function layoutGalleries() {
    galleries.forEach(layoutGallery);
  }

  if (galleries.length) {
    layoutGalleries();
    var galleryResizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(galleryResizeTimer);
      galleryResizeTimer = window.setTimeout(layoutGalleries, 150);
    });
  }

  /* ---------- Single image inset ---------- */

  var imageInsetMode = body.dataset.imageInset || 'auto';

  if (article && imageInsetMode !== 'off') {
    article.querySelectorAll('.image-single').forEach(function (figure) {
      var image = figure.querySelector('img');
      if (!image) return;

      function applyInset() {
        if (!image.naturalWidth || !image.naturalHeight) return;
        var portrait = image.naturalHeight >= image.naturalWidth;
        var inline = figure.getAttribute('data-inline') === 'true';
        figure.dataset.orientation = image.naturalHeight === image.naturalWidth
          ? 'square'
          : (portrait ? 'portrait' : 'landscape');
        figure.classList.toggle('image-single--portrait', portrait && image.naturalHeight !== image.naturalWidth);
        figure.classList.toggle('image-single--square', image.naturalHeight === image.naturalWidth);
        figure.classList.toggle('image-single--landscape', !portrait && image.naturalHeight !== image.naturalWidth);
        if (imageInsetMode === 'always' || (imageInsetMode === 'auto' && inline && portrait)) {
          figure.classList.add('is-inset');
        }
      }

      if (image.complete && image.naturalWidth) applyInset();
      else image.addEventListener('load', applyInset, { once: true });
    });
  }

  /* ---------- Image captions ---------- */

  var captionTargets = Array.prototype.slice.call(document.querySelectorAll('.image-frame, .image-gallery__figure'));

  captionTargets.forEach(function (target) {
    target.addEventListener('pointerenter', function (event) {
      var type = event.pointerType || '';
      if (type !== 'pen' && type !== 'mouse') {
        if (type || !window.matchMedia('(any-pointer: fine)').matches) return;
      }
      target.classList.add('is-caption-active');
    });

    target.addEventListener('pointerleave', function (event) {
      if (event.pointerType === 'touch') return;
      target.classList.remove('is-caption-active');
    });

    target.addEventListener('pointercancel', function () {
      target.classList.remove('is-caption-active');
    });
  });

  /* ---------- Lightbox ---------- */

  var lightbox = document.getElementById('lightbox');
  var lightboxImage = lightbox ? lightbox.querySelector('[data-lightbox-image]') : null;
  var lightboxClose = lightbox ? lightbox.querySelector('[data-lightbox-close]') : null;

  if (lightbox && lightboxImage && article) {
    article.querySelectorAll('.prose img').forEach(function (image) {
      if (image.closest('a')) return;
      image.addEventListener('click', function () {
        lightboxImage.src = image.currentSrc || image.src;
        lightboxImage.alt = image.alt || '';
        showDialog(lightbox);
      });
    });

    if (lightboxClose) lightboxClose.addEventListener('click', function () { closeDialog(lightbox); });
    lightbox.addEventListener('close', function () {
      lightboxImage.removeAttribute('src');
    });
  }
})();
