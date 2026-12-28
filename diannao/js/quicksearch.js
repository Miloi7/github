/* Cross-category quick search. Ctrl+K / Cmd+K opens; works from file://. */
(function () {
  "use strict";
  const HW = window.HW;
  const LIMIT = 24;
  const blobs = new WeakMap();
  const SUGGESTIONS = ["9800X3D", "RTX 5060 Ti", "DDR5 6000", "B850M", "4TB", "PA120"];
  let isOpen = false, activeIndex = -1, lastFocus = null, results = [], currentQuery = "", timer = null;
  let keyHandler = null;

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function blobFor(cid, p) {
    if (blobs.has(p)) return blobs.get(p);
    const bits = [cid, HW.categories[cid].label, p.brand, p.series, p.model, p.sku];
    Object.keys(p.specs).forEach(k => { bits.push(k, p.specs[k]); });
    const blob = bits.join(" ").toLowerCase();
    blobs.set(p, blob);
    return blob;
  }
  function search(q) {
    const tokens = String(q || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return { items: [], total: 0 };
    const lower = tokens.join(" "), scored = [];
    HW.meta.categoryOrder.forEach((cid, ci) => {
      HW.categories[cid].products.forEach((p, pi) => {
        const blob = blobFor(cid, p);
        if (!tokens.every(t => blob.indexOf(t) !== -1)) return;
        const model = String(p.model || "").toLowerCase();
        const series = String(p.series || "").toLowerCase();
        const brand = String(p.brand || "").toLowerCase();
        let score = 6;
        if (model === lower) score = 0;
        else if (model.indexOf(lower) === 0) score = 1;
        else if (model.indexOf(lower) !== -1) score = 2;
        else if (series.indexOf(lower) !== -1) score = 3;
        else if (brand.indexOf(lower) !== -1) score = 4;
        else if (tokens.every(t => model.indexOf(t) !== -1)) score = 5;
        scored.push({ cid: cid, p: p, score: score, ci: ci, pi: pi });
      });
    });
    scored.sort((a, b) => a.score - b.score || a.ci - b.ci || a.p.model.localeCompare(b.p.model, "zh-Hans-CN"));
    return { items: scored.slice(0, LIMIT), total: scored.length };
  }
  function highlight(text, tokens) {
    const s = String(text == null ? "" : text);
    if (!tokens.length) return HW.esc(s);
    const re = new RegExp("(" + tokens.slice().sort((a, b) => b.length - a.length).map(escapeRe).join("|") + ")", "gi");
    return s.split(re).map((part, i) => i % 2 ? "<mark>" + HW.esc(part) + "</mark>" : HW.esc(part)).join("");
  }
  function priceHtml(p) {
    const s = HW.scopeInfo(p.offers, false);
    const cls = s.primaryGroup === "reference" ? "reference" : s.primaryGroup === "history" ? "history" : "";
    return '<span class="qs-price"><strong class="' + cls + '">' + (s.range ? HW.range(s.range.low, s.range.high) : "未核实") + '</strong><small>' + HW.esc(s.label) + (s.range ? ' · ' + s.range.count + '条' : '') + '</small></span>';
  }
  function resultHtml(items, tokens, offset) {
    return items.map((r, i) => {
      const idx = (offset || 0) + i, c = HW.categories[r.cid];
      return '<a class="qs-result' + (idx === activeIndex ? " is-active" : "") + '" id="qs-opt-' + idx + '" role="option" aria-selected="' + (idx === activeIndex ? "true" : "false") + '" data-index="' + idx + '" href="#/catalog/' + r.cid + '?model=' + encodeURIComponent(r.p.sku) + '" style="--cat:' + HW.catColor(r.cid) + '">' +
        '<span class="qs-cat">' + HW.esc(HW.catShort[r.cid] || "HW") + '</span>' +
        '<span class="qs-main"><strong>' + highlight(r.p.model, tokens) + '</strong><small>' + highlight(r.p.brand + " · " + r.p.series, tokens) + '</small></span>' +
        priceHtml(r.p) + '</a>';
    }).join("");
  }
  function suggestionsHtml(q) {
    return '<div class="qs-suggest"><div class="qs-suggest-title">跨 15 类搜索型号、品牌、系列与规格</div><p>输入多个词时用空格分隔，例如“RTX 5060 Ti 16G”或“DDR5 6000”。也可以试试：</p><div class="qs-chips">' +
      SUGGESTIONS.map(s => '<button type="button" class="qs-chip" data-qs-suggest="' + HW.esc(s) + '">' + HW.esc(s) + '</button>').join("") + '</div>' +
      '<p class="qs-suggest-foot">' + HW.icon("info", "icon-sm") + '结果中的价格仍按 A/B、C、D 分层；点选后进入对应分类并自动带上筛选条件。</p></div>';
  }
  function updateResultCount() {}
  function renderResults() {
    const box = document.getElementById("qs-results"), input = document.getElementById("qs-input"), status = document.getElementById("qs-count");
    if (!box || !input) return;
    const q = input.value.trim(), tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    currentQuery = q;
    if (!tokens.length) {
      results = []; activeIndex = -1; box.innerHTML = suggestionsHtml(q);
      if (status) status.textContent = "输入关键词开始搜索";
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      return;
    }
    const found = search(q);
    results = found.items;
    activeIndex = results.length ? 0 : -1;
    if (status) status.textContent = found.total ? "匹配 " + found.total + " 款" + (found.total > results.length ? " · 显示前 " + results.length + " 款" : "") : "没有匹配结果";
    box.innerHTML = results.length ? '<div class="qs-results-head"><span>匹配 ' + found.total + ' 款</span><span>↑↓ 选择 · Enter 打开</span></div>' + resultHtml(results, tokens, 0) :
      '<div class="qs-empty"><div class="qs-empty-icon">' + HW.icon("search", "icon-xl") + '</div><h3>没有匹配的硬件</h3><p>试试更短的型号词，如“5060”“DDR5”“4TB”，或检查拼写。</p></div>';
    input.setAttribute("aria-expanded", results.length ? "true" : "false");
    syncActive();
  }
  function syncActive() {
    const box = document.getElementById("qs-results"), input = document.getElementById("qs-input");
    if (!box) return;
    box.querySelectorAll(".qs-result").forEach(el => {
      const on = Number(el.getAttribute("data-index")) === activeIndex;
      el.classList.toggle("is-active", on);
      el.setAttribute("aria-selected", on ? "true" : "false");
      if (on) el.scrollIntoView({ block: "nearest" });
    });
    if (input) {
      if (activeIndex >= 0) input.setAttribute("aria-activedescendant", "qs-opt-" + activeIndex); else input.removeAttribute("aria-activedescendant");
    }
  }
  function ensureModal() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    if (HW.closeCompare) HW.closeCompare();
    root.innerHTML = '<div class="qs-backdrop" data-qs-backdrop><section class="qs-panel" role="dialog" aria-modal="true" aria-labelledby="qs-title"><div class="qs-head"><div class="qs-title" id="qs-title">' + HW.icon("search", "icon-sm") + '全局搜索 <small>575 款硬件 · 规格与报价一起查</small></div><button type="button" class="modal-close" data-qs-close aria-label="关闭全局搜索">' + HW.icon("close") + '</button></div>' +
      '<div class="qs-input-wrap">' + HW.icon("search") + '<input id="qs-input" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="qs-results" autocomplete="off" spellcheck="false" placeholder="搜索型号、品牌、系列、容量、插槽……"><kbd class="qs-kbd">ESC</kbd></div>' +
      '<div class="qs-status" id="qs-count" role="status" aria-live="polite"></div><div class="qs-results" id="qs-results" role="listbox" aria-label="搜索结果"></div>' +
      '<div class="qs-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 打开分类</span><span><kbd>Esc</kbd> 关闭</span><span class="qs-foot-note">仅在本机数据中搜索，不发网络请求</span></div></section></div>';
    const backdrop = root.querySelector("[data-qs-backdrop]"), input = document.getElementById("qs-input");
    const qsTitle = root.querySelector(".qs-title small");
    if (qsTitle && HW.meta) qsTitle.textContent = HW.meta.kpis.skus + " 款硬件 · 规格与报价一起查";
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop || e.target.closest("[data-qs-close]")) close();
      const sug = e.target.closest("[data-qs-suggest]");
      if (sug && input) { input.value = sug.getAttribute("data-qs-suggest"); input.focus(); renderResults(); }
    });
    const list = document.getElementById("qs-results");
    list.addEventListener("click", e => {
      const a = e.target.closest(".qs-result");
      if (!a) return;
      e.preventDefault();
      const idx = Number(a.getAttribute("data-index"));
      const picked = results[idx];
      if (picked && HW.recent) HW.recent.touch(picked.cid, picked.p.sku);
      const href = a.getAttribute("href");
      close();
      if (href) location.hash = href;
    });
    list.addEventListener("mousemove", e => {
      const a = e.target.closest(".qs-result");
      if (!a) return;
      const idx = Number(a.getAttribute("data-index"));
      if (idx !== activeIndex) { activeIndex = idx; syncActive(); }
    });
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(renderResults, 80);
    });
  }
  function open(initial) {
    if (!HW || !HW.categories) return;
    if (isOpen) { const input = document.getElementById("qs-input"); if (input) input.focus(); return; }
    lastFocus = document.activeElement;
    ensureModal();
    const root = document.getElementById("modal-root"), input = document.getElementById("qs-input");
    if (!root || !input) return;
    isOpen = true;
    document.body.classList.add("modal-open");
    if (initial != null) input.value = String(initial);
    keyHandler = e => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") { HW.trapFocus(e, document.querySelector(".qs-panel")); return; }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!results.length) return;
        e.preventDefault();
        activeIndex = e.key === "ArrowDown" ? Math.min(results.length - 1, activeIndex + 1) : Math.max(0, activeIndex - 1);
        syncActive();
      } else if (e.key === "Enter") {
        if (e.target !== input || !results.length) return;
        e.preventDefault();
        const pick = results[activeIndex >= 0 ? activeIndex : 0];
        if (!pick) return;
        if (HW.recent) HW.recent.touch(pick.cid, pick.p.sku);
        const href = "#/catalog/" + pick.cid + "?model=" + encodeURIComponent(pick.p.sku);
        close();
        location.hash = href;
      }
    };
    document.addEventListener("keydown", keyHandler);
    renderResults();
    input.focus();
    input.select();
  }
  function close() {
    if (!isOpen) return;
    const root = document.getElementById("modal-root");
    if (root) root.innerHTML = "";
    document.body.classList.remove("modal-open");
    if (keyHandler) document.removeEventListener("keydown", keyHandler);
    keyHandler = null; isOpen = false; activeIndex = -1; results = []; currentQuery = "";
    if (lastFocus && document.contains(lastFocus)) { try { lastFocus.focus(); } catch (e) { /* ignore */ } }
    lastFocus = null;
  }

  HW.openQuickSearch = open;
  HW.closeQuickSearch = close;
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key || "").toLowerCase() === "k") {
      e.preventDefault();
      open();
    }
  });
  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-quick-search]");
    if (btn) { e.preventDefault(); open(); }
  });
  const topText = document.querySelector(".top-search-text");
  if (topText && HW.meta) topText.textContent = "搜索 " + HW.meta.kpis.skus + " 款硬件";
})();
