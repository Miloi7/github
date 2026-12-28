/* Hardware catalog: offers -> SKU cards, filters, comparison, CSV. */
(function () {
  "use strict";
  const HW = window.HW;
  const STORE_KEY = "hw.price.compare.v2";
  let cid = null, state = null, els = {}, compare = { category: null, skus: [] };
  let modalKeyHandler = null;
  let compareLastFocus = null;

  function defaultState(category) {
    return { category: category, search: "", model: "", brand: "", channel: "", status: "", sort: "default", priceType: "", pack: "", min: "", max: "", onlyMarket: false, page: 1, pageSize: 24, facets: {} };
  }
  function readStateFromUrl(category, cat) {
    const st = defaultState(category);
    const raw = (location.hash || "").replace(/^#\/?/, "");
    const qi = raw.indexOf("?");
    if (qi < 0) return st;
    const params = new URLSearchParams(raw.slice(qi + 1));
    const q = params.get("q"); if (q !== null) st.search = q.trim().slice(0, 200);
    const model = params.get("model");
    if (model !== null && cat.products.some(p => p.sku === model)) st.model = model;
    const facetDefs = (HW.meta.facets && HW.meta.facets[category]) || [];
    facetDefs.forEach(def => {
      const value = params.get("f_" + def.id);
      if (value !== null && def.options.some(o => o.value === value)) st.facets[def.id] = value;
    });
    const brands = new Set(cat.products.map(p => p.brand));
    const brand = params.get("brand"); if (brand !== null && brands.has(brand)) st.brand = brand;
    const channel = params.get("channel"); if (channel !== null && HW.meta.channelGroups.indexOf(channel) !== -1) st.channel = channel;
    const status = params.get("status"); if (status && /^[ABCD]$/.test(status)) st.status = status;
    const priceType = params.get("type"), pack = params.get("pack");
    const types = new Set(), packs = new Set();
    cat.products.forEach(p => p.offers.forEach(o => { types.add(o.priceType); packs.add(o.pack); }));
    if (priceType !== null && types.has(priceType)) st.priceType = priceType;
    if (pack !== null && packs.has(pack)) st.pack = pack;
    const min = params.get("min"), max = params.get("max");
    if (min !== null && /^\d+(\.\d+)?$/.test(min)) st.min = min;
    if (max !== null && /^\d+(\.\d+)?$/.test(max)) st.max = max;
    st.onlyMarket = params.get("market") === "1";
    const sort = params.get("sort");
    if (["market-asc", "market-desc", "reference-asc", "offers-desc", "model"].indexOf(sort) !== -1) st.sort = sort;
    const page = parseInt(params.get("page") || "1", 10); if (isFinite(page) && page > 1) st.page = page;
    const size = parseInt(params.get("size") || "24", 10); if ([24, 48, 96].indexOf(size) !== -1) st.pageSize = size;
    return st;
  }
  function writeUrlState() {
    if (!cid || !state) return;
    const p = new URLSearchParams();
    if (state.search) p.set("q", state.search);
    if (state.model) p.set("model", state.model);
    const facetDefs = (HW.meta.facets && HW.meta.facets[cid]) || [];
    facetDefs.forEach(def => {
      const value = state.facets && state.facets[def.id];
      if (value) p.set("f_" + def.id, value);
    });
    if (state.brand) p.set("brand", state.brand);
    if (state.channel) p.set("channel", state.channel);
    if (state.status) p.set("status", state.status);
    if (state.sort && state.sort !== "default") p.set("sort", state.sort);
    if (state.priceType) p.set("type", state.priceType);
    if (state.pack) p.set("pack", state.pack);
    if (state.min !== "") p.set("min", state.min);
    if (state.max !== "") p.set("max", state.max);
    if (state.onlyMarket) p.set("market", "1");
    if (state.page > 1) p.set("page", String(state.page));
    if (state.pageSize !== 24) p.set("size", String(state.pageSize));
    const qs = p.toString();
    const next = "#/catalog/" + cid + (qs ? "?" + qs : "");
    if (location.hash !== next) history.replaceState(null, "", next);
  }
  function groupLabel(g) { return g; }
  function normalizeText(v) { return String(v == null ? "" : v).toLowerCase(); }
  function searchBlob(p) {
    if (p._search != null) return p._search;
    const bits = [p.brand, p.series, p.model, p.sku];
    Object.keys(p.specs).forEach(k => { bits.push(p.specs[k]); });
    p._search = bits.join(" ").toLowerCase();
    return p._search;
  }
  function uniqueValues(items) { return Array.from(new Set(items)); }
  function optionsHtml(pairs, current) {
    return pairs.map(pair => {
      const value = pair[0], label = pair[1];
      return '<option value="' + HW.esc(value) + '"' + (String(current) === String(value) ? " selected" : "") + '>' + HW.esc(label) + '</option>';
    }).join("");
  }
  function loadCompare() {
    const saved = HW.store.get(STORE_KEY, null);
    if (saved && saved.category === cid && Array.isArray(saved.skus)) {
      const valid = new Set(HW.categories[cid].products.map(p => p.sku));
      compare = { category: cid, skus: saved.skus.filter(s => valid.has(s)).slice(0, 4) };
    } else {
      compare = { category: cid, skus: [] };
    }
  }
  function saveCompare() { HW.store.set(STORE_KEY, { category: compare.category, skus: compare.skus }); }
  function resetCompare() { compare = { category: cid, skus: [] }; saveCompare(); els.compare && renderCompareBar(); document.querySelectorAll("[data-compare]").forEach(input => { input.checked = false; const card = input.closest(".product-card"); if (card) card.classList.remove("is-selected"); }); }

  function categoryTabsHtml(active) {
    const groupCount = g => HW.categories[active].products.reduce((n, p) => n + p.offers.filter(o => o.channelGroup === g).length, 0);
    return HW.meta.categoryOrder.map(id => {
      const c = HW.categories[id];
      const isActive = id === active;
      return '<a href="#/catalog/' + id + '" class="' + (isActive ? "is-active" : "") + '"' + (isActive ? ' aria-current="page"' : '') + ' style="--cat:' + HW.catColor(id) + '"><span>' + HW.esc(c.label) + '</span><span class="rail-count">' + c.products.length + '</span></a>';
    }).join("");
  }

  function categoryCounts(cat) {
    const counts = { offer: 0, market: 0, byGroup: {}, byType: {}, byPack: {}, byBrand: {}, byStatus: {} };
    cat.products.forEach(p => {
      counts.byBrand[p.brand] = (counts.byBrand[p.brand] || 0) + 1;
      p.offers.forEach(o => {
        counts.offer++;
        if (o.group === "market") counts.market++;
        counts.byGroup[o.channelGroup] = (counts.byGroup[o.channelGroup] || 0) + 1;
        counts.byType[o.priceType] = (counts.byType[o.priceType] || 0) + 1;
        counts.byPack[o.pack] = (counts.byPack[o.pack] || 0) + 1;
        counts.byStatus[o.verify.charAt(0)] = (counts.byStatus[o.verify.charAt(0)] || 0) + 1;
      });
    });
    return counts;
  }

  function modelOptionsHtml(cat) {
    const groups = {};
    cat.products.forEach(p => { (groups[p.brand] = groups[p.brand] || []).push(p); });
    const brands = Object.keys(groups).sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
    return '<option value="">全部型号（' + cat.products.length + '）</option>' + brands.map(brand =>
      '<optgroup label="' + HW.esc(brand) + '">' + groups[brand].slice().sort((a, b) => a.model.localeCompare(b.model, "zh-Hans-CN")).map(p =>
        '<option value="' + HW.esc(p.sku) + '"' + (state.model === p.sku ? " selected" : "") + '>' + HW.esc(p.model) + '</option>').join("") + '</optgroup>'
    ).join("");
  }

  function facetFieldsHtml(category) {
    const defs = (HW.meta.facets && HW.meta.facets[category]) || [];
    if (!defs.length) return "";
    const fields = defs.map(def => {
      const pairs = [["", "全部"]].concat(def.options.map(o => [o.value, o.label + "（" + o.count + "）"]));
      return '<div class="field facet-field"><label for="f-facet-' + def.id + '">' + HW.esc(def.label) + '</label><select id="f-facet-' + def.id + '" name="f_' + def.id + '" data-facet="' + def.id + '">' + optionsHtml(pairs, state.facets[def.id] || "") + '</select></div>';
    }).join("");
    return '<div class="facet-strip"><div class="facet-strip-head"><div class="facet-title">' + HW.icon("grid", "icon-sm") + '本类专属筛选</div><div class="facet-hint">选项和计数来自当前品类的结构化字段（括号内为款数）；归一化标签只用于检索，原始规格仍保留。</div></div><div class="filter-grid facet-grid" style="--facet-cols:' + defs.length + '">' + fields + '</div></div>';
  }

  function filterFormHtml(cat, counts) {
    const brands = Object.keys(counts.byBrand).sort((a, b) => a.localeCompare(b, "zh-Hans-CN")).map(b => [b, b + "（" + counts.byBrand[b] + "）"]);
    const channels = HW.meta.channelGroups.filter(g => counts.byGroup[g]).map(g => [g, groupLabel(g) + "（" + counts.byGroup[g] + "）"]);
    const statuses = HW.meta.statusLegend.filter(s => counts.byStatus[s.code]).map(s => [s.code, s.code + "｜" + s.label + "（" + counts.byStatus[s.code] + "）"]);
    const types = Object.keys(counts.byType).sort((a, b) => counts.byType[b] - counts.byType[a] || a.localeCompare(b, "zh-Hans-CN")).map(t => [t, t + "（" + counts.byType[t] + "）"]);
    const packs = Object.keys(counts.byPack).sort((a, b) => counts.byPack[b] - counts.byPack[a] || a.localeCompare(b, "zh-Hans-CN")).map(t => [t, t + "（" + counts.byPack[t] + "）"]);
    const sorts = [["default", "默认：数据精选顺序"], ["market-asc", "A/B 观察价：低 → 高"], ["market-desc", "A/B 观察价：高 → 低"], ["reference-asc", "C 参考价：低 → 高"], ["offers-desc", "匹配报价条数：多 → 少"], ["model", "型号名称：A → Z"]];
    return '' +
      '<form id="catalog-filter" class="filter-panel" autocomplete="off" aria-label="筛选报价">' +
        '<div class="filter-top"><div class="filter-title">' + HW.icon("search") + '筛选与排序</div><div class="filter-hint">可先搜关键词，或用“具体型号”和本类专属规格快速收窄；所有条件可叠加并自动写入链接。同一 SKU 的不同包装/渠道可能是不同价。</div></div>' +
        '<div class="filter-grid catalog-grid">' +
          '<div class="field span-2"><label for="f-q">搜索型号、系列、规格</label><div class="input-wrap">' + HW.icon("search") + '<input id="f-q" name="q" type="search" placeholder="例如：14600KF、RTX 5060 Ti、DDR5 6000、87键" value="' + HW.esc(state.search) + '"></div></div>' +
          '<div class="field model-field"><label for="f-model">具体型号</label><select id="f-model" name="model">' + modelOptionsHtml(cat) + '</select></div>' +
          '<div class="field"><label for="f-brand">品牌</label><select id="f-brand" name="brand">' + optionsHtml([["", "全部品牌"]].concat(brands), state.brand) + '</select></div>' +
        '</div>' +
        facetFieldsHtml(cid) +
        '<div class="filter-grid catalog-grid">' +
          '<div class="field"><label for="f-channel">渠道 / 证据</label><select id="f-channel" name="channel">' + optionsHtml([["", "全部渠道"]].concat(channels), state.channel) + '</select></div>' +
          '<div class="field"><label for="f-status">核验状态</label><select id="f-status" name="status">' + optionsHtml([["", "全部状态"]].concat(statuses), state.status) + '</select></div>' +
          '<div class="field"><label for="f-type">价格类型</label><select id="f-type" name="priceType">' + optionsHtml([["", "全部价格类型"]].concat(types), state.priceType) + '</select></div>' +
          '<div class="field"><label for="f-sort">排序</label><select id="f-sort" name="sort">' + optionsHtml(sorts, state.sort) + '</select></div>' +
          '<div class="field"><label for="f-pack">包装 / 版本 / 容量</label><select id="f-pack" name="pack">' + optionsHtml([["", "全部"]].concat(packs), state.pack) + '</select></div>' +
          '<div class="field"><label for="f-min">价格下限（元）</label><input id="f-min" name="min" type="number" min="0" step="1" placeholder="不限" value="' + HW.esc(state.min) + '"></div>' +
          '<div class="field"><label for="f-max">价格上限（元）</label><input id="f-max" name="max" type="number" min="0" step="1" placeholder="不限" value="' + HW.esc(state.max) + '"></div>' +
          '<div class="field"><span class="label">观察口径</span><label class="check-line"><input type="checkbox" name="onlyMarket"' + (state.onlyMarket ? " checked" : "") + '>仅 A/B 当前观察</label></div>' +
        '</div>' +
        '<div class="filter-bottom"><div class="legend-inline"><span>核验状态：</span><span class="badge verify-A">A 平台展示</span><span class="badge verify-B">B 列表/媒体</span><span class="badge verify-C">C 参考价</span><span class="badge verify-D">D 历史样本</span><span>价格是公开快照，不是成交凭证</span></div><div class="filter-buttons"><button type="button" class="btn btn-ghost btn-sm" data-action="copy-link">' + HW.icon("copy", "icon-sm") + '复制筛选链接</button><button type="button" class="btn btn-ghost btn-sm" data-action="reset">' + HW.icon("reset", "icon-sm") + '重置筛选</button></div></div>' +
      '</form>';
  }

  function renderCatalog(nextCid) {
    cid = HW.categories[nextCid] ? nextCid : "cpu";
    const cat = HW.categories[cid];
    state = readStateFromUrl(cid, cat);
    loadCompare();
    const counts = categoryCounts(cat), color = HW.catColor(cid);
    const view = document.getElementById("view");
    const notice = cat.notice || "价格与规格来自公开页面快照；未核实项保留原样，不做推测。";
    view.innerHTML = '' +
      '<section class="cat-hero" style="--cat:' + color + '" aria-labelledby="cat-title">' +
        '<div class="cat-hero-main"><div class="cat-hero-icon">' + HW.esc(HW.catShort[cid] || "HW") + '</div><div><div class="eyebrow">CATALOG · ' + HW.esc(cat.label) + '</div><h1 id="cat-title">' + HW.esc(cat.label) + '价格与规格</h1><p class="lead">' + HW.esc(cat.products.length) + ' 个去重型号 · ' + counts.offer + ' 条报价观察 · ' + counts.market + ' 条 A/B 当前观察。' + HW.esc(notice) + '</p></div></div>' +
        '<div class="cat-hero-side"><div class="cat-hero-stat"><strong>' + cat.products.length + '</strong><span>去重 SKU</span></div><div class="cat-hero-stat"><strong>' + counts.offer + '</strong><span>报价记录</span></div><div class="cat-hero-stat"><strong>' + counts.market + '</strong><span>A/B 当前观察</span></div></div>' +
      '</section>' +
      '<nav class="category-rail" aria-label="切换硬件分类">' + categoryTabsHtml(cid) + '</nav>' +
      filterFormHtml(cat, counts) +
      '<div id="catalog-results" aria-live="polite"></div>' +
      '<div id="compare-bar" class="compare-bar" hidden></div>';
    els.form = document.getElementById("catalog-filter");
    els.results = document.getElementById("catalog-results");
    els.compare = document.getElementById("compare-bar");
    bindCatalogEvents();
    syncFormFromState();
    renderResults();
    renderCompareBar();
  }

  function syncFormFromState() {
    if (!els.form) return;
    const f = els.form.elements;
    f.q.value = state.search || "";
    f.model.value = state.model || "";
    f.brand.value = state.brand || "";
    f.channel.value = state.channel || "";
    f.status.value = state.status || "";
    f.sort.value = state.sort || "default";
    f.priceType.value = state.priceType || "";
    f.pack.value = state.pack || "";
    f.min.value = state.min || "";
    f.max.value = state.max || "";
    f.onlyMarket.checked = !!state.onlyMarket;
    const facetDefs = (HW.meta.facets && HW.meta.facets[cid]) || [];
    facetDefs.forEach(def => {
      const el = f["f_" + def.id];
      if (el) el.value = (state.facets && state.facets[def.id]) || "";
    });
  }
  function readForm() {
    const f = els.form.elements;
    const facets = {};
    const facetDefs = (HW.meta.facets && HW.meta.facets[cid]) || [];
    facetDefs.forEach(def => {
      const el = f["f_" + def.id];
      if (el && el.value) facets[def.id] = el.value;
    });
    return { search: f.q.value.trim(), model: f.model.value, brand: f.brand.value, channel: f.channel.value, status: f.status.value, sort: f.sort.value || "default", priceType: f.priceType.value, pack: f.pack.value, min: f.min.value.trim(), max: f.max.value.trim(), onlyMarket: f.onlyMarket.checked, facets: facets };
  }
  function applyForm(resetPage) {
    Object.assign(state, readForm());
    if (resetPage !== false) state.page = 1;
    renderResults();
  }
  function resetFilters() {
    state = defaultState(cid);
    syncFormFromState();
    renderResults();
  }
  function debouncedApply() { clearTimeout(debouncedApply._t); debouncedApply._t = setTimeout(() => { if (els.form) { applyForm(true); } }, 160); }

  function bindCatalogEvents() {
    els.form.addEventListener("submit", e => e.preventDefault());
    els.form.addEventListener("input", debouncedApply);
    els.form.addEventListener("change", e => {
      if (e.target.matches("select, input[type=checkbox]")) applyForm(true);
    });
    els.form.addEventListener("click", e => {
      const btn = e.target.closest('[data-action="reset"]');
      if (btn) { e.preventDefault(); resetFilters(); }
      const copyBtn = e.target.closest('[data-action="copy-link"]');
      if (copyBtn) { e.preventDefault(); applyForm(true); copyFilterLink(); }
    });
    els.results.addEventListener("click", onResultsClick);
    els.results.addEventListener("change", onResultsChange);
    els.compare.addEventListener("click", onCompareClick);
  }

  function onResultsClick(e) {
    const pageBtn = e.target.closest("[data-page]");
    if (pageBtn) {
      const n = Number(pageBtn.getAttribute("data-page"));
      if (n && n !== state.page) { state.page = n; renderResults(); scrollCatalogTop(); }
      return;
    }
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-action");
    if (action === "toggle") {
      const sku = btn.getAttribute("data-sku");
      const panel = document.getElementById("expand-" + sku.replace(/[^a-zA-Z0-9]/g, "-"));
      if (!panel) return;
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      btn.innerHTML = open ? '查看完整规格与报价 ' + HW.icon("chevron", "icon-sm") : '收起完整规格与报价 ' + HW.icon("chevron", "icon-sm");
      panel.hidden = open;
      if (!open && HW.recent) HW.recent.touch(cid, sku);
    } else if (action === "watch") {
      const sku = btn.getAttribute("data-sku");
      if (!HW.watchlist) return;
      const watching = HW.watchlist.toggle(cid, sku);
      btn.classList.toggle("is-watched", watching);
      btn.setAttribute("aria-pressed", watching ? "true" : "false");
      btn.setAttribute("title", watching ? "取消关注" : "关注并可在工作台设目标价");
      btn.innerHTML = HW.icon("star", "icon-sm") + (watching ? "已关注" : "关注");
      const card = btn.closest(".product-card");
      if (card) card.classList.toggle("is-watched", watching);
      HW.toast(watching ? "已加入关注清单，可到工作台设置目标价" : "已取消关注");
    } else if (action === "export") {
      exportCurrentCsv();
    } else if (action === "clear-compare") {
      resetCompare();
    } else if (action === "open-compare") {
      openCompare();
    } else if (action === "reset-empty") {
      resetFilters();
    }
  }
  function onResultsChange(e) {
    const t = e.target;
    if (t.matches("[data-page-size]")) {
      state.pageSize = Number(t.value) || 24; state.page = 1; renderResults();
    } else if (t.matches("[data-compare]")) {
      const sku = t.getAttribute("data-compare");
      if (t.checked) {
        if (!compare.skus.includes(sku) && compare.skus.length >= 4) {
          t.checked = false;
          HW.toast("最多同时对比 4 款同品类产品");
          return;
        }
        if (!compare.skus.includes(sku)) compare.skus.push(sku);
      } else {
        compare.skus = compare.skus.filter(s => s !== sku);
      }
      saveCompare();
      const card = t.closest(".product-card");
      if (card) card.classList.toggle("is-selected", t.checked);
      renderCompareBar();
    }
  }
  function onCompareClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    if (btn.getAttribute("data-action") === "open-compare") openCompare();
    if (btn.getAttribute("data-action") === "clear-compare") resetCompare();
  }
  function scrollCatalogTop() {
    const target = document.getElementById("catalog-filter");
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function offerMatches(o, min, max) {
    if (state.channel && o.channelGroup !== state.channel) return false;
    if (state.status && o.verify.charAt(0) !== state.status) return false;
    if (state.onlyMarket && o.group !== "market") return false;
    if (state.priceType && o.priceType !== state.priceType) return false;
    if (state.pack && o.pack !== state.pack) return false;
    if (min !== null && typeof o.high === "number" && o.high < min) return false;
    if (max !== null && typeof o.low === "number" && o.low > max) return false;
    return true;
  }
  function getFilteredSorted() {
    const cat = HW.categories[cid];
    const tokens = normalizeText(state.search).split(/\s+/).filter(Boolean);
    const min = state.min !== "" && !isNaN(Number(state.min)) ? Number(state.min) : null;
    const max = state.max !== "" && !isNaN(Number(state.max)) ? Number(state.max) : null;
    const facetDefs = (HW.meta.facets && HW.meta.facets[cid]) || [];
    let items = [];
    let totalOffers = 0, marketOffers = 0;
    cat.products.forEach((p, index) => {
      if (state.model && p.sku !== state.model) return;
      if (state.brand && p.brand !== state.brand) return;
      for (let i = 0; i < facetDefs.length; i++) {
        const chosen = state.facets && state.facets[facetDefs[i].id];
        if (!chosen) continue;
        const value = p.facets ? p.facets[facetDefs[i].id] : null;
        if (Array.isArray(value)) {
          if (value.indexOf(chosen) === -1) return;
        } else if (value !== chosen) return;
      }
      if (tokens.length) {
        const blob = searchBlob(p);
        if (!tokens.every(tok => blob.includes(tok))) return;
      }
      const offers = p.offers.filter(o => offerMatches(o, min, max));
      if (!offers.length) return;
      totalOffers += offers.length;
      marketOffers += offers.filter(o => o.group === "market").length;
      items.push({ p: p, offers: offers, index: index });
    });
    const lowOf = (offers, group) => { const r = HW.ranges(offers.filter(o => o.group === group)); return r ? r.low : Infinity; };
    const highOf = (offers, group) => { const r = HW.ranges(offers.filter(o => o.group === group)); return r ? r.high : -Infinity; };
    if (state.sort === "market-asc") items.sort((a, b) => lowOf(a.offers, "market") - lowOf(b.offers, "market") || a.index - b.index);
    else if (state.sort === "market-desc") items.sort((a, b) => highOf(b.offers, "market") - highOf(a.offers, "market") || a.index - b.index);
    else if (state.sort === "reference-asc") items.sort((a, b) => lowOf(a.offers, "reference") - lowOf(b.offers, "reference") || a.index - b.index);
    else if (state.sort === "offers-desc") items.sort((a, b) => b.offers.length - a.offers.length || a.index - b.index);
    else if (state.sort === "model") items.sort((a, b) => a.p.model.localeCompare(b.p.model, "zh-Hans-CN"));
    return { items: items, totalOffers: totalOffers, marketOffers: marketOffers };
  }

  function paginationHtml(totalPages) {
    if (totalPages <= 1) return "";
    const cur = state.page;
    let nums = [];
    if (totalPages <= 7) { for (let i = 1; i <= totalPages; i++) nums.push(i); }
    else {
      nums.push(1);
      if (cur > 4) nums.push("…");
      for (let i = Math.max(2, cur - 1); i <= Math.min(totalPages - 1, cur + 1); i++) nums.push(i);
      if (cur < totalPages - 3) nums.push("…");
      nums.push(totalPages);
    }
    const parts = ['<button type="button" data-page="' + (cur - 1) + '"' + (cur === 1 ? " disabled" : "") + ' aria-label="上一页">‹ 上一页</button>'];
    nums.forEach(n => { parts.push(n === "…" ? '<span class="ellipsis">…</span>' : '<button type="button" data-page="' + n + '" class="' + (n === cur ? "is-current" : "") + '"' + (n === cur ? ' aria-current="page"' : "") + '>' + n + '</button>'); });
    parts.push('<button type="button" data-page="' + (cur + 1) + '"' + (cur === totalPages ? " disabled" : "") + ' aria-label="下一页">下一页 ›</button>');
    return '<nav class="pagination" aria-label="分页">' + parts.join("") + '</nav>';
  }

  function scopeLine(scope, prefix) {
    if (!scope.range) return "";
    return prefix + HW.range(scope.range.low, scope.range.high) + " · " + scope.range.count + "条";
  }

  function specPreviewHtml(p) {
    const fields = (HW.highlightSpecs[cid] || []).filter(k => Object.prototype.hasOwnProperty.call(p.specs, k)).slice(0, 5);
    return '<dl class="spec-preview">' + fields.map(k => {
      const v = p.specs[k];
      return '<div class="spec-item"><dt>' + HW.esc(k) + '</dt><dd class="' + (HW.isUnknown(v) ? "unknown" : "") + '" title="' + HW.esc(v) + '">' + HW.esc(HW.short(v, 58)) + '</dd></div>';
    }).join("") + '</dl>';
  }

  function offerFactsHtml(o) {
    const facts = [];
    facts.push('<span><strong>包装/版本</strong> ' + HW.esc(o.pack) + '</span>');
    facts.push('<span><strong>来源日期</strong> ' + HW.esc(o.priceDate) + '</span>');
    facts.push('<span><strong>运费</strong> ' + HW.esc(o.shipping) + '</span>');
    facts.push('<span><strong>含税/发票</strong> ' + HW.esc(o.tax) + '</span>');
    return '<div class="offer-facts">' + facts.join("") + '</div>';
  }
  function offerHtml(o) {
    const u = HW.safeUrl(o.link);
    const tone = o.group === "history" ? "history" : o.group === "reference" ? "reference" : "";
    return '<div class="offer-item">' +
      '<div class="offer-price-col"><div class="offer-price ' + tone + '">' + HW.range(o.low, o.high) + '</div><div class="offer-price-type">' + HW.esc(o.priceType) + '</div></div>' +
      '<div class="offer-main"><div class="offer-meta"><span class="badge verify-' + HW.esc(o.verify.charAt(0)) + '">' + HW.esc(o.verify.charAt(0)) + ' ' + HW.esc(HW.verifyLabel(o.verify)) + '</span><span class="offer-channel">' + HW.esc(o.channel) + '</span><span class="offer-shop">' + HW.esc(o.shop) + '</span></div>' +
        offerFactsHtml(o) +
        '<div class="offer-note">' + HW.esc(o.note) + '</div>' +
        '<div class="offer-risk">' + HW.icon("warning", "icon-sm") + ' ' + HW.esc(o.risk) + '</div>' +
        '<div class="offer-actions">' + (u ? '<a class="source-link" href="' + HW.esc(u) + '" target="_blank" rel="noopener noreferrer">查看来源页 ' + HW.icon("external", "icon-sm") + '</a>' : '<span class="inline-detail">来源链接未核实</span>') + '<span class="source-id">' + HW.esc(o.sourceId) + '</span><span class="inline-detail">复核：' + HW.esc(o.keyword) + '</span></div>' +
      '</div></div>';
  }
  function offRank(o) { return o.group === "market" ? 0 : o.group === "reference" ? 1 : 2; }
  function expandedHtml(p, offers) {
    const specHtml = Object.keys(p.specs).map(k => '<div class="spec-cell"><span class="k">' + HW.esc(k) + '</span><span class="v ' + (HW.isUnknown(p.specs[k]) ? "unknown" : "") + '">' + HW.esc(p.specs[k]) + '</span></div>').join("");
    const sorted = offers.slice().sort((a, b) => offRank(a) - offRank(b) || (a.low || 0) - (b.low || 0) || a.id.localeCompare(b.id));
    return '<div class="expand-section"><div class="expand-section-title"><h4>完整规格</h4><span>' + Object.keys(p.specs).length + ' 个字段</span></div><div class="spec-full">' + specHtml + '</div></div>' +
      '<div class="expand-section"><div class="expand-section-title"><h4>当前筛选下的报价明细</h4><span>' + sorted.length + ' 条 · 点击来源页复核</span></div><div class="offer-list">' + sorted.map(offerHtml).join("") + '</div></div>';
  }

  function productCardHtml(item) {
    const p = item.p, offers = item.offers;
    const scope = HW.scopeInfo(offers, state.onlyMarket);
    const selected = compare.skus.includes(p.sku);
    const watched = !!(HW.watchlist && HW.watchlist.isWatched(cid, p.sku));
    const priceText = scope.range ? HW.range(scope.range.low, scope.range.high) : "未核实";
    const priceClass = scope.primaryGroup === "history" ? "history" : scope.primaryGroup === "reference" ? "reference" : "";
    const ref = scope.primaryGroup !== "reference" && scope.reference.length ? scopeLine({ range: HW.ranges(scope.reference) }, "C 参考：") : "";
    const hist = scope.primaryGroup === "market" && scope.history.length ? scopeLine({ range: HW.ranges(scope.history) }, "D 历史：") : "";
    const groupCount = {};
    offers.forEach(o => { groupCount[o.channelGroup] = (groupCount[o.channelGroup] || 0) + 1; });
    const groups = Object.keys(groupCount).sort((a, b) => groupCount[b] - groupCount[a]);
    const chips = groups.slice(0, 4).map(g => '<span class="chip">' + HW.esc(g) + ' · ' + groupCount[g] + '</span>').join("") + (groups.length > 4 ? '<span class="chip">+' + (groups.length - 4) + '</span>' : '');
    const statusCount = {};
    offers.forEach(o => { const c = o.verify.charAt(0); statusCount[c] = (statusCount[c] || 0) + 1; });
    const statusChips = ["A", "B", "C", "D"].filter(c => statusCount[c]).map(c => '<span class="badge verify-' + c + '">' + c + ' ' + statusCount[c] + '</span>').join("");
    const pill = '<span class="badge tone-' + scope.tone + '">' + HW.esc(scope.label) + '</span>';
    const panelId = "expand-" + p.sku.replace(/[^a-zA-Z0-9]/g, "-");
    return '<article class="product-card' + (selected ? " is-selected" : "") + '" data-sku="' + HW.esc(p.sku) + '">' +
      '<div class="product-main"><div class="product-head"><div class="product-check"><label><input type="checkbox" data-compare="' + HW.esc(p.sku) + '"' + (selected ? " checked" : "") + ' aria-label="加入对比 ' + HW.esc(p.model) + '">对比</label><button type="button" class="watch-btn' + (watched ? " is-watched" : "") + '" data-action="watch" data-sku="' + HW.esc(p.sku) + '" aria-pressed="' + (watched ? "true" : "false") + '" title="' + (watched ? "取消关注" : "关注并可在工作台设目标价") + '">' + HW.icon("star", "icon-sm") + (watched ? "已关注" : "关注") + '</button></div>' +
        '<div class="product-body"><div class="product-kicker"><span class="brand-tag">' + HW.esc(p.brand) + '</span><span class="series-tag">' + HW.esc(p.series) + '</span></div><h2 class="product-title">' + HW.esc(p.model) + '</h2><div class="product-sku">' + HW.esc(p.sku) + '</div></div>' +
        '<div class="price-box"><div class="price-main ' + priceClass + '">' + priceText + '</div><div class="price-caption">' + pill + ' ' + (scope.range ? scope.range.count + " 条" : "") + '</div>' + (ref ? '<div class="price-reference">' + HW.esc(ref) + '</div>' : '') + (hist ? '<div class="price-reference">' + HW.esc(hist) + '</div>' : '') + '</div>' +
      '</div>' +
      specPreviewHtml(p) +
      '<div class="product-foot"><div class="product-foot-left"><div class="channel-chips">' + chips + '</div><div class="channel-chips">' + statusChips + '</div></div><div class="product-foot-right"><button type="button" class="expand-btn" data-action="toggle" data-sku="' + HW.esc(p.sku) + '" aria-expanded="false" aria-controls="' + panelId + '">查看完整规格与报价 ' + HW.icon("chevron", "icon-sm") + '</button></div></div></div>' +
      '<div class="product-expand" id="' + panelId + '" hidden>' + expandedHtml(p, offers) + '</div>' +
    '</article>';
  }

  function renderResults() {
    if (!els.results) return;
    const cat = HW.categories[cid];
    const filtered = getFilteredSorted();
    const total = filtered.items.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;
    writeUrlState();
    const start = (state.page - 1) * state.pageSize;
    const pageItems = filtered.items.slice(start, start + state.pageSize);
    const marketText = filtered.totalOffers ? " · 其中 A/B " + filtered.marketOffers + " 条" : "";
    const head = '<div class="results-bar"><div class="results-main"><span class="results-title">共 ' + total + ' 个型号 · ' + filtered.totalOffers + ' 条匹配报价' + marketText + '</span><span class="results-sub">第 ' + state.page + ' / ' + totalPages + ' 页 · 排序：' + HW.esc(sortLabel(state.sort)) + '</span></div><div class="results-actions"><label class="page-size">每页 <select data-page-size aria-label="每页显示数量">' + optionsHtml([["24", "24"], ["48", "48"], ["96", "96"]], state.pageSize) + '</select></label><button type="button" class="btn btn-soft btn-sm" data-action="export">' + HW.icon("download", "icon-sm") + '导出当前明细 CSV</button></div></div>';
    if (!total) {
      els.results.innerHTML = head + '<div class="empty-state"><div class="empty-icon">' + HW.icon("search", "icon-xl") + '</div><h3>没有符合条件的型号</h3><p>当前筛选条件下没有匹配报价。可以放宽价格范围、切换品牌/渠道，或重置筛选重新查看。</p><button type="button" class="btn btn-primary" data-action="reset-empty">重置筛选</button></div>';
      return;
    }
    els.results.innerHTML = head + '<div class="product-list">' + pageItems.map(productCardHtml).join("") + '</div>' + paginationHtml(totalPages) +
      '<p class="section-note mt-16">提示：卡片上的价格是当前筛选后报价的跨度，单一价格不代表全网最低或成交价；展开卡片可查看每一条报价的来源、日期、店铺类型与价格口径。当前品类共 ' + cat.products.length + ' 个 SKU、' + categoryCounts(cat).offer + ' 条记录。</p>';
  }
  function sortLabel(value) {
    return { default: "数据精选", "market-asc": "A/B 观察价低→高", "market-desc": "A/B 观察价高→低", "reference-asc": "C 参考价低→高", "offers-desc": "匹配报价条数", model: "型号 A→Z" }[value] || "数据精选";
  }

  function copyFallback(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
  }
  function copyFilterLink() {
    const link = location.href;
    const done = ok => HW.toast(ok ? "已复制当前筛选链接，可直接分享或刷新还原" : "浏览器限制了剪贴板；当前筛选已在地址栏，可手动复制地址栏链接");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(() => done(true)).catch(() => done(copyFallback(link)));
    } else {
      done(copyFallback(link));
    }
  }

  function renderCompareBar() {
    if (!els.compare) return;
    const products = HW.categories[cid].products.filter(p => compare.skus.includes(p.sku));
    if (!products.length) { els.compare.hidden = true; els.compare.innerHTML = ""; return; }
    els.compare.hidden = false;
    els.compare.innerHTML = '<div class="compare-bar-info"><div class="compare-icon">' + HW.icon("compare") + '</div><div class="compare-text"><div class="compare-title">已选 ' + products.length + ' / 4 款 · ' + HW.esc(HW.meta.categoryLabels[cid]) + '对比</div><div class="compare-names">' + products.map(p => HW.esc(p.model)).join(" ｜ ") + '</div></div></div><div class="compare-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="clear-compare">清空</button><button type="button" class="btn btn-teal btn-sm" data-action="open-compare">' + HW.icon("compare", "icon-sm") + '开始对比</button></div>';
  }

  function compareRows(products) {
    const cat = HW.categories[cid];
    const n = products.length;
    const rowGroup = title => '<tr class="row-group"><th colspan="' + (n + 1) + '">' + title + '</th></tr>';
    const row = (label, cells) => '<tr><th scope="row">' + label + '</th>' + cells.map(c => '<td>' + c + '</td>').join("") + '</tr>';
    const scopes = products.map(p => HW.scopeInfo(p.offers, false));
    const priceCell = (s, group) => {
      const offers = s[group];
      const r = HW.ranges(offers);
      if (!r) return '<span class="muted">—</span>';
      const cls = group === "history" ? "history" : group === "reference" ? "reference" : "";
      return '<div class="compare-price ' + cls + '">' + HW.range(r.low, r.high) + '</div><div class="compare-note">' + r.count + ' 条' + (group === "market" ? " A/B 观察" : group === "reference" ? " C 参考" : " D 历史") + '</div>';
    };
    let html = '<div class="compare-scroll"><table class="compare-table"><thead><tr><th scope="col">对比项</th>' + products.map(p => '<th scope="col"><div class="compare-model">' + HW.esc(p.model) + '</div><div class="compare-note">' + HW.esc(p.brand) + ' · ' + HW.esc(p.series) + '</div></th>').join("") + '</tr></thead><tbody>';
    html += rowGroup("价格与来源（当前品类全量报价，不受上方筛选影响）");
    html += row("去重 SKU", products.map(p => '<span class="mono tiny">' + HW.esc(p.sku) + '</span>'));
    html += row("A/B 市场·媒体观察", products.map((p, i) => priceCell(scopes[i], "market")));
    html += row("C 数据库/经销商参考", products.map((p, i) => priceCell(scopes[i], "reference")));
    html += row("D 历史样本", products.map((p, i) => priceCell(scopes[i], "history")));
    html += row("包装 / 版本 / 容量", products.map(p => '<span class="tiny">' + HW.esc(uniqueValues(p.offers.map(o => o.pack)).join("；")) + '</span>'));
    html += row("渠道覆盖", products.map(p => { const c = {}; p.offers.forEach(o => { c[o.channelGroup] = (c[o.channelGroup] || 0) + 1; }); return '<span class="tiny">' + HW.esc(Object.keys(c).sort((a, b) => c[b] - c[a]).map(g => g + " " + c[g]).join("；")) + '</span>'; }));
    html += row("核验状态", products.map(p => { const c = {}; p.offers.forEach(o => { const k = o.verify.charAt(0); c[k] = (c[k] || 0) + 1; }); return ["A", "B", "C", "D"].filter(k => c[k]).map(k => '<span class="badge verify-' + k + '">' + k + ' ' + c[k] + '</span>').join(" "); }));
    html += rowGroup("规格参数");
    cat.specLabels.forEach(label => {
      html += row(HW.esc(label), products.map(p => { const v = p.specs[label]; return '<span class="' + (HW.isUnknown(v) ? "muted" : "") + '">' + HW.esc(v) + '</span>'; }));
    });
    html += '</tbody></table></div>';
    return html;
  }

  function openCompare() {
    const products = HW.categories[cid].products.filter(p => compare.skus.includes(p.sku));
    if (products.length < 2) { HW.toast("请至少选择 2 款同品类产品再对比"); return; }
    compareLastFocus = document.activeElement;
    const root = document.getElementById("modal-root");
    root.innerHTML = '<div class="modal-backdrop" data-backdrop><section class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="compare-title"><div class="modal-head"><div><div class="eyebrow">COMPARE · ' + HW.esc(HW.meta.categoryLabels[cid]) + '</div><h2 id="compare-title">横向对比 · ' + products.length + ' 款</h2><p>对比使用当前品类全量报价与规格；A/B 为当前观察，C 为参考价，D 为历史样本。价格仍非成交凭证。</p></div><button type="button" class="modal-close" data-close aria-label="关闭对比">' + HW.icon("close") + '</button></div><div class="modal-body">' + compareRows(products) + '<div class="modal-foot"><span class="section-note">提示：同芯片型号的显存/散热/供电/包装可能不同；请回到分类卡片展开来源后再下单。</span><button type="button" class="btn btn-primary btn-sm" data-close>关闭</button></div></div></section></div>';
    document.body.classList.add("modal-open");
    const backdrop = root.querySelector("[data-backdrop]");
    const closeBtn = root.querySelector("[data-close]");
    if (closeBtn) closeBtn.focus();
    modalKeyHandler = e => {
      if (e.key === "Escape") { closeCompare(); return; }
      if (e.key === "Tab") HW.trapFocus(e, document.querySelector(".modal-panel"));
    };
    document.addEventListener("keydown", modalKeyHandler);
    backdrop.addEventListener("click", e => { if (e.target === backdrop || e.target.closest("[data-close]")) closeCompare(); });
  }
  function closeCompare(restoreFocus) {
    const root = document.getElementById("modal-root");
    if (!root) return;
    root.innerHTML = "";
    document.body.classList.remove("modal-open");
    if (modalKeyHandler) document.removeEventListener("keydown", modalKeyHandler);
    modalKeyHandler = null;
    const target = compareLastFocus;
    compareLastFocus = null;
    if (restoreFocus !== false && target && document.contains(target)) { try { target.focus(); } catch (e) { /* ignore */ } }
  }

  function exportCurrentCsv() {
    const filtered = getFilteredSorted();
    if (!filtered.items.length) { HW.toast("当前筛选没有可导出的报价"); return; }
    const headers = ["分类", "SKU_ID", "品牌", "系列", "型号/版本", "规格参数", "报价ID", "包装/版本/规格", "状态", "报价/来源日期", "采集日期", "渠道", "渠道分组", "店铺类型", "价格类型", "价格下限(元)", "价格上限(元)", "核验状态", "运费", "含税/发票", "来源ID", "商品链接/来源页", "复核关键词", "价格口径与条件", "备注/风险提示"];
    const rows = [headers];
    const cat = HW.categories[cid];
    filtered.items.forEach(item => {
      const p = item.p;
      const specs = cat.specLabels.map(k => k + "=" + p.specs[k]).join("；");
      item.offers.forEach(o => rows.push([cat.label, p.sku, p.brand, p.series, p.model, specs, o.id, o.pack, o.condition, o.priceDate, o.collectDate, o.channel, o.channelGroup, o.shop, o.priceType, o.low, o.high, o.verify, o.shipping, o.tax, o.sourceId, o.link, o.keyword, o.note, o.risk]));
    });
    HW.downloadCsv("硬件报价_" + cat.label.replace(/[\\/:*?"<>|]/g, "_") + "_" + HW.meta.siteDate + ".csv", rows);
    HW.toast("已导出 " + (rows.length - 1) + " 条当前筛选报价");
  }

  HW.renderCatalog = renderCatalog;
  HW.closeCompare = function () { closeCompare(false); };
})();
