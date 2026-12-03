(() => {
  "use strict";

  const TITLE_LINK = 'a[data-testid="listitem-title-link"][data-hovercard-url]';
  const DONE_ATTR = "data-pr-branches";
  const cache = new Map(); // hovercard url -> Promise<{base, head} | null>

  const isPullsList = () => /^\/[^/]+\/[^/]+\/pulls\/?$/.test(location.pathname);

  function fetchBranches(hovercardPath) {
    if (!cache.has(hovercardPath)) {
      const p = fetch(hovercardPath, {
        credentials: "same-origin", // send GitHub auth cookies
        headers: { "X-Requested-With": "XMLHttpRequest", Accept: "text/html" },
      })
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
        .then((html) => {
          const doc = new DOMParser().parseFromString(html, "text/html");
          const base = doc.querySelector("span.commit-ref.base-ref");
          const head = [...doc.querySelectorAll("span.commit-ref")].find(
            (s) => !s.classList.contains("base-ref")
          );
          if (!base || !head) return null;
          return { base: base.textContent.trim(), head: head.textContent.trim() };
        })
        .catch(() => {
          cache.delete(hovercardPath); // allow retry later
          return null;
        });
      cache.set(hovercardPath, p);
    }
    return cache.get(hovercardPath);
  }

  function ref(text, isBase) {
    const s = document.createElement("span");
    s.className =
      "commit-ref css-truncate css-truncate-target user-select-contain" +
      (isBase ? " base-ref" : "");
    s.style.maxWidth = "320px";
    s.title = text;
    s.textContent = text;
    return s;
  }

  function build({ base, head }, sepClass) {
    const wrap = document.createElement("div");
    wrap.className =
      "lh-condensed-ultra color-fg-muted mt-1 tmp-mr-3 d-flex flex-items-center";
    wrap.setAttribute("data-pr-branches-badge", "");
    const dot = document.createElement("span");
    dot.setAttribute("aria-hidden", "true");
    dot.textContent = "·";
    // Reuse the list's own separator class (hashed, so copied from the page).
    if (sepClass) dot.className = sepClass;
    const arrow = document.createElement("span");
    arrow.className = "mx-1";
    arrow.textContent = "←";
    wrap.append(dot, ref(base, true), arrow, ref(head, false));
    return wrap;
  }

  // ---- 1-week cache (chrome.storage.local), keyed by org/repo/prNumber ----
  const TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const KEY_PREFIX = "prb:";

  function cacheKey(hovercardPath) {
    const m = /^\/([^/]+)\/([^/]+)\/pull\/(\d+)\//.exec(hovercardPath);
    return m ? `${KEY_PREFIX}${m[1]}/${m[2]}/${m[3]}`.toLowerCase() : null;
  }

  async function readCache(key) {
    if (!key) return null;
    const e = (await chrome.storage.local.get(key))[key];
    return e && Date.now() - e.ts < TTL_MS ? e : null;
  }

  function writeCache(key, info) {
    if (key) chrome.storage.local.set({ [key]: { ...info, ts: Date.now() } });
  }

  async function pruneCache() {
    const all = await chrome.storage.local.get(null);
    const stale = Object.keys(all).filter(
      (k) => k.startsWith(KEY_PREFIX) && !(Date.now() - all[k].ts < TTL_MS)
    );
    if (stale.length) chrome.storage.local.remove(stale);
  }

  function render(li, info) {
    const old = li.querySelector("[data-pr-branches-badge]");
    if (old && old.dataset.base === info.base && old.dataset.head === info.head) return;
    old?.remove();
    // Class names are hashed (e.g. description__mZjLFE), so match by prefix.
    const target = li.querySelector('[class*="description__"]') || li;
    const sep = li.querySelector('[class*="timestampSeparator__"]');
    const badge = build(info, sep && sep.className);
    badge.dataset.base = info.base;
    badge.dataset.head = info.head;
    target.append(badge);
  }

  async function process(link) {
    const li = link.closest("li");
    if (!li || li.hasAttribute(DONE_ATTR)) return;
    li.setAttribute(DONE_ATTR, "pending");
    const path = link.getAttribute("data-hovercard-url");
    const key = cacheKey(path);

    // 1. show cached branches immediately while the fresh request runs
    const cached = await readCache(key);
    if (cached && li.isConnected) render(li, cached);

    // 2. fetch fresh data, update the view and the cache
    const fresh = await fetchBranches(path);
    if (fresh) {
      writeCache(key, fresh);
      if (li.isConnected) render(li, fresh);
      li.setAttribute(DONE_ATTR, "done");
    } else if (!cached) {
      li.removeAttribute(DONE_ATTR); // nothing shown; retry on a later scan
    } else {
      li.setAttribute(DONE_ATTR, "done"); // keep showing cached value
    }
  }

  // Checks/approval badges render asynchronously after ours; keep ours last.
  function keepLast() {
    document.querySelectorAll("[data-pr-branches-badge]").forEach((b) => {
      const parent = b.parentElement;
      if (parent && parent.lastElementChild !== b) parent.append(b);
    });
  }

  let scheduled = false;
  function scan() {
    scheduled = false;
    if (!isPullsList()) return;
    document.querySelectorAll(TITLE_LINK).forEach(process);
    keepLast();
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(scan, 150);
  }

  // GitHub is a SPA: the list re-renders on filter/pagination/navigation.
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("turbo:render", schedule);
  window.addEventListener("popstate", schedule);
  pruneCache();
  schedule();
})();
