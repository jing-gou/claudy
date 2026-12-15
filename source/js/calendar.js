(function () {
  'use strict';

  var page = document.querySelector('[data-calendar-page]');
  if (!page) return;

  /* ---------- Copy feed URL ---------- */

  var copyButton = page.querySelector('[data-cal-copy]');
  var feedInput = document.getElementById('cal-feed-url');
  var copyStatus = page.querySelector('[data-cal-copy-status]');
  var copyResetTimer = null;

  function legacyCopy(value) {
    var helper = document.createElement('textarea');
    helper.value = value;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.top = '-1000px';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(helper);
    return ok;
  }

  function selectFeedUrl() {
    if (!feedInput) return;
    feedInput.focus();
    feedInput.select();
    try {
      feedInput.setSelectionRange(0, feedInput.value.length);
    } catch (error) {}
  }

  function showCopyResult(ok) {
    if (copyStatus) {
      copyStatus.textContent = ok ? '订阅链接已复制到剪贴板' : '复制失败，请手动复制选中的链接';
    }
    if (copyButton) {
      copyButton.textContent = ok ? '已复制' : '手动复制';
      copyButton.classList.toggle('is-copied', ok);
      window.clearTimeout(copyResetTimer);
      copyResetTimer = window.setTimeout(function () {
        copyButton.textContent = '复制链接';
        copyButton.classList.remove('is-copied');
        if (copyStatus) copyStatus.textContent = '';
      }, 2400);
    }
    if (!ok) selectFeedUrl();
  }

  function copyFeedUrl() {
    var value = feedInput ? feedInput.value : '';
    if (!value) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(value).then(function () {
        showCopyResult(true);
      }).catch(function () {
        showCopyResult(legacyCopy(value));
      });
    } else {
      showCopyResult(legacyCopy(value));
    }
  }

  if (copyButton) copyButton.addEventListener('click', copyFeedUrl);
  if (feedInput) {
    feedInput.addEventListener('focus', selectFeedUrl);
    feedInput.addEventListener('click', selectFeedUrl);
  }

  /* ---------- Next exam and countdown ---------- */

  var dataElement = document.getElementById('cal-events-data');
  var events = [];
  try {
    events = JSON.parse((dataElement && dataElement.textContent) || '[]');
  } catch (error) {
    events = [];
  }
  if (!Array.isArray(events) || !events.length) return;

  var eventsById = {};
  events.forEach(function (event) {
    event._start = Date.parse(event.start);
    event._end = Date.parse(event.end);
    eventsById[event.id] = event;
  });

  var dayFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  function zonedDayNumber(date) {
    var parts = {};
    dayFormatter.formatToParts(date).forEach(function (part) {
      if (part.type !== 'literal') parts[part.type] = Number(part.value);
    });
    return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000);
  }

  function countdownFor(event, now) {
    var dayDiff = zonedDayNumber(new Date(event._start)) - zonedDayNumber(now);
    if (dayDiff <= 0) return '今天 ' + event.startTime;
    if (dayDiff === 1) return '明天 ' + event.startTime;
    return '还有 ' + dayDiff + ' 天';
  }

  function formatRemaining(milliseconds) {
    var minutes = Math.max(1, Math.ceil(milliseconds / 60000));
    if (minutes < 60) return minutes + ' 分钟';
    var hours = Math.floor(minutes / 60);
    var rest = minutes % 60;
    if (hours && rest) return hours + ' 小时 ' + rest + ' 分钟';
    if (hours) return hours + ' 小时';
    return rest + ' 分钟';
  }

  var nextBox = page.querySelector('[data-cal-next]');
  var nextLabel = page.querySelector('[data-cal-next-label]');
  var nextCountdown = page.querySelector('[data-cal-next-countdown]');
  var nextTitle = page.querySelector('[data-cal-next-title]');
  var nextWhen = page.querySelector('[data-cal-next-when]');
  var nextLink = page.querySelector('[data-cal-next-link]');
  var rows = Array.prototype.slice.call(page.querySelectorAll('[data-cal-event]'));

  function render(now) {
    var live = null;
    var upcoming = null;

    events.forEach(function (event) {
      if (now.getTime() >= event._start && now.getTime() < event._end) live = event;
    });
    if (!live) {
      events.forEach(function (event) {
        if (!upcoming && now.getTime() < event._start) upcoming = event;
      });
    }

    rows.forEach(function (row) {
      var event = eventsById[row.getAttribute('data-cal-event')];
      if (!event) return;
      var state = row.querySelector('[data-cal-state]');
      var isLive = event === live;
      var isNext = event === upcoming;
      row.classList.toggle('is-past', now.getTime() >= event._end);
      row.classList.toggle('is-live', isLive);
      row.classList.toggle('is-next', isNext);
      if (state) state.textContent = isLive ? '正在考试' : (isNext ? '下一场' : '');
      if (isLive || isNext) row.setAttribute('aria-current', 'date');
      else row.removeAttribute('aria-current');
    });

    if (!nextBox) return;
    if (live) {
      nextBox.setAttribute('data-state', 'live');
      if (nextLabel) nextLabel.textContent = '正在进行';
      if (nextCountdown) nextCountdown.textContent = '距结束 ' + formatRemaining(live._end - now.getTime());
      if (nextTitle) nextTitle.textContent = live.title;
      if (nextWhen) nextWhen.textContent = live.when;
      if (nextLink) {
        nextLink.hidden = false;
        nextLink.setAttribute('href', '#' + live.id);
      }
    } else if (upcoming) {
      nextBox.setAttribute('data-state', 'next');
      if (nextLabel) nextLabel.textContent = '下一场';
      if (nextCountdown) nextCountdown.textContent = countdownFor(upcoming, now);
      if (nextTitle) nextTitle.textContent = upcoming.title;
      if (nextWhen) nextWhen.textContent = upcoming.when;
      if (nextLink) {
        nextLink.hidden = false;
        nextLink.setAttribute('href', '#' + upcoming.id);
      }
    } else {
      nextBox.setAttribute('data-state', 'ended');
      if (nextLabel) nextLabel.textContent = '已结束';
      if (nextCountdown) nextCountdown.textContent = '共 ' + events.length + ' 场';
      if (nextTitle) nextTitle.textContent = '所有考试均已结束';
      if (nextWhen) nextWhen.textContent = '考试日历仍可订阅，方便保存和回顾。';
      if (nextLink) {
        nextLink.hidden = true;
        nextLink.removeAttribute('href');
      }
    }
  }

  render(new Date());
  window.setInterval(function () {
    if (!document.hidden) render(new Date());
  }, 30000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) render(new Date());
  });
})();
