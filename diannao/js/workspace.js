/* Local hardware workbench: watchlist, target prices, saved builds, recents and backups. */
(function () {
  "use strict";
  const HW = window.HW;
  const KEYS = {
    watch: "hw.watchlist.v1",
    builds: "hw.builds.v1",
    recent: "hw.recent.v1",
    builder: "hw.builder.v1"
  };
  const PARTS = ["cpu", "motherboard", "memory", "gpu", "ssd", "power", "cooler", "case"];
  const PART_SHORT = { cpu: "CPU", motherboard: "主板", memory: "内存", gpu: "显卡", ssd: "SSD", power: "电源", cooler: "散热器", case: "机箱" };
  const COMPARE_MAX = 3;
  const maps = {};
  let compareIds = [];
  let compareOpen = false;

  function productMap(cid) {
    if (maps[cid]) return maps[cid];
    const map = {};
    if (HW.categories[cid]) HW.categories[cid].products.forEach(p => { map[p.sku] = p; });
    return (maps[cid] = map);
  }
  function resolve(cid, sku) { return cid && sku ? productMap(cid)[sku] || null : null; }
  function readArray(key) { const value = HW.store.get(key, []); return Array.isArray(value) ? value : []; }
  function now() { return Date.now(); }
  function cleanBudget(value) {
    let s = String(value == null ? "" : value).replace(/[^\d.]/g, "");
    const dot = s.indexOf(".");
    if (dot >= 0) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "");
    return s.slice(0, 12);
  }
  function cleanName(value, fallback) {
    const name = String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, 40);
    return name || fallback;
  }
  function cleanParts(parts) {
    const out = {}, found = [];
    PARTS.forEach(cid => {
      const p = resolve(cid, parts && parts[cid]);
      out[cid] = p ? p.sku : "";
      if (p) found.push(p);
    });
    return { parts: out, found: found };
  }
  function timeLabel(ts) {
    const d = new Date(Number(ts) || 0);
    if (!isFinite(d.getTime())) return "";
    return d.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  }

  /* ---------- watchlist ---------- */
  function watchEntries() {
    const seen = {}, out = [];
    readArray(KEYS.watch).forEach(item => {
      if (!item || typeof item !== "object") return;
      const p = resolve(item.cid, item.sku);
      if (!p) return;
      const key = item.cid + "|" + item.sku;
      if (seen[key]) return;
      seen[key] = true;
      const target = typeof item.target === "number" && isFinite(item.target) && item.target > 0 ? item.target : null;
      out.push({ cid: item.cid, sku: item.sku, target: target, addedAt: Number(item.addedAt) || 0, product: p });
    });
    return out.sort((a, b) => b.addedAt - a.addedAt);
  }
  function writeWatches(entries) {
    HW.store.set(KEYS.watch, entries.map(e => ({ cid: e.cid, sku: e.sku, target: e.target, addedAt: e.addedAt || now() })).slice(0, 500));
  }
  function addWatch(cid, sku) {
    const p = resolve(cid, sku);
    if (!p) return false;
    const list = watchEntries();
    if (list.some(e => e.cid === cid && e.sku === sku)) return false;
    list.unshift({ cid: cid, sku: sku, target: null, addedAt: now(), product: p });
    writeWatches(list);
    return true;
  }
  function removeWatch(cid, sku) {
    const list = watchEntries();
    const next = list.filter(e => !(e.cid === cid && e.sku === sku));
    writeWatches(next);
    return next.length !== list.length;
  }
  function toggleWatch(cid, sku) {
    if (isWatched(cid, sku)) { removeWatch(cid, sku); return false; }
    addWatch(cid, sku);
    return true;
  }
  function isWatched(cid, sku) {
    return readArray(KEYS.watch).some(item => item && item.cid === cid && item.sku === sku && resolve(cid, sku));
  }
  function setTarget(cid, sku, value) {
    const list = watchEntries();
    const item = list.find(e => e.cid === cid && e.sku === sku);
    if (!item) return false;
    if (value === null || value === undefined || String(value).trim() === "") {
      item.target = null;
    } else {
      const n = Number(value);
      if (!isFinite(n) || n <= 0) return false;
      item.target = Math.round(n * 100) / 100;
    }
    writeWatches(list);
    return true;
  }

  /* ---------- saved builds ---------- */
  function cleanBuilds(raw) {
    const out = [], seen = {};
    (Array.isArray(raw) ? raw : []).forEach(item => {
      if (!item || typeof item !== "object") return;
      const clean = cleanParts(item.parts);
      if (!clean.found.length) return;
      let id = String(item.id || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60);
      if (!id || seen[id]) id = "B-" + now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36);
      seen[id] = true;
      out.push({
        id: id,
        name: cleanName(item.name, "硬件方案"),
        parts: clean.parts,
        budget: cleanBudget(item.budget),
        savedAt: Number(item.savedAt) || now()
      });
    });
    return out.slice(0, 50).sort((a, b) => b.savedAt - a.savedAt);
  }
  function buildsList() { return cleanBuilds(readArray(KEYS.builds)); }
  function autoName(parts, count) {
    const cpu = resolve("cpu", parts.cpu), gpu = resolve("gpu", parts.gpu);
    const bits = [cpu ? HW.short(cpu.model, 24) : "", gpu ? HW.short(gpu.model, 24) : ""].filter(Boolean);
    return bits.length ? bits.join(" + ") : "硬件方案 " + count;
  }
  function saveBuild(parts, budget, name) {
    const clean = cleanParts(parts);
    if (!clean.found.length) return null;
    const existing = buildsList();
    const item = {
      id: "B-" + now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36),
      name: cleanName(name, autoName(clean.parts, existing.length + 1)),
      parts: clean.parts,
      budget: cleanBudget(budget),
      savedAt: now()
    };
    existing.unshift(item);
    HW.store.set(KEYS.builds, existing.slice(0, 50));
    return item;
  }
  function removeBuild(id) {
    const list = buildsList(), next = list.filter(b => b.id !== id);
    HW.store.set(KEYS.builds, next);
    return next.length !== list.length;
  }
  function loadBuild(id) {
    const build = buildsList().find(b => b.id === id);
    if (!build) return null;
    HW.store.set(KEYS.builder, { parts: build.parts, budget: build.budget });
    return build;
  }

  /* ---------- recent views ---------- */
  function recentEntries() {
    const seen = {}, out = [];
    readArray(KEYS.recent).forEach(item => {
      if (!item || typeof item !== "object") return;
      const p = resolve(item.cid, item.sku);
      if (!p) return;
      const key = item.cid + "|" + item.sku;
      if (seen[key]) return;
      seen[key] = true;
      out.push({ cid: item.cid, sku: item.sku, viewedAt: Number(item.viewedAt) || 0, product: p });
    });
    return out.sort((a, b) => b.viewedAt - a.viewedAt).slice(0, 12);
  }
  function touchRecent(cid, sku) {
    if (!resolve(cid, sku)) return;
    const list = recentEntries().filter(e => !(e.cid === cid && e.sku === sku));
    list.unshift({ cid: cid, sku: sku, viewedAt: now(), product: resolve(cid, sku) });
    HW.store.set(KEYS.recent, list.slice(0, 12).map(e => ({ cid: e.cid, sku: e.sku, viewedAt: e.viewedAt })));
  }
  function currentDraft() {
    const saved = HW.store.get(KEYS.builder, null);
    if (!saved || typeof saved !== "object") return { parts: {}, found: 0, budget: "" };
    const clean = cleanParts(saved.parts || {});
    return { parts: clean.parts, found: clean.found.length, budget: cleanBudget(saved.budget) };
  }

  /* ---------- backup / restore ---------- */
  function snapshot() {
    return {
      kind: "hardware-workbench-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      siteDate: HW.meta.siteDate,
      watchlist: watchEntries().map(e => ({ cid: e.cid, sku: e.sku, target: e.target, addedAt: e.addedAt })),
      builds: buildsList(),
      recent: recentEntries().map(e => ({ cid: e.cid, sku: e.sku, viewedAt: e.viewedAt })),
      builder: currentDraft()
    };
  }
  function sanitizeImport(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error("不是有效的电脑硬件工作台备份");
    if (obj.kind !== "hardware-workbench-backup") throw new Error("缺少工作台备份标识，未导入任何数据");
    if (obj.version !== undefined && (!isFinite(Number(obj.version)) || Number(obj.version) > 1)) throw new Error("备份版本较新，当前页面暂不支持");
    const watchSeen = {}, watch = [];
    (Array.isArray(obj.watchlist) ? obj.watchlist : []).forEach(item => {
      if (!item || typeof item !== "object") return;
      const p = resolve(item.cid, item.sku);
      if (!p) return;
      const key = item.cid + "|" + item.sku;
      if (watchSeen[key]) return;
      watchSeen[key] = true;
      const target = typeof item.target === "number" && isFinite(item.target) && item.target > 0 ? item.target : null;
      watch.push({ cid: item.cid, sku: item.sku, target: target, addedAt: Number(item.addedAt) || now() });
    });
    const recentSeen = {}, recent = [];
    (Array.isArray(obj.recent) ? obj.recent : []).forEach(item => {
      if (!item || typeof item !== "object") return;
      const p = resolve(item.cid, item.sku);
      if (!p) return;
      const key = item.cid + "|" + item.sku;
      if (recentSeen[key]) return;
      recentSeen[key] = true;
      recent.push({ cid: item.cid, sku: item.sku, viewedAt: Number(item.viewedAt) || now() });
    });
    const draft = obj.builder && typeof obj.builder === "object" ? cleanParts(obj.builder.parts || {}) : { parts: {}, found: [] };
    return {
      watchlist: watch.slice(0, 500),
      builds: cleanBuilds(obj.builds),
      recent: recent.slice(0, 12),
      builder: { parts: draft.parts, budget: cleanBudget(obj.builder && obj.builder.budget) }
    };
  }
  function importSnapshot(obj) {
    const data = sanitizeImport(obj);
    HW.store.set(KEYS.watch, data.watchlist);
    HW.store.set(KEYS.builds, data.builds);
    HW.store.set(KEYS.recent, data.recent);
    HW.store.set(KEYS.builder, data.builder);
    return { watches: data.watchlist.length, builds: data.builds.length, recent: data.recent.length, parts: Object.keys(data.builder.parts).filter(k => data.builder.parts[k]).length };
  }
  function previewImport(obj) {
    const data = sanitizeImport(obj);
    return { watches: data.watchlist.length, builds: data.builds.length, recent: data.recent.length, parts: Object.keys(data.builder.parts).filter(k => data.builder.parts[k]).length };
  }
  function clearAll() {
    [KEYS.watch, KEYS.builds, KEYS.recent, KEYS.builder].forEach(key => { try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ } });
  }

  HW.watchlist = { entries: watchEntries, add: addWatch, remove: removeWatch, toggle: toggleWatch, isWatched: isWatched, setTarget: setTarget };
  HW.builds = { entries: buildsList, save: saveBuild, remove: removeBuild, load: loadBuild };
  HW.recent = { entries: recentEntries, touch: touchRecent };
  HW.workspace = { snapshot: snapshot, previewImport: previewImport, importSnapshot: importSnapshot, clearAll: clearAll };

  /* ---------- workspace page ---------- */
  function productLink(cid, sku) { return "#/catalog/" + cid + "?model=" + encodeURIComponent(sku); }

  function priceScope(p) {
    const s = HW.scopeInfo(p.offers, false);
    const ab = HW.ranges(s.market);
    const range = s.range ? HW.range(s.range.low, s.range.high) : "未核实";
    const tone = s.primaryGroup === "reference" ? "tone-orange" : s.primaryGroup === "history" ? "tone-purple" : "tone-green";
    return { scope: s, ab: ab, range: range, tone: tone };
  }
  function targetHtml(e) {
    if (e.target === null) return '<span class="ws-target-hint">未设目标价</span>';
    const ps = priceScope(e.product);
    if (ps.ab) {
      if (ps.ab.low <= e.target) return '<span class="ws-goal is-ok">' + HW.icon("check", "icon-sm") + '当前 A/B 最低 ' + HW.money(ps.ab.low) + '，已达到目标价 ' + HW.money(e.target) + '</span>';
      return '<span class="ws-goal is-near">' + HW.icon("target", "icon-sm") + '当前 A/B 最低 ' + HW.money(ps.ab.low) + '，高于目标价 ' + HW.money(ps.ab.low - e.target) + '</span>';
    }
    return '<span class="ws-goal is-unknown">' + HW.icon("info", "icon-sm") + '没有 A/B 当前观察，无法判断是否达到目标价</span>';
  }
  function watchCardHtml(e) {
    const p = e.product, ps = priceScope(p);
    return '<article class="ws-watch-card" style="--cat:' + HW.catColor(e.cid) + '">' +
      '<div class="ws-card-top"><span class="ws-cat-badge">' + HW.esc(HW.catShort[e.cid] || "HW") + '</span><div class="ws-card-title"><strong>' + HW.esc(p.model) + '</strong><span>' + HW.esc(p.brand) + ' · ' + HW.esc(p.series) + ' · <span class="mono">' + HW.esc(p.sku) + '</span></span></div></div>' +
      '<div class="ws-price-row"><div><strong class="' + (ps.scope.primaryGroup === "reference" ? "ref" : ps.scope.primaryGroup === "history" ? "hist" : "") + '">' + HW.esc(ps.range) + '</strong><span class="badge ' + ps.tone + '">' + HW.esc(ps.scope.label) + '</span></div>' +
      '<label class="ws-target-input"><span>我的目标价（元）</span><input type="number" min="1" step="1" inputmode="decimal" placeholder="未设置" title="输入目标价后按回车或移出输入框即可保存" value="' + (e.target === null ? "" : HW.esc(e.target)) + '" data-ws-target="1" data-cid="' + HW.esc(e.cid) + '" data-sku="' + HW.esc(e.sku) + '"></label></div>' +
      targetHtml(e) +
      '<div class="ws-card-actions"><a class="btn btn-soft btn-sm" href="' + productLink(e.cid, e.sku) + '">打开比价与来源 ' + HW.icon("arrow", "icon-sm") + '</a><button type="button" class="btn btn-ghost btn-sm" data-ws-action="remove-watch" data-cid="' + HW.esc(e.cid) + '" data-sku="' + HW.esc(e.sku) + '">取消关注</button></div>' +
    '</article>';
  }
  function targetBudgetText(raw) {
    if (String(raw == null ? "" : raw).trim() === "") return "未设目标预算";
    const n = Number(raw);
    return isFinite(n) && n >= 0 ? "目标预算 " + HW.money(n) : "目标预算格式无效";
  }
  function targetBudgetValue(raw) {
    if (String(raw == null ? "" : raw).trim() === "") return "未设";
    const n = Number(raw);
    return isFinite(n) && n >= 0 ? HW.money(n) : "格式无效";
  }
  function commitTarget(input) {
    const ok = HW.watchlist.setTarget(input.getAttribute("data-cid"), input.getAttribute("data-sku"), input.value);
    if (!ok) HW.toast("目标价应为大于 0 的数字"); else HW.toast("已更新目标价");
    HW.renderWorkspace();
  }
  function compatBadge(summary) {
    if (!summary) return "";
    const fail = summary.counts.fail || 0, warn = summary.counts.warn || 0, wait = summary.counts.wait || 0;
    if (fail) return '<span class="badge tone-red">' + fail + ' 项不兼容</span>';
    if (warn) return '<span class="badge tone-yellow">' + warn + ' 项需确认</span>';
    if (wait) return '<span class="badge tone-gray">' + wait + ' 项待选择</span>';
    return '<span class="badge tone-green">快速检查通过</span>';
  }
  function pruneCompare(builds) {
    const valid = {};
    builds.forEach(b => { valid[b.id] = true; });
    compareIds = compareIds.filter((id, i) => valid[id] && compareIds.indexOf(id) === i).slice(0, COMPARE_MAX);
    if (compareIds.length < 2) compareOpen = false;
  }
  function compareBuilds(builds) { return builds.filter(b => compareIds.indexOf(b.id) !== -1).slice(0, COMPARE_MAX); }

  function buildCardHtml(b) {
    const summary = HW.builderSummary ? HW.builderSummary(b.parts) : null;
    const chips = PARTS.map(cid => {
      const p = resolve(cid, b.parts[cid]);
      return p ? '<span class="ws-part-chip"><b>' + HW.esc(PART_SHORT[cid]) + '</b>' + HW.esc(HW.short(p.model, 36)) + '</span>' : "";
    }).filter(Boolean).join("");
    const state = compatBadge(summary);
    let budget = "预算暂无可用当前报价";
    if (summary && summary.budget.count) budget = HW.range(summary.budget.low, summary.budget.high) + " · " + summary.budget.count + " 项计入";
    const target = targetBudgetText(b.budget);
    const picked = compareIds.indexOf(b.id) !== -1;
    return '<article class="ws-build-card' + (picked ? ' is-compared' : '') + '" data-build-id="' + HW.esc(b.id) + '"><div class="ws-build-head"><div><h3>' + HW.esc(b.name) + '</h3><p>' + HW.esc(timeLabel(b.savedAt)) + ' 保存 · 已选 ' + PARTS.filter(cid => b.parts[cid]).length + ' / 8 类</p></div><div class="ws-build-state">' + state + '</div></div>' +
      '<div class="ws-part-list">' + chips + '</div>' +
      '<div class="ws-build-meta"><div><strong>' + HW.esc(budget) + '</strong><span>' + HW.esc(target) + '</span></div><div class="ws-card-actions"><label class="ws-compare-pick" title="加入方案对比（2–3 套）"><input type="checkbox" data-ws-compare data-id="' + HW.esc(b.id) + '"' + (picked ? " checked" : "") + ' aria-label="将方案《' + HW.esc(b.name) + '》加入对比"><span>对比</span></label><button type="button" class="btn btn-teal btn-sm" data-ws-action="load-build" data-id="' + HW.esc(b.id) + '">载入装配</button><button type="button" class="btn btn-ghost btn-sm" data-ws-action="delete-build" data-id="' + HW.esc(b.id) + '">删除</button></div></div></article>';
  }
  function recentCardHtml(e) {
    const ps = priceScope(e.product);
    return '<a class="ws-recent-card" href="' + productLink(e.cid, e.sku) + '" style="--cat:' + HW.catColor(e.cid) + '"><span class="ws-recent-cat">' + HW.esc(HW.catShort[e.cid] || "HW") + '</span><strong>' + HW.esc(e.product.model) + '</strong><span class="ws-recent-price ' + (ps.scope.primaryGroup === "reference" ? "ref" : ps.scope.primaryGroup === "history" ? "hist" : "") + '">' + HW.esc(ps.range) + '</span><small>' + HW.esc(ps.scope.label) + '</small></a>';
  }
  const PART_LABEL = { cpu: "CPU 处理器", motherboard: "主板", memory: "内存", gpu: "显卡", ssd: "固态硬盘", power: "电源", cooler: "CPU 散热器", case: "机箱" };

  function compareBarHtml(builds) {
    const n = compareIds.length;
    return '<div class="ws-compare-bar" id="ws-compare-bar"><div class="ws-compare-copy"><strong>' + HW.icon("compare", "icon-sm") + '方案并排对比</strong><span>' + (builds.length < 2 ? "再保存 1 套方案后即可并排对比；可以先勾选已保存的方案。" : "勾选 2–3 套方案，并排查看配件差异、预算与兼容结论。") + '</span></div>' +
      '<div class="ws-compare-actions"><span class="badge tone-teal" id="ws-compare-count">已选 ' + n + ' / ' + COMPARE_MAX + '</span><button type="button" class="btn btn-teal btn-sm" data-ws-action="open-build-compare" aria-controls="ws-plan-compare" aria-expanded="' + (compareOpen ? "true" : "false") + '"' + (n < 2 ? " disabled" : "") + '>' + HW.icon("compare", "icon-sm") + '开始对比</button><button type="button" class="btn btn-ghost btn-sm" data-ws-action="clear-build-compare"' + (n ? "" : " disabled") + '>清空选择</button></div></div>' +
      '<section class="ws-plan-compare" id="ws-plan-compare" tabindex="-1" aria-label="已保存方案并排对比" hidden></section>';
  }
  function syncCompareControls() {
    const root = document.getElementById("workspace-root");
    if (!root) return;
    const count = document.getElementById("ws-compare-count");
    if (count) count.textContent = "已选 " + compareIds.length + " / " + COMPARE_MAX;
    const openBtn = root.querySelector('[data-ws-action="open-build-compare"]');
    if (openBtn) {
      openBtn.disabled = compareIds.length < 2;
      openBtn.setAttribute("aria-expanded", compareOpen ? "true" : "false");
    }
    const clearBtn = root.querySelector('[data-ws-action="clear-build-compare"]');
    if (clearBtn) clearBtn.disabled = compareIds.length === 0;
    root.querySelectorAll(".ws-build-card").forEach(card => {
      card.classList.toggle("is-compared", compareIds.indexOf(card.getAttribute("data-build-id")) !== -1);
    });
    root.querySelectorAll("[data-ws-compare]").forEach(input => {
      input.checked = compareIds.indexOf(input.getAttribute("data-id")) !== -1;
    });
  }

  function comparePanelHtml(builds) {
    const rows = builds.map(b => ({ build: b, summary: HW.builderSummary ? HW.builderSummary(b.parts) : null }));
    const colCount = builds.length + 1;
    const headCols = rows.map(x => '<th scope="col"><span class="ws-plan-name">' + HW.esc(x.build.name) + '</span><small>已选 ' + PARTS.filter(cid => x.build.parts[cid]).length + ' / 8 类</small></th>').join("");
    let html = '<div class="ws-plan-compare-head"><div><div class="eyebrow">COMPARE BUILDS</div><h3>方案并排对比</h3><p>已选 ' + builds.length + ' 套方案。标有“配置不同”的配件行存在差异；价格按当前数据快照重算。</p></div><button type="button" class="btn btn-ghost btn-sm" data-ws-action="close-build-compare">' + HW.icon("close", "icon-sm") + '关闭对比</button></div>' +
      '<div class="ws-plan-compare-scroll"><table class="ws-plan-table"><caption class="sr-only">已保存的 ' + builds.length + ' 套装机方案并排对比</caption><thead><tr><th scope="col">对比项</th>' + headCols + '</tr></thead><tbody>';
    html += '<tr><th scope="row">兼容结论</th>' + rows.map(x => '<td>' + (compatBadge(x.summary) || '<span class="ws-plan-muted">未计算</span>') + '</td>').join("") + '</tr>';
    html += '<tr><th scope="row">预算估算</th>' + rows.map(x => {
      const b = x.summary && x.summary.budget;
      if (!b || !b.count) return '<td><span class="ws-plan-muted">暂无可用当前报价</span></td>';
      return '<td><strong class="ws-plan-price">' + HW.range(b.low, b.high) + '</strong><small>' + b.count + ' 项计入' + (b.referenceCount ? ' · 含 C 参考 ' + b.referenceCount : '') + '</small></td>';
    }).join("") + '</tr>';
    html += '<tr><th scope="row">目标预算</th>' + rows.map(x => '<td>' + HW.esc(targetBudgetValue(x.build.budget)) + '</td>').join("") + '</tr>';
    html += '</tbody><tbody><tr class="row-group"><td colspan="' + colCount + '">逐类配件与当前价格</td></tr>';
    PARTS.forEach(cid => {
      const diff = new Set(builds.map(b => b.parts[cid] || "")).size > 1;
      html += '<tr' + (diff ? ' class="is-diff"' : '') + '><th scope="row">' + HW.esc(PART_LABEL[cid] || PART_SHORT[cid]) + (diff ? '<em>配置不同</em>' : '') + '</th>' + rows.map(x => {
        const p = resolve(cid, x.build.parts[cid]);
        if (!p) return '<td><span class="ws-plan-muted">未选</span></td>';
        const ps = priceScope(p);
        const priceClass = ps.scope.primaryGroup === "reference" ? " ref" : ps.scope.primaryGroup === "history" ? " hist" : "";
        return '<td><div class="ws-plan-part"><strong>' + HW.esc(p.model) + '</strong><span class="ws-plan-price' + priceClass + '">' + HW.esc(ps.range) + '</span><small>' + HW.esc(ps.scope.label) + '</small></div></td>';
      }).join("") + '</tr>';
    });
    html += '</tbody></table></div><p class="ws-plan-compare-note">预算按“A/B 优先、缺失降级 C、D 历史不计入”的当前口径重算。兼容检查与装机助手使用同一组规则，仍只是结构化字段的快速筛查；方案不会自动更新或追价。</p>';
    return html;
  }
  function paintComparePanel(builds, focusPanel) {
    const panel = document.getElementById("ws-plan-compare");
    if (!panel) return;
    const selected = compareBuilds(builds);
    const visible = compareOpen && selected.length >= 2;
    panel.hidden = !visible;
    panel.innerHTML = visible ? comparePanelHtml(selected) : "";
    syncCompareControls();
    if (visible && focusPanel) {
      panel.focus({ preventScroll: true });
      panel.scrollIntoView({ block: "nearest" });
    }
  }
  function emptyHtml(icon, title, text, href, cta) {
    return '<div class="ws-empty"><span class="ws-empty-icon">' + HW.icon(icon, "icon-lg") + '</span><div><h3>' + HW.esc(title) + '</h3><p>' + HW.esc(text) + '</p>' + (href ? '<a class="section-link" href="' + href + '">' + HW.esc(cta || "前往") + ' ' + HW.icon("arrow", "icon-sm") + '</a>' : "") + '</div></div>';
  }

  HW.renderWorkspace = function () {
    HW.setNav("workspace");
    const watches = watchEntries(), builds = buildsList(), recents = recentEntries(), draft = currentDraft();
    pruneCompare(builds);
    const view = document.getElementById("view");
    view.innerHTML = '<div id="workspace-root">' +
      '<div class="sub-hero ws-hero"><div><div class="eyebrow">WORKSPACE · LOCAL ONLY</div><h1>我的工作台</h1><p class="lead">把关注硬件、目标价、已保存的装机方案和最近查看集中在一个本地工作台。所有个性化数据只保存在这台电脑的浏览器里，不上传服务器；可随时导出备份或导入。</p></div><div class="ws-hero-actions"><a class="btn btn-primary btn-sm" href="#/builder">' + HW.icon("build", "icon-sm") + '装机助手</a><button type="button" class="btn btn-ghost btn-sm" data-quick-search>' + HW.icon("search", "icon-sm") + '全局搜索</button><a class="btn btn-ghost btn-sm" href="#/catalog/cpu">' + HW.icon("grid", "icon-sm") + '继续比价</a></div></div>' +
      '<div class="ws-kpi-grid"><div class="ws-kpi"><span>关注硬件</span><strong>' + watches.length + '</strong><small>可设我的目标价</small></div><div class="ws-kpi"><span>已保存方案</span><strong>' + builds.length + '</strong><small>最多保留 50 个</small></div><div class="ws-kpi"><span>最近查看</span><strong>' + recents.length + '</strong><small>展开卡片或快搜打开记录</small></div><div class="ws-kpi"><span>当前装机草稿</span><strong>' + draft.found + ' / 8</strong><small>装机助手自动保存</small></div></div>' +
      '<section class="section ws-section"><div class="section-head"><div><h2>关注清单与目标价</h2><p>目标价只与当前页面中的 A/B 最低价快照比较，不是实时行情，也不代表能按该价买到；没有 A/B 时不做达标判断。</p></div><span class="badge tone-orange">' + watches.length + ' 款关注</span></div>' +
        (watches.length ? '<div class="ws-watch-grid">' + watches.map(watchCardHtml).join("") + '</div>' : emptyHtml("star", "还没有关注任何硬件", "在“硬件比价”的型号卡片上点击“关注”，就能在这里集中跟踪价格和目标价。", "#/catalog/cpu", "去比价页")) + '</section>' +
      '<section class="section ws-section"><div class="section-head"><div><h2>已保存的装机方案</h2><p>在装机助手中配置后填入方案名称并保存；这里可查看兼容摘要、载入继续编辑，或勾选 2–3 套并排对比。方案不会自动更新，价格按当前数据快照重算。</p></div><a class="section-link" href="#/builder">打开装机助手 ' + HW.icon("arrow", "icon-sm") + '</a></div>' +
        (builds.length ? compareBarHtml(builds) + '<div class="ws-build-grid">' + builds.map(buildCardHtml).join("") + '</div>' : emptyHtml("build", "还没有保存方案", "在装机助手里选择配件，可以保存多套不同预算或用途的配置，之后回来一键载入并对比差异。", "#/builder", "去装机助手")) + '</section>' +
      '<section class="section ws-section"><div class="section-head"><div><h2>最近查看</h2><p>展开过规格与报价、或从全局搜索打开过的型号会出现在这里，方便回到刚才看的硬件。</p></div></div>' +
        (recents.length ? '<div class="ws-recent-grid">' + recents.map(recentCardHtml).join("") + '</div>' : emptyHtml("search", "还没有最近查看", "展开任意硬件卡片，或用 Ctrl+K 全局搜索打开一款硬件，这里就会留下快捷入口。", "#/catalog/cpu", "开始浏览")) + '</section>' +
      '<section class="section panel panel-pad ws-backup"><div class="panel-head"><div><h2>工作台备份与本地数据</h2><p>导出 JSON 可在其他电脑或浏览器恢复；导入会覆盖本机现有工作台（关注、方案、最近查看、装机助手当前草稿）。</p></div></div><div class="ws-backup-actions"><button type="button" class="btn btn-primary btn-sm" data-ws-action="export">' + HW.icon("download", "icon-sm") + '导出工作台 JSON</button><button type="button" class="btn btn-ghost btn-sm" data-ws-action="import-pick">' + HW.icon("upload", "icon-sm") + '导入工作台 JSON</button><input type="file" id="ws-import" accept=".json,application/json" hidden aria-hidden="true"><button type="button" class="btn btn-ghost btn-sm" data-ws-action="clear-all">' + HW.icon("reset", "icon-sm") + '清空本地工作台</button></div><div class="ws-storage-note">' + HW.icon("info", "icon-sm") + '<span>数据键：关注 <code>hw.watchlist.v1</code>、方案 <code>hw.builds.v1</code>、最近 <code>hw.recent.v1</code>、当前装机草稿 <code>hw.builder.v1</code>。清理浏览器站点数据会丢失；请定期导出备份。</span></div></section>' +
      '<div class="callout callout-info mt-20">' + HW.icon("info") + '<div><strong>工作台是本地工具，不是价格监控服务：</strong>页面离线运行，不会在后台刷新价格或发送提醒。目标价与方案预算是基于当前公开快照的本地比较。</div></div>' +
      '</div>';
    const root = document.getElementById("workspace-root");
    if (!root) return;
    root.addEventListener("click", e => {
      const btn = e.target.closest("[data-ws-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-ws-action");
      if (action === "remove-watch") {
        if (HW.watchlist.remove(btn.getAttribute("data-cid"), btn.getAttribute("data-sku"))) { HW.toast("已取消关注"); HW.renderWorkspace(); }
      } else if (action === "load-build" || action === "delete-build") {
        const id = btn.getAttribute("data-id");
        if (action === "load-build") {
          const build = HW.builds.load(id);
          if (!build) { HW.toast("未找到这个方案"); return; }
          HW.toast("已载入方案「" + build.name + "」");
          location.hash = "#/builder";
        } else if (HW.builds.remove(id)) { HW.toast("已删除方案"); HW.renderWorkspace(); }
      } else if (action === "export") {
        const data = HW.workspace.snapshot();
        HW.downloadText("硬件工作台_备份_" + HW.meta.siteDate + ".json", JSON.stringify(data, null, 2), "application/json;charset=utf-8");
        HW.toast("已导出工作台备份 JSON");
      } else if (action === "import-pick") {
        const input = document.getElementById("ws-import");
        if (input) input.click();
      } else if (action === "open-build-compare") {
        const currentBuilds = buildsList();
        pruneCompare(currentBuilds);
        if (compareIds.length < 2) { HW.toast("请先勾选 2–3 套方案"); return; }
        compareOpen = true;
        paintComparePanel(currentBuilds, true);
      } else if (action === "close-build-compare") {
        compareOpen = false;
        paintComparePanel(buildsList(), false);
        const openBtn = root.querySelector('[data-ws-action="open-build-compare"]');
        if (openBtn) openBtn.focus();
      } else if (action === "clear-build-compare") {
        compareIds = [];
        compareOpen = false;
        paintComparePanel(buildsList(), false);
        const first = root.querySelector("[data-ws-compare]");
        if (first) first.focus();
      } else if (action === "clear-all") {
        if (!window.confirm("确定清空本机的关注、已保存方案、最近查看和当前装机草稿吗？此操作不可撤销，建议先导出备份。")) return;
        HW.workspace.clearAll();
        HW.toast("已清空本地工作台");
        HW.renderWorkspace();
      }
    });
    root.addEventListener("change", e => {
      const t = e.target;
      if (t.matches("[data-ws-compare]")) {
        const id = t.getAttribute("data-id");
        if (t.checked) {
          if (compareIds.length >= COMPARE_MAX) {
            t.checked = false;
            HW.toast("最多同时对比 " + COMPARE_MAX + " 套方案");
            return;
          }
          if (compareIds.indexOf(id) === -1) compareIds.push(id);
        } else {
          compareIds = compareIds.filter(x => x !== id);
        }
        const currentBuilds = buildsList();
        pruneCompare(currentBuilds);
        paintComparePanel(currentBuilds, false);
      } else if (t.matches("[data-ws-target]")) {
        commitTarget(t);
      } else if (t.id === "ws-import" && t.files && t.files[0]) {
        const file = t.files[0];
        file.text().then(text => {
          let data;
          try { data = JSON.parse(text); } catch (err) { throw new Error("文件不是有效的 JSON"); }
          const preview = HW.workspace.previewImport(data);
          if (!window.confirm("这个备份包含 " + preview.watches + " 款关注、" + preview.builds + " 个方案、" + preview.recent + " 条最近查看和 " + preview.parts + " 类装机草稿。导入会覆盖本机现有工作台和当前装机草稿，确定继续吗？")) { t.value = ""; return; }
          const result = HW.workspace.importSnapshot(data);
          HW.toast("已导入 " + result.watches + " 款关注、" + result.builds + " 个方案、" + result.recent + " 条最近查看");
          HW.renderWorkspace();
        }).catch(err => { HW.toast("导入失败：" + (err && err.message ? err.message : "文件格式不正确")); t.value = ""; });
      }
    });
    root.addEventListener("keydown", e => {
      if (e.key === "Enter" && e.target && e.target.matches("[data-ws-target]")) {
        e.preventDefault();
        commitTarget(e.target);
      }
    });
    paintComparePanel(builds, false);
  };
})();
