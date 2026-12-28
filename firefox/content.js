(() => {
  'use strict';
  const html = document.documentElement;
  const FEED = '/?filter=all&sk=h_chr'; // Facebook's own newest-first feed
  let S = { ...CF_DEFAULTS };
  let ready = false;

  const clean = t => (t || '').replace(/[\u200B\u2060\uFEFF\u034F]/g, '').replace(/\s+/g, ' ').trim();
  const shown = el => el.getBoundingClientRect().height > 0;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const isHome = () => location.pathname === '/' || location.pathname === '/home.php';

  /* ---------- newest-first feed, no reels hub ---------- */
  function route() {
    const q = new URLSearchParams(location.search);
    const signedIn = /(^|;\s*)c_user=/.test(document.cookie); // leave the sign-in page alone
    if (!signedIn) return;
    const plainHome = isHome() && !q.has('sk') && !q.has('filter');
    const reelsHub = /^\/(reel|watch)\/?$/.test(location.pathname) && !q.has('v');
    if ((S.chronological && plainHome) || (S.hideReels && reelsHub)) {
      const target = S.chronological ? FEED : '/';
      // Stop if Facebook sends us straight back, so the page can never loop.
      const last = Number(sessionStorage.getItem('cf-redirect') || 0);
      if (Date.now() - last < 4000) return;
      sessionStorage.setItem('cf-redirect', String(Date.now()));
      location.replace(target);
    }
  }

  // Logo and Home button go straight to the newest-first feed.
  document.addEventListener('click', e => {
    if (!ready || !S.chronological || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const a = e.target.closest?.('[role="banner"] a[href], [role="navigation"] a[href]');
    if (!a) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname !== '/' || u.searchParams.has('sk')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    location.assign(FEED);
  }, true);

  /* ---------- hiding ---------- */
  const AD = /^(ad|sponsored|paid partnership ad)$/i;
  const SUGGEST = /^(people you may know|suggested for you|suggested groups|groups you might like|pages you may like|suggested pages|popular near you|friend suggestions|your group suggestions|(your |more )?(group|friend|page|people)s? suggestions( for you)?|(suggested|recommended) (groups?|pages?|people|friends|posts?|reels)( for you)?|(groups|pages|people) (for you|to follow|you (might|may) like))$/i;
  const REELS = /^(reels|reels and short videos)$/i;
  const JOIN = /^(follow|join|join group)$/i;

  const own = (post, el) => { // ignore anything that sits inside a comment
    const c = el.closest('[role="article"]');
    return !c || c === post || c.contains(post);
  };

  // Facebook sometimes writes "Sponsored" as shuffled single letters mixed with
  // invisible decoys. Read the letters the way they appear on screen.
  function unscramble(el) {
    if (el.children.length < 2) return '';
    const kids = [...el.querySelectorAll('*')].filter(k => !k.children.length);
    if (kids.length < 6 || kids.length > 60 || kids.some(k => clean(k.textContent).length > 1)) return '';
    const base = el.getBoundingClientRect();
    return kids.map(k => ({ k, r: k.getBoundingClientRect(), c: getComputedStyle(k) }))
      .filter(({ r, c }) => r.width > 0 && c.position !== 'absolute' && c.visibility !== 'hidden' &&
        c.opacity !== '0' && r.top < base.bottom && r.bottom > base.top)
      .sort((a, b) => a.r.left - b.r.left).map(({ k }) => clean(k.textContent)).join('');
  }

  // Facebook draws the "Ad" label, and post times, as a picture that points to
  // another picture, a dozen or more deep. The last one holds the real words.
  function drawnText(use) {
    for (let i = 0; use && i < 100; i++) {
      const ref = use.getAttribute('xlink:href') || use.getAttribute('href') || '';
      const target = ref.startsWith('#') && document.getElementById(ref.slice(1));
      if (!target) return '';
      const next = target.matches('use') ? target : target.querySelector('use');
      if (!next) return clean(target.textContent);
      use = next;
    }
    return '';
  }

  // "Ad" or "Sponsored" as its own piece of text, but never inside what someone wrote.
  function hasAdText(post) {
    for (const el of post.querySelectorAll('span, a, b, use')) {
      if (el.closest('[data-ad-rendering-role="story_message"], [data-ad-preview="message"]') || !own(post, el)) continue;
      if (el.tagName.toLowerCase() === 'use') {
        if (AD.test(drawnText(el))) return true;
      } else if (el.children.length ? AD.test(unscramble(el)) : AD.test(clean(el.textContent))) return true;
    }
    return false;
  }

  // A hidden post has no layout to read, so remember which ones were ads.
  const knownAds = new WeakMap();
  function isAd(post) {
    const who = clean(post.querySelector('h2, h3, h4')?.textContent);
    if (knownAds.has(post) && knownAds.get(post) === who) return true;
    const ad = looksLikeAd(post);
    if (ad) knownAds.set(post, who); else knownAds.delete(post);
    return ad;
  }

  function looksLikeAd(post) {
    for (const el of post.querySelectorAll('[aria-labelledby]')) {
      for (const id of el.getAttribute('aria-labelledby').split(/\s+/)) {
        const label = id && document.getElementById(id);
        if (label && AD.test(clean(label.textContent))) return true;
      }
    }
    return !!post.querySelector('a[href*="/ads/about"]') ||
      [...post.querySelectorAll('[aria-label]')].some(e => AD.test(clean(e.getAttribute('aria-label')))) ||
      hasAdText(post);
  }

  // Titles, plus small labels such as "Suggested for you" beside the date.
  const hasHeading = (post, re) =>
    [...post.querySelectorAll('h2, h3, h4, span')].some(e =>
      (!e.children.length || e.dir === 'auto' || e.tagName !== 'SPAN') &&
      !e.closest('[data-ad-rendering-role="story_message"], [data-ad-preview="message"]') &&
      own(post, e) && re.test(clean(e.textContent)));

  // A row of cards with their own Join / Add friend / Follow buttons is always a
  // suggestion, whatever Facebook titles it.
  const OFFER = /^(join|join group|add friend|follow)$/i;
  const isOfferRow = post =>
    [...post.querySelectorAll('[role="button"]')].filter(b => own(post, b) && OFFER.test(clean(b.textContent))).length >= 2;

  // Posts from pages or groups you haven't joined carry Follow/Join by the name.
  function isStranger(post) {
    const name = post.querySelector('[data-ad-rendering-role="profile_name"]') || post.querySelector('h2, h3, h4');
    if (!name) return false;
    let box = name; // look just around the name, never beyond this post
    for (let i = 0; i < 2 && box.parentElement !== post; i++) box = box.parentElement;
    return [...box.querySelectorAll('[role="button"]')].some(b => own(post, b) && JOIN.test(clean(b.textContent).replace(/^· /, '')));
  }

  // Only Facebook's own reels. A friend's link to a video on Instagram or
  // anywhere else is an ordinary link post.
  const isFacebookReel = a => /(^|\.)facebook\.com$/.test(a.hostname) && a.pathname.startsWith('/reel/');

  function reason(post) {
    if (S.hideAds && isAd(post)) return 'ad';
    if (S.hideSuggestions && hasHeading(post, SUGGEST)) return 'suggestion';
    if (S.hideSuggestions && isHome() && (isStranger(post) || isOfferRow(post))) return 'suggestion';
    if (S.hideReels && (hasHeading(post, REELS) ||
      (isHome() && [...post.querySelectorAll('a[href*="/reel/"]')].some(a => own(post, a) && isFacebookReel(a))))) return 'reel';
    // Already emptied by another blocker: remove the leftover line too.
    const body = post.querySelector('[data-virtualized]');
    if (body && getComputedStyle(body).display === 'none' &&
      (post.dataset.cfHide === 'blocked' || post.getBoundingClientRect().height <= 1)) return 'blocked';
    return '';
  }

  function mark(el, why) {
    if (why) { if (el.dataset.cfHide !== why) el.dataset.cfHide = why; }
    else if ('cfHide' in el.dataset) delete el.dataset.cfHide;
  }

  function hidePosts() {
    const onePost = POST_PAGE.test(location.pathname) && !feedList();
    for (const post of document.querySelectorAll('[aria-posinset]')) {
      // You opened this one, in a pop-up or on its own page, so always show it.
      if (post.closest('[role="dialog"]') || onePost) { mark(post, ''); continue; }
      // Facebook empties posts that are far off screen; keep the earlier verdict.
      if (post.querySelector('[data-ad-rendering-role], h2, h3, h4')) {
        const why = reason(post);
        if (why || post.dataset.cfHide !== 'folded') mark(post, why); // foldGroups() handles the folded ones
      }
    }
  }

  /* Several posts in a row from one group, as when an admin approves a backlog:
     keep the first and fold the rest under a line you can open. Facebook only
     fills in post times once they are on screen, and rounds them, so this goes by
     posts in a row rather than by minutes. */
  const IN_A_ROW = 5;
  const groupOf = new WeakMap(); // post -> { id, name }, kept after Facebook empties the post
  let folds = [];                // { id, name, anchor, members, open }
  let foldFeed = '';

  function groupInfo(post) {
    const a = [...post.querySelectorAll(':is(h2, h3, h4) a[href*="/groups/"]')].find(x => own(post, x));
    const id = a && new URL(a.href).pathname.match(/^\/groups\/([^/]+)/)?.[1];
    if (id) groupOf.set(post, { id, name: clean(a.textContent) || 'this group' });
    else if (post.querySelector('h2, h3, h4')) groupOf.set(post, null); // a friend or page
    return groupOf.get(post); // undefined: nothing loaded in it yet
  }

  function unfoldAll() {
    folds = [];
    for (const p of document.querySelectorAll('[data-cf-hide="folded"]')) mark(p, '');
    for (const b of document.querySelectorAll('.cf-fold')) b.remove();
  }

  function foldGroups() {
    if (!S.foldGroups) { if (folds.length || document.querySelector('.cf-fold')) unfoldAll(); return; }
    if (!isHome()) return; // a post may be open on top; leave the feed behind it alone
    const q = new URLSearchParams(location.search);
    const feedName = q.get('sk') + '|' + q.get('filter');
    if (feedName !== foldFeed) { unfoldAll(); foldFeed = feedName; }
    const feed = feedList();
    if (!feed) return;
    const at = p => Number(p.getAttribute('aria-posinset')) || 0;

    // Split the visible posts into runs from the same group.
    const runs = [];
    let run = null;
    for (const post of feed.posts) {
      if (post.dataset.cfHide && post.dataset.cfHide !== 'folded') continue; // hidden ads don't break a run
      const g = groupInfo(post);
      if (!g) { run = null; continue; }
      if (!run || run.id !== g.id) runs.push(run = { ...g, posts: [] });
      run.posts.push(post);
    }

    const folded = new Set();
    for (const { id, name, posts } of runs) {
      const first = at(posts[0]), last = at(posts[posts.length - 1]);
      let fold = folds.find(f => f.id === id && f.anchor <= last && Math.max(f.anchor, ...f.members) >= first);
      if (!fold && posts.length >= IN_A_ROW) {
        // Fold only what is still below the screen.
        let i = posts.length;
        while (i > 1 && posts[i - 1].getBoundingClientRect().top >= innerHeight) i--;
        if (posts.length - i >= 2) folds.push(fold = { id, name, anchor: at(posts[i - 1]), members: new Set(), open: false });
      }
      if (!fold) continue;
      for (const p of posts) if (at(p) > fold.anchor) fold.members.add(at(p));
      if (!fold.open) for (const p of posts) if (fold.members.has(at(p))) folded.add(p);
      const anchor = posts.find(p => at(p) === fold.anchor);
      if (anchor) drawFold(anchor, fold);
    }
    for (const p of feed.posts) {
      if (folded.has(p)) mark(p, 'folded');
      else if (p.dataset.cfHide === 'folded' && groupOf.get(p) !== undefined) mark(p, '');
    }
  }

  function drawFold(anchor, fold) {
    let b = [...anchor.children].find(e => e.classList.contains('cf-fold'));
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'cf-fold';
      anchor.append(b);
    }
    b.onclick = e => { e.stopPropagation(); fold.open = !fold.open; foldGroups(); };
    const n = fold.members.size;
    const text = fold.open ? `\u25B4 Fold ${n} posts from ${fold.name}` : `\u25BE ${n} more posts from ${fold.name}`;
    if (b.textContent !== text) b.textContent = text;
    b.setAttribute('aria-expanded', String(fold.open));
  }

  // Titled blocks outside the feed: right-column ads, "People you may know".
  function hideBlocks() {
    for (const el of document.querySelectorAll('[role="complementary"] :is(h2, h3)')) {
      if (AD.test(clean(el.textContent))) {
        const col = el.closest('[role="complementary"]');
        let box = el;
        while (box.parentElement !== col && !box.querySelector('a[href]')) box = box.parentElement;
        // Never take out a block that also holds another section.
        if (box.querySelectorAll('h2, h3').length <= 1) mark(box, S.hideAds ? 'ad' : '');
      }
    }
    for (const h of document.querySelectorAll('[role="main"] h2')) {
      if (h.closest('[aria-posinset]') || !SUGGEST.test(clean(h.textContent))) continue;
      let box = h, next = h.parentElement;
      while (next && next.getAttribute('role') !== 'main' &&
        [...next.querySelectorAll('h2')].every(x => x === h)) { box = next; next = next.parentElement; }
      if (box !== h) mark(box, S.hideSuggestions ? 'suggestion' : '');
    }
  }

  /* ---------- all comments, and groups by new posts ---------- */
  const tries = new WeakMap();
  let busy = false;

  // Opening a menu moves the cursor, so wait while there is half-written text.
  function typing() {
    const a = document.activeElement;
    return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)) && clean(a.value ?? a.textContent) !== '';
  }

  async function pick(button, wanted) {
    tries.set(button, (tries.get(button) || 0) + 1);
    const before = document.activeElement;
    html.dataset.cfBusy = '';
    let done = false;
    try {
      button.click();
      for (let i = 0; i < 20 && !done; i++) {
        await sleep(100);
        const item = [...document.querySelectorAll('[role="menuitem"], [role="menuitemradio"]')]
          .find(m => wanted.test(clean(m.textContent)));
        if (item) { item.click(); done = true; }
      }
      if (!done && button.getAttribute('aria-expanded') === 'true') button.click(); // close it again
      await sleep(250);
      if (before && before !== document.body && before.isConnected) before.focus({ preventScroll: true });
    } finally {
      delete html.dataset.cfBusy;
    }
  }

  // True only for a post you have opened: in the pop-up window, or on its own
  // page. Buttons on posts in a feed are never pressed, since those open posts.
  // (An opened post has the same aria-posinset tag as one in the feed.)
  const POST_PAGE = /\/(posts|permalink|videos|photos?|reel|watch)\b|\/(permalink|photo|story)\.php/;
  function inOpenPost(b) {
    if (b.closest('[role="dialog"]')) return true;
    if (!POST_PAGE.test(location.pathname)) return false;
    // The address changes just before the pop-up appears. If several posts are
    // listed, that is still the feed behind it.
    if (b.closest('[aria-posinset]') && feedList()) return false;
    return ![...document.querySelectorAll('[role="dialog"]')].some(d => shown(d) && d.querySelector('[aria-posinset], [role="article"]'));
  }

  function sortTarget() {
    for (const b of document.querySelectorAll('[role="button"][aria-haspopup]')) {
      if ((tries.get(b) || 0) >= 3 ) continue;
      if (!shown(b)) continue;
      const t = clean(b.textContent);
      if (S.allComments && /^(most relevant|top comments)$/i.test(t) && inOpenPost(b)) return [b, /^all comments/i];
      if (S.chronological && !b.closest('[aria-posinset]') && /^sort group feed by/i.test(t)) {
        if (/new posts/i.test(t)) continue;
        return [b, /^new posts/i];
      }
      // Once it reads "All comments" the job is done; a later change is yours.
      if (/^(all comments|newest)$/i.test(t)) tries.set(b, 3);
    }
    return null;
  }

  // Opens replies and further comments near the screen, a little at a time.
  const MORE = /^(view|see|show) (all |more |previous |\d[\d,.]* )?(more |previous )?(\d[\d,.]*[km]? )?(comments?|repl(y|ies))$/i;
  const REPLIED = /\breplied\b.*\b\d[\d,.]* repl(y|ies)$/i;
  function moreTarget() {
    if (!S.allComments) return null;
    const h = innerHeight;
    for (const b of document.querySelectorAll('[role="button"]')) {
      if (tries.has(b)) continue;
      const t = clean(b.textContent);
      if (t.length > 90 || !(MORE.test(t) || REPLIED.test(t))) continue;
      const r = b.getBoundingClientRect();
      if (r.height && r.top > -h * 0.5 && r.top < h * 1.5 && inOpenPost(b)) return b;
    }
    return null;
  }

  async function comments() {
    if (busy || document.hidden || typing()) return;
    busy = true;
    try {
      const sort = sortTarget();
      if (sort) await pick(...sort);
      else {
        const more = moreTarget();
        if (more) { tries.set(more, 1); more.click(); await sleep(600); }
      }
    } finally { busy = false; }
  }

  /* ---------- theme ---------- */
  let wasDark = false;
  // Opened posts and menus carry their own dark class. Photo, story and video
  // viewers are meant to be dark, so those are left alone.
  function innerTheme() {
    if (S.classicTheme) {
      if (/^\/(photo|reel|stories|watch)|\/(photos|videos)\//.test(location.pathname)) return;
      for (const el of document.querySelectorAll('body .__fb-dark-mode')) {
        el.classList.replace('__fb-dark-mode', '__fb-light-mode');
        el.dataset.cfWasDark = '';
      }
    } else {
      for (const el of document.querySelectorAll('[data-cf-was-dark]')) {
        el.classList.replace('__fb-light-mode', '__fb-dark-mode');
        delete el.dataset.cfWasDark;
      }
    }
  }
  function theme() {
    if (S.classicTheme) {
      if (!('cfTheme' in html.dataset)) html.dataset.cfTheme = '';
      if (html.classList.contains('__fb-dark-mode')) {
        wasDark = true;
        html.classList.replace('__fb-dark-mode', '__fb-light-mode');
      }
    } else if ('cfTheme' in html.dataset) {
      delete html.dataset.cfTheme;
      if (wasDark) html.classList.replace('__fb-light-mode', '__fb-dark-mode');
      wasDark = false;
    }
  }

  /* ---------- stop endless loading in Facebook's regular feed ---------- */
  // Facebook loads more whenever its placeholder at the end of the list is in
  // view. With most posts hidden, that is always. So the placeholder is hidden
  // after each batch, and comes back when you scroll near the end or ask.
  const ENOUGH_SHOWN = 3, ENOUGH_LOADED = 20;
  let loading = true, startAt = 0, lastAt = 0, pausedList = null, moreBtn;

  function feedList() {
    const posts = [...document.querySelectorAll('[role="main"] [aria-posinset]')].filter(p => !p.closest('[role="dialog"]'));
    if (posts.length < 2) return null;
    const last = posts[posts.length - 1];
    let list = posts[0].parentElement;
    while (list && !list.contains(last)) list = list.parentElement;
    return list ? { posts, list } : null;
  }

  // The pause sits on the list itself. Facebook swaps in a new marker after every
  // batch, and clean.css hides it before it can ever come into view.
  const isPaused = () => !!document.querySelector('[data-cf-pause]');
  function hold(list) {
    if (list && !('cfPause' in list.dataset)) list.dataset.cfPause = '';
  }
  function release() {
    for (const e of document.querySelectorAll('[data-cf-pause]')) delete e.dataset.cfPause;
  }

  function allowMore() {
    if (loading || !isHome()) return;
    loading = true;
    startAt = lastAt;
    release();
    drawMore();
  }

  function pace() {
    const wanted = S.hideAds || S.hideSuggestions || S.hideReels || S.foldGroups;
    if (wanted && !isHome() && pausedList?.isConnected) {
      // A post or photo is open on top: the address changed, but the feed is
      // still there behind it. Keep it paused until you come back.
      const feed = feedList();
      if (feed && feed.list === pausedList) hold(feed.list);
      loading = false;
      drawMore();
      return;
    }
    // The chronological feed only needs this if a huge backlog folds away and
    // nothing visible is coming in.
    const list = isHome() && S.foldGroups ? feedList()?.posts.slice(-20) : null;
    const runaway = list?.length === 20 && list.every(p => p.dataset.cfHide);
    const regular = isHome() && (new URLSearchParams(location.search).get('sk') !== 'h_chr' || runaway);
    if (!regular || !(wanted || runaway)) {
      release();
      loading = true; startAt = lastAt = 0; pausedList = null;
      if (moreBtn) moreBtn.hidden = true;
      return;
    }
    const feed = feedList();
    if (!feed) return;
    pausedList = feed.list;
    const at = p => Number(p.getAttribute('aria-posinset')) || 0;
    lastAt = at(feed.posts[feed.posts.length - 1]);
    if (lastAt < startAt) startAt = 0; // the feed was refreshed
    if (loading) {
      const fresh = feed.posts.filter(p => at(p) > startAt && !p.dataset.cfHide && p.getBoundingClientRect().height > 40).length;
      if (fresh >= ENOUGH_SHOWN || lastAt - startAt >= ENOUGH_LOADED) loading = false;
    }
    if (!loading) hold(feed.list);
    drawMore();
  }

  const nearEnd = () => html.scrollHeight - scrollY - innerHeight < innerHeight * 1.5;

  function drawMore() {
    if (!moreBtn) {
      moreBtn = document.createElement('button');
      moreBtn.id = 'cf-more';
      moreBtn.type = 'button';
      moreBtn.textContent = 'Load more posts';
      moreBtn.addEventListener('click', allowMore);
    }
    if (!moreBtn.isConnected) document.body.append(moreBtn);
    moreBtn.hidden = loading || !isHome() || !isPaused() || !nearEnd() || !!document.querySelector('[role="dialog"][aria-labelledby]');
  }

  // Only real scrolling counts, not the page shifting as posts are hidden.
  addEventListener('wheel', e => { if (e.deltaY > 0 && !loading && nearEnd()) allowMore(); }, { passive: true });
  addEventListener('keydown', e => {
    if (!loading && !typing() && ['PageDown', 'End', 'ArrowDown', ' '].includes(e.key) && nearEnd()) allowMore();
  });
  addEventListener('touchmove', () => { if (!loading && nearEnd()) allowMore(); }, { passive: true });
  addEventListener('scroll', () => { if (!loading) drawMore(); }, { passive: true });

  /* ---------- small menu on the feed page ---------- */
  const LINKS = [['Write a post', '/me/'], ['My profile', '/me/'], ['Friends', '/friends/list'],
    ['My groups', '/groups/joins/'], ['Events', '/events/'], ['Birthdays', '/events/birthdays/'], ['Saved', '/saved/']];
  let panel;
  function drawPanel() {
    if (!document.body) return;
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'cf-panel';
      for (const [text, href] of LINKS) {
        const a = document.createElement('a');
        a.textContent = text; a.href = href;
        panel.append(a);
      }
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.setAttribute('role', 'switch');
      box.addEventListener('change', () => chrome.storage.sync.set({ classicTheme: box.checked }));
      label.append('Classic theme', box);
      panel.append(label);
    }
    if (!panel.isConnected) document.body.append(panel);
    panel.querySelector('input').checked = S.classicTheme;
    const onFeed = isHome() && new URLSearchParams(location.search).get('sk') === 'h_chr';
    // Out of the way when a post is open or the window is too small for it.
    panel.hidden = !onFeed || innerWidth < 900 || innerHeight < 560 || !!document.querySelector('[role="dialog"][aria-labelledby]');
  }

  /* ---------- run ---------- */
  function flags() {
    html.toggleAttribute('data-cf-reels', S.hideReels);
    html.toggleAttribute('data-cf-norefresh', S.stopRefresh);
    html.toggleAttribute('data-cf-suggest', S.hideSuggestions);
  }

  let queued = false, lastUrl = '';
  function scan() {
    queued = false;
    if (location.href !== lastUrl) { lastUrl = location.href; route(); }
    theme();
    innerTheme();
    hidePosts();
    foldGroups();
    hideBlocks();
    pace();
    drawPanel();
  }
  function queue() {
    if (queued || !ready) return;
    queued = true;
    setTimeout(scan, 150);
  }

  chrome.storage.sync.get(CF_DEFAULTS).then(v => {
    S = v; ready = true;
    flags(); scan();
    new MutationObserver(queue).observe(html, { childList: true, characterData: true, subtree: true });
    setInterval(queue, 2000); // catches labels Facebook fills in late
    new MutationObserver(theme).observe(html, { attributes: true, attributeFilter: ['class'] });
    setInterval(comments, 700);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const [k, c] of Object.entries(changes)) if (k in CF_DEFAULTS) S[k] = c.newValue ?? CF_DEFAULTS[k];
    if (changes.chronological && isHome()) {
      sessionStorage.removeItem('cf-redirect'); // you asked for this one
      const inFeeds = new URLSearchParams(location.search).get('sk') === 'h_chr';
      if (S.chronological !== inFeeds) { location.assign(S.chronological ? FEED : '/'); return; }
    }
    flags(); route(); scan();
  });
})();
