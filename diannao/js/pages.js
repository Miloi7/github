/* Overview, used, channels, sources, audit pages. */
(function () {
  "use strict";
  const HW = window.HW;

  function st(cid) {
    if (!HW._catStats) HW._catStats = {};
    if (HW._catStats[cid]) return HW._catStats[cid];
    const c = HW.categories[cid];
    let offers = 0, market = 0, ref = 0, history = 0;
    c.products.forEach(p => p.offers.forEach(o => { offers++; if (o.group === "market") market++; else if (o.group === "reference") ref++; else history++; }));
    return (HW._catStats[cid] = { products: c.products.length, offers: offers, market: market, reference: ref, history: history });
  }
  function statusBadge(code) { return '<span class="badge verify-' + code + '">' + code + '</span>'; }
  function safeLink(url, label, cls) {
    const u = HW.safeUrl(url);
    return u ? '<a class="' + (cls || "source-link") + '" href="' + HW.esc(u) + '" target="_blank" rel="noopener noreferrer">' + label + ' ' + HW.icon("external", "icon-sm") + '</a>' : '<span class="muted tiny">链接未核实</span>';
  }
  function pageNumbers(totalPages, current) {
    if (totalPages <= 1) return [];
    let nums = [];
    if (totalPages <= 7) { for (let i = 1; i <= totalPages; i++) nums.push(i); }
    else {
      nums.push(1);
      if (current > 4) nums.push("…");
      for (let i = Math.max(2, current - 1); i <= Math.min(totalPages - 1, current + 1); i++) nums.push(i);
      if (current < totalPages - 3) nums.push("…");
      nums.push(totalPages);
    }
    return nums;
  }
  function pagerHtml(totalPages, current, action) {
    if (totalPages <= 1) return "";
    const nums = pageNumbers(totalPages, current);
    return '<nav class="pagination" aria-label="分页"><button type="button" data-' + action + '="' + (current - 1) + '"' + (current === 1 ? " disabled" : "") + '>‹ 上一页</button>' +
      nums.map(n => n === "…" ? '<span class="ellipsis">…</span>' : '<button type="button" data-' + action + '="' + n + '"' + (n === current ? ' class="is-current" aria-current="page"' : "") + '>' + n + '</button>').join("") +
      '<button type="button" data-' + action + '="' + (current + 1) + '"' + (current === totalPages ? " disabled" : "") + '>下一页 ›</button></nav>';
  }

  /* ================= Overview ================= */
  HW.renderOverview = function () {
    HW.setNav("overview");
    const meta = HW.meta, k = meta.kpis;
    const view = document.getElementById("view");
    const bars = Object.keys(meta.channelGroupCounts).sort((a, b) => meta.channelGroupCounts[b] - meta.channelGroupCounts[a]);
    const maxBar = Math.max.apply(null, bars.map(g => meta.channelGroupCounts[g]));
    const barHtml = bars.map(g => {
      const n = meta.channelGroupCounts[g];
      return '<div class="channel-bar-row"><span class="channel-bar-label">' + HW.esc(g) + '</span><span class="channel-bar-track"><span class="channel-bar-fill" style="width:' + Math.max(1.5, n / maxBar * 100).toFixed(1) + '%"></span></span><span class="channel-bar-value">' + n + '</span></div>';
    }).join("");
    const catCards = meta.categoryOrder.map(cid => {
      const c = HW.categories[cid], s = st(cid);
      const mp = Math.round(s.market / s.offers * 100), rp = Math.round(s.reference / s.offers * 100), hp = Math.max(0, 100 - mp - rp);
      return '<a class="category-card" href="#/catalog/' + cid + '" style="--cat:' + HW.catColor(cid) + '"><div class="cat-top"><span class="cat-badge">' + HW.esc(HW.catShort[cid]) + '</span><span class="cat-arrow">' + HW.icon("arrow") + '</span></div><div class="cat-name">' + HW.esc(c.label) + '</div><div class="cat-counts"><strong>' + s.products + '</strong> 款 · <strong>' + s.offers + '</strong> 条报价</div><div class="cat-coverage" title="A/B 当前观察 · C 参考 · D 历史"><span style="width:' + mp + '%;background:#2b9a75"></span><span style="width:' + rp + '%;background:#d18a34"></span><span style="width:' + hp + '%;background:#8d67c9"></span></div><div class="cat-legend"><span>A/B 当前观察</span><span>C 参考</span><span>D 历史</span></div></a>';
    }).join("");
    const findings = meta.findings.map((f, i) => {
      const color = f.cid === "used" ? "#7030a0" : HW.catColor(f.cid) || "#0f7f8c";
      const href = f.cid === "used" ? "#/used" : "#/catalog/" + f.cid;
      return '<article class="finding-card" style="--finding:' + color + '"><div class="finding-tag">' + HW.esc(f.tag) + ' · 发现 ' + (i + 1) + '</div><h3>' + HW.esc(f.title) + '</h3><p>' + HW.esc(f.text) + '</p><div class="finding-foot"><span class="tiny muted">来源与限制已写入工作簿及来源页</span><a class="section-link" href="' + href + '">进入' + HW.esc(f.tag) + '页 ' + HW.icon("arrow", "icon-sm") + '</a></div></article>';
    }).join("");
    view.innerHTML = '' +
      '<section class="hero"><div class="hero-inner"><div class="hero-copy"><div class="eyebrow">' + HW.icon("shield", "icon-sm") + 'DECEMBER 2026 · PUBLIC PRICE SNAPSHOTS</div><h1>电脑硬件价格，<br>先看口径，再看数字。</h1><p class="lead">把 15 类常见硬件的公开报价、规格、渠道、包装、来源日期和核验状态放在一张本地控制台里。当前覆盖 ' + k.skus + ' 个 SKU、' + k.offers.toLocaleString("zh-CN") + ' 条价格证据与 ' + meta.sourceCounts.total + ' 条来源；ZOL 参考价、平台展示价、券后价、媒体样本价和历史样本价分开记录，二手挂牌不当成交，未核实项不编造。</p><div class="hero-actions"><a class="btn btn-primary" href="#/catalog/cpu">' + HW.icon("search") + '开始比价</a><a class="btn btn-teal" href="#/builder">' + HW.icon("build") + '装机助手</a><button type="button" class="btn btn-ghost" data-quick-search>' + HW.icon("search") + '全局快搜 Ctrl+K</button><a class="btn btn-ghost" href="#/workspace">' + HW.icon("grid") + '我的工作台</a><a class="btn btn-ghost" href="#/used">' + HW.icon("recycle") + '看二手风险</a></div><div class="date-strip"><strong>实际采集 2026-12-27</strong><span>Asia/Shanghai</span><span>人民币（元）</span><span>离线可用 · 无后端请求</span></div></div><aside class="hero-side" aria-label="数据规模"><div class="hero-stat"><span>去重硬件 SKU</span><strong>' + k.skus + '</strong></div><div class="hero-stat"><span>公开报价 / 参考记录</span><strong>' + k.offers + '</strong></div><div class="hero-stat"><span>独立来源条目</span><strong>' + meta.sourceCounts.total + '</strong></div></aside></div></section>' +
      '<section class="kpi-grid" aria-label="关键指标">' +
        '<div class="kpi-card" style="--accent:#1f5f99"><div class="kpi-top"><span>硬件型号</span><span class="kpi-icon">' + HW.icon("chip") + '</span></div><div class="kpi-num">' + k.skus + '</div><div class="kpi-label">去重硬件 SKU</div><div class="kpi-note">15 个分类，按型号去重</div></div>' +
        '<div class="kpi-card" style="--accent:#0f7f8c"><div class="kpi-top"><span>价格证据</span><span class="kpi-icon">' + HW.icon("database") + '</span></div><div class="kpi-num">' + k.offers + '</div><div class="kpi-label">报价 / 参考记录</div><div class="kpi-note">同型号多渠道分行，不是重复</div></div>' +
        '<div class="kpi-card" style="--accent:#a87617"><div class="kpi-top"><span>来源可追溯</span><span class="kpi-icon">' + HW.icon("link") + '</span></div><div class="kpi-num">' + meta.sourceCounts.total + '</div><div class="kpi-label">条来源 URL / 文献</div><div class="kpi-note">ZOL ' + meta.sourceCounts.zol + ' · 外部 ' + meta.sourceCounts.external + '</div></div>' +
        '<div class="kpi-card" style="--accent:#6941b8"><div class="kpi-top"><span>二手风险线索</span><span class="kpi-icon">' + HW.icon("recycle") + '</span></div><div class="kpi-num">' + HW.used.records.length + '</div><div class="kpi-label">挂牌 / 个案记录</div><div class="kpi-note">全部非成交，成色与保修需核验</div></div>' +
      '</section>' +
      '<section class="quick-launch" aria-label="效率入口"><a class="quick-card" href="#/builder" style="--qc:#0f7f8c"><span class="quick-card-icon">' + HW.icon("build") + '</span><span class="quick-card-body"><span class="quick-card-eyebrow">BUILD · 兼容与推荐</span><strong>装机助手：选型、兼容与预算</strong><span>按预算和用途用本地规则生成最多 3 套完整配置，不使用 AI；也可手动逐类选择并检查兼容、功耗与采购清单。</span></span><span class="quick-card-arrow">' + HW.icon("arrow") + '</span></a>' +
        '<button type="button" class="quick-card" data-quick-search style="--qc:#1f5f99"><span class="quick-card-icon">' + HW.icon("search") + '</span><span class="quick-card-body"><span class="quick-card-eyebrow">SEARCH · CTRL + K</span><strong>全局快搜：跨 15 类找硬件</strong><span>在 ' + k.skus + ' 款硬件中搜索型号、品牌、系列与规格；结果直接携带型号筛选进入分类页。</span></span><span class="quick-card-arrow">' + HW.icon("arrow") + '</span></button>' +
        '<a class="quick-card" href="#/catalog/cpu" style="--qc:#6941b8"><span class="quick-card-icon">' + HW.icon("link") + '</span><span class="quick-card-body"><span class="quick-card-eyebrow">SHARE · FILTER STATE</span><strong>本类筛选跟着链接走</strong><span>具体型号、显卡芯片、CPU 系列、键盘键数等专属条件与搜索词一起写入地址栏；刷新、收藏或复制链接都能还原。</span></span><span class="quick-card-arrow">' + HW.icon("arrow") + '</span></a>' +
        '<a class="quick-card" href="#/audit" style="--qc:#a87617"><span class="quick-card-icon">' + HW.icon("database") + '</span><span class="quick-card-body"><span class="quick-card-eyebrow">WORKBOOK · 21 SHEETS</span><strong>Excel 配套：速查与兼容参考</strong><span>新增「全型号速查」与「兼容速查」；网页与工作簿同源，逐行保留来源、价格口径与复核状态。</span></span><span class="quick-card-arrow">' + HW.icon("arrow") + '</span></a></section>' +
      '<div class="overview-grid"><section class="panel panel-pad"><div class="panel-head"><div><h2>不同证据，不同价格</h2><p>把 ' + k.offers.toLocaleString("zh-CN") + ' 条报价按得到它的方式拆开看，比只看一个“最低价”更接近真实市场。</p></div><a class="section-link" href="#/channels">口径说明 ' + HW.icon("arrow", "icon-sm") + '</a></div><div class="channel-bars">' + barHtml + '</div><div class="divider"></div><div class="legend-inline"><span>核验状态：</span>' + statusBadge("A") + '<span>平台展示</span>' + statusBadge("B") + '<span>列表/媒体快照</span>' + statusBadge("C") + '<span>数据库/经销参考</span>' + statusBadge("D") + '<span>历史样本</span></div></section>' +
      '<section class="panel panel-pad"><div class="panel-head"><div><h2>价格怎么读</h2><p>三步避免被一个数字误导。</p></div></div><div class="how-grid" style="grid-template-columns:1fr"><div class="how-card"><span class="how-index">1</span><h3>先确认证据等级</h3><p>A 是平台展示快照，B 是媒体/搜索/列表快照，C 是参考价，D 是历史锚点。预算优先看 A/B，并回到来源页复核。</p></div><div class="how-card"><span class="how-index">2</span><h3>再对齐规格和包装</h3><p>盒装/散片、显存容量、时序颗粒、SSD 容量与 TBW、电源模组、机箱限长都可能改变价格。展开卡片看每条报价的条件。</p></div><div class="how-card"><span class="how-index">3</span><h3>最后看渠道与日期</h3><p>同型号不同平台、不同日期的价格可能相差很大。二手是挂牌价而非成交；没有成色、保修和来源的“低价”不能当捡漏。</p></div></div></section></div>' +
      '<section class="section"><div class="section-head"><div><h2>按分类浏览</h2><p>点击任一硬件分类进入筛选、完整规格、报价来源与同品类对比。</p></div><a class="section-link" href="#/catalog/cpu">直接进入 CPU ' + HW.icon("arrow", "icon-sm") + '</a></div><div class="category-grid">' + catCards + '</div></section>' +
      '<section class="section"><div class="section-head"><div><h2>关键价格发现</h2><p>均来自公开来源的特定口径与日期；数字会变，方法与条件比标题更重要。</p></div><a class="section-link" href="#/sources">查看 ' + meta.sourceCounts.total + ' 条来源 ' + HW.icon("arrow", "icon-sm") + '</a></div><div class="finding-grid">' + findings + '</div></section>' +
      '<section class="section"><div class="audit-callout"><div><div class="eyebrow">' + HW.icon("shield", "icon-sm") + 'AUDIT TRAIL · THIRD PASS</div><h2>第三轮扩容复核：数据更全，口径不变</h2><p>型号扩充到 ' + k.skus + ' 个、报价 ' + k.offers.toLocaleString("zh-CN") + ' 条，并新增 Excel 全型号速查/兼容速查、网页装机助手与全局快搜。价格数值、日期、唯一性、链接和版式复核通过；未核实项与样本缺口仍留原样，没有用推测填满。</p></div><a class="btn btn-teal" href="#/audit">查看复核明细 ' + HW.icon("arrow", "icon-sm") + '</a></div></section>' +
      '<div class="callout callout-warning mt-20">' + HW.icon("warning") + '<div><strong>边界提醒：</strong>本页不是实时行情，也不是成交凭证。实际采集日期为 2026-12-27；文件名/标题中的“2026年5月”只用于对齐原稿。拼多多仅 4 条公开样本，转转未取得可稳定复核的在售公开价，相关缺口均已明示。</div></div>';
  };

  /* ================= Used ================= */
  let usedState = { search: "", category: "", platform: "", sort: "default", page: 1, pageSize: 12 };
  function usedMatches(r, tokens) {
    if (usedState.category && r.category !== usedState.category) return false;
    if (usedState.platform && r.platform !== usedState.platform) return false;
    if (tokens.length) {
      const blob = (r.model + " " + r.details + " " + r.condition + " " + r.warranty + " " + r.risk + " " + r.note + " " + r.keyword + " " + r.platform).toLowerCase();
      if (!tokens.every(t => blob.includes(t))) return false;
    }
    return true;
  }
  function riskRank(risk) {
    const s = String(risk || "");
    if (s.startsWith("极高")) return 5;
    if (s.startsWith("高")) return 4;
    if (s.startsWith("中高")) return 3;
    if (s.startsWith("中")) return 2;
    if (s.startsWith("低中") || s.startsWith("低")) return 1;
    return 0;
  }
  function usedFiltered() {
    const tokens = usedState.search.toLowerCase().split(/\s+/).filter(Boolean);
    let arr = HW.used.records.filter(r => usedMatches(r, tokens));
    if (usedState.sort === "price-desc") arr.sort((a, b) => b.median - a.median);
    else if (usedState.sort === "price-asc") arr.sort((a, b) => a.median - b.median);
    else if (usedState.sort === "risk-desc") arr.sort((a, b) => riskRank(b.risk) - riskRank(a.risk) || b.median - a.median);
    else if (usedState.sort === "samples-desc") arr.sort((a, b) => (typeof b.samples === "number" ? b.samples : -1) - (typeof a.samples === "number" ? a.samples : -1));
    return arr;
  }
  function usedCardHtml(r) {
    const src = HW.getSource(r.source);
    const highRisk = riskRank(r.risk) >= 3;
    const low = typeof r.low === "number" ? r.low : null, high = typeof r.high === "number" ? r.high : null;
    const range = low !== null && high !== null ? HW.range(low, high) : "区间未披露";
    const rangeText = low !== null && high !== null && low !== high ? "区间 " + range : (low !== null && low === high ? "单点 " + HW.money(low) : "区间未披露");
    const platformTone = r.platform.startsWith("闲鱼") ? "tone-teal" : r.platform.includes("综合") ? "tone-gray" : "tone-blue";
    return '<article class="used-card"><div class="used-top"><div><div class="used-tags"><span class="badge tone-purple">' + HW.esc(r.category) + '</span><span class="badge ' + platformTone + '">' + HW.esc(r.platform) + '</span><span class="tiny muted mono">' + r.id + '</span></div><h3 class="used-model">' + HW.esc(r.model) + '</h3><p class="used-details">' + HW.esc(r.details) + '</p></div><div class="used-price-box"><div class="used-median">' + HW.money(r.median) + '</div><div class="used-range">' + HW.esc(rangeText) + ' · 样本 ' + HW.esc(typeof r.samples === "number" ? r.samples + " 条" : r.samples) + '</div></div></div>' +
      '<div class="used-meta-grid"><div><span class="k">成色</span><span class="v">' + HW.esc(r.condition) + '</span></div><div><span class="k">保修 / 来源凭证</span><span class="v">' + HW.esc(r.warranty) + '</span></div><div><span class="k">价格类型</span><span class="v">' + HW.esc(r.priceType) + ' · ' + HW.esc(r.priceDate) + '</span></div><div><span class="k">复核关键词</span><span class="v">' + HW.esc(r.keyword) + '</span></div></div>' +
      '<div class="used-risk ' + (highRisk ? "is-high" : "") + '"><span class="used-risk-label">' + HW.icon("warning", "icon-sm") + '风险 / 验货重点</span>' + HW.esc(r.risk) + '</div>' +
      '<div class="used-foot"><div class="used-foot-left"><span class="tiny muted">' + HW.esc(r.verification) + '</span><span class="used-date">采集 ' + HW.esc("2026-12-27") + '</span></div><div class="used-foot-left">' + (src ? safeLink(src.url, "来源 " + src.id) : '<span class="tiny muted">来源 ' + HW.esc(r.source) + '</span>') + '</div></div>' +
      '<p class="tiny muted mt-8">' + HW.esc(r.note) + '</p></article>';
  }
  HW.renderUsed = function () {
    HW.setNav("used");
    const records = HW.used.records;
    const cats = Array.from(new Set(records.map(r => r.category)));
    const plats = Array.from(new Set(records.map(r => r.platform))).sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
    const view = document.getElementById("view");
    view.innerHTML = '' +
      '<div class="sub-hero"><div><div class="eyebrow">SECOND-HAND · LISTINGS, NOT SALES</div><h1>二手专区</h1><p class="lead">闲鱼 2026-12-08 聚合挂牌：39 个规格行、453 条有效挂牌；另收录 2026-12-24/23 两条 SSD、DDR4 个案或媒体转述。这里是卖家挂牌价，不是成交价；聚合样本的成色、配件与保修未逐条披露。</p><div class="head-metrics"><span class="badge tone-purple">' + records.length + ' 条记录</span><span class="badge tone-teal">39 条闲鱼聚合</span><span class="badge tone-gray">2 条个案/转述</span><span class="badge tone-red">非成交价</span></div></div></div>' +
      '<div class="callout callout-warning mb-16">' + HW.icon("warning") + '<div><strong>二手价格的使用边界：</strong>中位价只表示聚合样本中卖家“挂了多少钱”，不表示能按此价买到，也不表示成色、保修、配件相同。高风险计算卡/矿卡和加密盘不应只因为便宜进入购物车；先看风险栏，再验货。</div></div>' +
      '<form id="used-filter" class="filter-panel" autocomplete="off" aria-label="筛选二手行情"><div class="filter-grid">' +
        '<div class="field span-2"><label for="u-q">搜索型号、风险、关键词</label><div class="input-wrap">' + HW.icon("search") + '<input id="u-q" name="q" type="search" placeholder="例如：3080、矿卡、SMART、NAS" value="' + HW.esc(usedState.search) + '"></div></div>' +
        '<div class="field"><label for="u-cat">类别</label><select id="u-cat" name="category"><option value="">全部类别</option>' + cats.map(c => '<option value="' + HW.esc(c) + '"' + (usedState.category === c ? " selected" : "") + '>' + HW.esc(c) + '</option>').join("") + '</select></div>' +
        '<div class="field span-2"><label for="u-platform">平台 / 来源</label><select id="u-platform" name="platform"><option value="">全部平台</option>' + plats.map(c => '<option value="' + HW.esc(c) + '"' + (usedState.platform === c ? " selected" : "") + '>' + HW.esc(c) + '</option>').join("") + '</select></div>' +
        '<div class="field"><label for="u-sort">排序</label><select id="u-sort" name="sort">' + [["default", "默认顺序"], ["price-desc", "中位价：高 → 低"], ["price-asc", "中位价：低 → 高"], ["risk-desc", "风险等级：高 → 低"], ["samples-desc", "样本数：多 → 少"]].map(p => '<option value="' + p[0] + '"' + (usedState.sort === p[0] ? " selected" : "") + '>' + p[1] + '</option>').join("") + '</select></div>' +
      '</div><div class="filter-bottom"><div class="filter-hint">“样本未披露”不等于没有样本；仅表示公开聚合稿未提供。</div><div class="filter-buttons"><button type="button" class="btn btn-ghost btn-sm" data-action="used-reset">' + HW.icon("reset", "icon-sm") + '重置筛选</button></div></div></form>' +
      '<div id="used-results" aria-live="polite"></div>' +
      '<section class="gap-panel"><h2>覆盖缺口与平台声明</h2><p>以下为公开检索中未取得可靠 12 月逐项样本的类别；全部标“未核实”，未编造价格。</p><div class="gap-grid">' + HW.used.gaps.map(g => '<div class="gap-item"><div class="gap-cat">' + HW.esc(g[0]) + '<span class="gap-status">未核实</span></div><p>' + HW.esc(g[2]) + '</p></div>').join("") + '</div></section>';
    const form = document.getElementById("used-filter"), results = document.getElementById("used-results");
    function syncUsed() {
      const f = form.elements;
      usedState.search = f.q.value.trim(); usedState.category = f.category.value; usedState.platform = f.platform.value; usedState.sort = f.sort.value; usedState.page = 1; renderUsedResults();
    }
    const deb = HW.debounce(syncUsed, 160);
    form.addEventListener("input", deb);
    form.addEventListener("change", e => { if (e.target.matches("select")) syncUsed(); });
    form.addEventListener("submit", e => e.preventDefault());
    form.addEventListener("click", e => {
      if (!e.target.closest('[data-action="used-reset"]')) return;
      usedState = { search: "", category: "", platform: "", sort: "default", page: 1, pageSize: 12 };
      f.q.value = ""; f.category.value = ""; f.platform.value = ""; f.sort.value = "default"; renderUsedResults();
    });
    results.addEventListener("click", e => {
      const btn = e.target.closest("[data-upage]");
      if (!btn) return;
      const n = Number(btn.getAttribute("data-upage"));
      if (n && n !== usedState.page) { usedState.page = n; renderUsedResults(); document.getElementById("used-filter").scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
    function renderUsedResults() {
      const arr = usedFiltered();
      const totalPages = Math.max(1, Math.ceil(arr.length / usedState.pageSize));
      if (usedState.page > totalPages) usedState.page = totalPages;
      const pageItems = arr.slice((usedState.page - 1) * usedState.pageSize, usedState.page * usedState.pageSize);
      results.innerHTML = '<div class="results-bar"><div class="results-main"><span class="results-title">共 ' + arr.length + ' 条二手记录</span><span class="results-sub">第 ' + usedState.page + ' / ' + totalPages + ' 页 · 价格均为挂牌/个案/转述</span></div></div>' + (arr.length ? '<div class="used-grid">' + pageItems.map(usedCardHtml).join("") + '</div>' + pagerHtml(totalPages, usedState.page, "upage") : '<div class="empty-state"><div class="empty-icon">' + HW.icon("search", "icon-xl") + '</div><h3>没有匹配的二手记录</h3><p>尝试清空搜索，或切换类别/平台。</p></div>');
    }
    renderUsedResults();
  };

  /* ================= Channels ================= */
  HW.renderChannels = function () {
    HW.setNav("channels");
    const meta = HW.meta, cc = meta.channelGroupCounts;
    const keyGroups = [["京东", "京东"], ["淘宝", "淘宝"], ["天猫", "天猫"], ["拼多多", "拼多多"], ["ZOL参考", "ZOL参考报价"]];
    const guides = [
      ["京东", "ZOL 转引为主；补充样本含京东自营、京东第三方、京东旗舰店（如宏碁掠夺者存储旗舰店）。", "未披露店铺性质的 ZOL 行不能当自营价；券后/旗舰店/第三方价格分开标注。"],
      ["淘宝", "ZOL 转引与 1 条百度购物搜索快照；补充的淘宝第三方为北京旭日兴达电脑店。", "搜索快照未提供直接商品 ID，需在淘宝用店铺名/型号复核。"],
      ["天猫", "ZOL 转引 + SMZDM 报道中的天猫官方店/天猫自营盒装券后价。", "官方店/自营与普通第三方不同；券后价需满足活动条件。"],
      ["拼多多", "仅 " + (cc["拼多多"] || 0) + " 条公开券后/百亿补贴快照：9600X 盒装、7800X3D 散片、9800X3D 盒装，以及万丽 5060 历史价。", "页面需登录/动态渲染，未能批量实时抓取；历史价不能当采集日价。"],
      ["ZOL参考", (cc["ZOL参考"] || 0) + " 条数据库参考报价/区间。", "更新日期未注明，内存、SSD 等品类可能明显滞后；只作历史/目录线索。"],
      ["ZOL经销商", (cc["ZOL经销商"] || 0) + " 条线下/授权/批发经销商汇集区间。", "地区、税点、是否含票、是否搭售需询价；不代表统一成交。"],
      ["电商列表", (cc["电商列表"] || 0) + " 条 ZOL 列表卡片电商价，渠道/店铺未细分。", "可能滞后或对应不同规格，需按型号+容量复核。"],
      ["京东/天猫聚合", (cc["京东/天猫聚合"] || 0) + " 条 7800X3D 盒装券后区间，原报道未拆平台。", "不能当单一店铺报价，需分别复核。"],
      ["渠道/线下", (cc["渠道/线下"] || 0) + " 条来自 SMZDM 转引的盒装/散片渠道价。", "不是公开可点单店；要求开票并说明上级渠道/质保。"],
      ["媒体/百科/样本", (cc["媒体/百科/样本"] || 0) + " 条来自 SSD 媒体样本、媒体内存参考与什么值得买百科快照。", "渠道未在原文逐条注明，样本价/百科展示价非成交凭证。"],
    ];
    const maxCell = Math.max.apply(null, meta.categoryOrder.flatMap(cid => meta.channelGroups.map(g => meta.channelMatrix[cid][g] || 0)));
    const matrixRows = meta.categoryOrder.map(cid => {
      const row = meta.channelMatrix[cid];
      const cells = meta.channelGroups.map(g => {
        const n = row[g] || 0;
        const alpha = n ? (0.035 + (n / maxCell) * 0.18).toFixed(3) : "";
        return '<td class="num ' + (n ? "" : "zero") + '"' + (n ? ' style="background:rgba(15,127,140,' + alpha + ')"' : "") + '>' + n + '</td>';
      }).join("");
      return '<tr><th scope="row">' + HW.esc(row.label) + '</th>' + cells + '<td class="num">' + row.total + '</td></tr>';
    }).join("");
    const totals = meta.channelGroups.map(g => '<td class="num">' + (cc[g] || 0) + '</td>').join("");
    const totalAll = meta.channelGroups.reduce((s, g) => s + (cc[g] || 0), 0);
    const guideHtml = guides.map(g => '<article class="channel-guide"><div class="channel-guide-head"><h3>' + HW.esc(g[0]) + '</h3><span class="badge tone-blue">' + (cc[g[0]] != null ? cc[g[0]] + ' 条' : "专项") + '</span></div><p>' + HW.esc(g[1]) + '</p><p>' + HW.esc(g[2]) + '</p></article>').join("");
    const typeChips = Object.keys(meta.priceTypeCounts).sort((a, b) => meta.priceTypeCounts[b] - meta.priceTypeCounts[a]).map(t => '<span class="price-type-chip"><b>' + HW.esc(t) + '</b> ' + meta.priceTypeCounts[t] + '</span>').join("");
    document.getElementById("view").innerHTML = '' +
      '<div class="sub-hero"><div><div class="eyebrow">CHANNELS · EVIDENCE, NOT ILLUSION</div><h1>渠道说明</h1><p class="lead">本页解释“哪类数据来自哪个渠道、能否直接当实时价、还缺什么”。全部行级数据保留在分类页；报价 ID 与来源可追溯，金额为公开页面/文章快照，未进入结算页的运费与发票统一标为未核实。</p><div class="head-metrics"><span class="badge tone-blue">京东 ' + (cc["京东"] || 0) + ' 条</span><span class="badge tone-blue">淘宝 ' + (cc["淘宝"] || 0) + ' 条</span><span class="badge tone-blue">天猫 ' + (cc["天猫"] || 0) + ' 条</span><span class="badge tone-teal">拼多多 ' + (cc["拼多多"] || 0) + ' 条</span></div></div></div>' +
      '<div class="channel-kpi-grid">' + keyGroups.map(g => '<div class="channel-kpi"><strong>' + (cc[g[0]] || 0) + '</strong><span>' + HW.esc(g[1]) + '</span><small>' + (g[0] === "ZOL参考" ? "数据库参考，更新日不明" : g[0] === "拼多多" ? "公开快照，样本有限" : "含 ZOL 转引及补充样本") + '</small></div>').join("") + '</div>' +
      '<section class="section panel panel-pad"><div class="panel-head"><div><h2>渠道覆盖矩阵</h2><p>单位：当前分类页报价行数。0 表示本期未取得该渠道公开报价，不等于该渠道不卖。</p></div><span class="badge tone-gray">共 ' + totalAll + ' 条</span></div><div class="table-wrap"><table class="data-table matrix-table"><thead><tr><th>分类</th>' + meta.channelGroups.map(g => '<th>' + HW.esc(g) + '</th>').join("") + '<th>合计</th></tr></thead><tbody>' + matrixRows + '</tbody><tfoot><tr><th scope="row">合计</th>' + totals + '<td class="num">' + totalAll + '</td></tr></tfoot></table></div><p class="section-note mt-12">读法：京东 ' + (cc["京东"] || 0) + '、淘宝 ' + (cc["淘宝"] || 0) + '、天猫 ' + (cc["天猫"] || 0) + '、拼多多 ' + (cc["拼多多"] || 0) + ' 条直接渠道证据；另有 ' + (cc["京东/天猫聚合"] || 0) + ' 条聚合与大量 ZOL 参考/经销商/列表/媒体补充。拼多多样本少，转转未取得在售样本。</p></section>' +
      '<section class="section"><div class="section-head"><div><h2>各渠道的可信边界</h2><p>价格类型不是装饰：不同口径混在一起，才会产生“同一型号四个价”的困惑。</p></div><a class="section-link" href="#/sources">查来源明细 ' + HW.icon("arrow", "icon-sm") + '</a></div><div class="channel-guide-grid">' + guideHtml + '</div></section>' +
      '<section class="section panel panel-pad"><div class="panel-head"><div><h2>核验状态字典</h2><p>分类页每条报价左侧的 A/B/C/D 徽标对应如下。</p></div></div><div class="status-legend">' + meta.statusLegend.map(s => '<div class="status-legend-item"><div><span class="badge verify-' + s.code + '">' + s.code + ' ' + HW.esc(s.label) + '</span></div><p>' + HW.esc(s.text) + '</p></div>').join("") + '</div><div class="divider"></div><div class="panel-head mb-12"><div><h2 style="font-size:15px">价格类型字典（按报价行统计）</h2><p style="margin-top:4px">同一数字的口径不同，含义完全不同。运费/含税均未进入结算流程，统一标未核实。</p></div></div><div class="price-type-list">' + typeChips + '</div></section>' +
      '<div class="callout callout-warning mt-20">' + HW.icon("warning") + '<div><strong>不要做的推断：</strong>不要把 ZOL 参考价当“全网最低/常见成交价”；不要把券后价当无门槛价；不要把旗舰店当自营；不要把二手挂牌中位数当成交价；不要用回收估价替代在售价。</div></div>';
  };

  /* ================= Sources ================= */
  let srcState = { search: "", group: "", sort: "default", page: 1, pageSize: 25 };
  function srcFiltered() {
    const tokens = srcState.search.toLowerCase().split(/\s+/).filter(Boolean);
    let arr = HW.sources.items.filter(s => {
      if (srcState.group && s.group !== srcState.group) return false;
      if (!tokens.length) return true;
      const blob = (s.id + " " + s.name + " " + s.type + " " + s.note + " " + s.sheets + " " + s.date + " " + s.group).toLowerCase();
      return tokens.every(t => blob.includes(t));
    });
    if (srcState.sort === "date-desc") arr = arr.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.id.localeCompare(b.id));
    else if (srcState.sort === "name") arr = arr.slice().sort((a, b) => a.name.localeCompare(b.name, "zh-Hans-CN"));
    else if (srcState.sort === "count-desc") arr = arr.slice().sort((a, b) => Number(b.count) - Number(a.count));
    else arr = arr.slice().sort((a, b) => (a.group === "外部来源" ? 0 : 1) - (b.group === "外部来源" ? 0 : 1));
    return arr;
  }
  HW.renderSources = function () {
    HW.setNav("sources");
    const meta = HW.sources.meta;
    const view = document.getElementById("view");
    view.innerHTML = '' +
      '<div class="sub-hero"><div><div class="eyebrow">SOURCES · CLICK TO VERIFY</div><h1>数据来源</h1><p class="lead">' + meta.total + ' 条来源：' + meta.zol + ' 个 ZOL 逐型号公开产品页 + ' + meta.external + ' 个外部媒体/搜索/百科/二手聚合来源。每个来源都有 URL、日期、引用次数与使用边界；点击链接可回到原始页面复核。外部来源可快筛，ZOL 来源可按型号或 Sheet 搜索。</p><div class="head-metrics"><span class="badge tone-gray">全部 ' + meta.total + '</span><span class="badge tone-teal">ZOL ' + meta.zol + '</span><span class="badge tone-yellow">外部 ' + meta.external + '</span><span class="badge tone-blue">逐行可追溯</span></div></div></div>' +
      '<form id="source-filter" class="filter-panel" autocomplete="off" aria-label="筛选来源"><div class="filter-grid">' +
        '<div class="field span-2"><label for="s-q">搜索来源ID、标题、URL、说明</label><div class="input-wrap">' + HW.icon("search") + '<input id="s-q" name="q" type="search" placeholder="例如：SMZDM、BILI、9800X3D、ZOL-2113342" value="' + HW.esc(srcState.search) + '"></div></div>' +
        '<div class="field"><label for="s-group">来源分组</label><select id="s-group" name="group"><option value="">全部分组</option><option value="外部来源"' + (srcState.group === "外部来源" ? " selected" : "") + '>外部来源（' + meta.external + '）</option><option value="ZOL逐型号"' + (srcState.group === "ZOL逐型号" ? " selected" : "") + '>ZOL逐型号（' + meta.zol + '）</option></select></div>' +
        '<div class="field"><label for="s-sort">排序</label><select id="s-sort" name="sort">' + [["default", "外部来源优先，其后ZOL"], ["date-desc", "日期新 → 旧"], ["name", "标题 A → Z"], ["count-desc", "引用次数多 → 少"]].map(p => '<option value="' + p[0] + '"' + (srcState.sort === p[0] ? " selected" : "") + '>' + p[1] + '</option>').join("") + '</select></div>' +
      '</div><div class="filter-bottom"><div class="filter-hint">部分站点对爬虫会显示验证页；链接为浏览器可访问的桌面页面。ZOL 的参考价更新日未注明。</div><div class="filter-buttons"><button type="button" class="btn btn-ghost btn-sm" data-action="src-reset">' + HW.icon("reset", "icon-sm") + '重置</button></div></div></form>' +
      '<div id="source-results" aria-live="polite"></div>';
    const form = document.getElementById("source-filter"), results = document.getElementById("source-results");
    function syncSrc() {
      const f = form.elements; srcState.search = f.q.value.trim(); srcState.group = f.group.value; srcState.sort = f.sort.value; srcState.page = 1; renderSrcResults();
    }
    form.addEventListener("input", HW.debounce(syncSrc, 160));
    form.addEventListener("change", e => { if (e.target.matches("select")) syncSrc(); });
    form.addEventListener("submit", e => e.preventDefault());
    form.addEventListener("click", e => {
      if (!e.target.closest('[data-action="src-reset"]')) return;
      srcState = { search: "", group: "", sort: "default", page: 1, pageSize: 25 };
      form.elements.q.value = ""; form.elements.group.value = ""; form.elements.sort.value = "default"; renderSrcResults();
    });
    results.addEventListener("click", e => {
      const btn = e.target.closest("[data-spage]");
      if (!btn) return;
      const n = Number(btn.getAttribute("data-spage"));
      if (n && n !== srcState.page) { srcState.page = n; renderSrcResults(); results.scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
    function renderSrcResults() {
      const arr = srcFiltered();
      const totalPages = Math.max(1, Math.ceil(arr.length / srcState.pageSize));
      if (srcState.page > totalPages) srcState.page = totalPages;
      const pageItems = arr.slice((srcState.page - 1) * srcState.pageSize, srcState.page * srcState.pageSize);
      const rows = pageItems.map(s => '<tr class="' + (s.group === "外部来源" ? "external" : "") + '"><td><span class="source-id">' + HW.esc(s.id) + '</span></td><td class="source-name">' + HW.esc(s.name) + '</td><td class="source-type">' + HW.esc(s.type) + '</td><td class="source-date">' + HW.esc(s.date) + '</td><td class="source-count">' + HW.esc(s.count) + '</td><td>' + HW.esc(s.sheets) + '</td><td class="source-url">' + safeLink(s.url, "打开来源 &nbsp;") + '</td><td class="source-note">' + HW.esc(s.note) + '</td></tr>').join("");
      results.innerHTML = '<div class="results-bar"><div class="results-main"><span class="results-title">' + arr.length + ' 条来源匹配</span><span class="results-sub">第 ' + srcState.page + ' / ' + totalPages + ' 页 · 每页 ' + srcState.pageSize + ' 条</span></div></div>' +
        (arr.length ? '<div class="table-wrap"><table class="data-table source-table"><thead><tr><th>来源ID</th><th>来源名称 / 标题</th><th>类型</th><th>发布 / 更新</th><th>引用</th><th>用于 Sheet</th><th>URL</th><th>说明 / 局限</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + pagerHtml(totalPages, srcState.page, "spage") : '<div class="empty-state"><div class="empty-icon">' + HW.icon("database", "icon-xl") + '</div><h3>没有匹配的来源</h3><p>试试搜索来源 ID、媒体名、型号或清除筛选。</p></div>');
    }
    renderSrcResults();
  };

  /* ================= Audit ================= */
  HW.renderAudit = function () {
    HW.setNav("audit");
    const a = HW.audit, unf = a.unknownFields || [];
    const checks = a.checks.map(c => '<div class="audit-check"><div class="check-label">' + HW.icon("check", "icon-sm") + HW.esc(c.label) + '</div><div class="check-result">' + HW.esc(c.result) + '</div><span class="check-status">' + HW.esc(c.status) + '</span></div>').join("");
    const fixes = a.fixes.map((f, i) => '<article class="fix-card"><div class="fix-head"><span class="fix-num">' + String(i + 1).padStart(2, "0") + '</span><h3>' + HW.esc(f.title) + '</h3></div><p>' + HW.esc(f.text) + '</p></article>').join("");
    const topUnknown = unf.slice(0, 12).map(u => '<div class="unknown-item"><div><strong>' + HW.esc(u.field) + '</strong><div class="unknown-meta">' + HW.esc(u.category) + ' · 共 ' + u.total + ' 款</div></div><div class="unknown-bar"><i style="width:' + Math.round(u.missing / u.total * 100) + '%"></i></div><div class="unknown-count">' + u.missing + ' 未核实</div></div>').join("");
    const limits = a.limitations.map(t => '<li>' + HW.esc(t) + '</li>').join("");
    document.getElementById("view").innerHTML = '' +
      '<section class="audit-hero"><div><div class="eyebrow">AUDIT · THIRD PASS</div><h1>第三轮扩容复核记录</h1><p class="lead">' + HW.esc(a.summary.text) + ' 审计对象为工作簿与网页数据源；当前版本生成于 ' + HW.esc(HW.meta.generatedAt) + '。这不是“全字段无缺失”的声明：公开源没有提供的值，仍然以“未核实”保留。</p></div><div class="audit-status"><span class="status-icon">' + HW.icon("shield", "icon-lg") + '</span><span>' + HW.esc(a.summary.status) + '<small>审计日期 ' + HW.esc(a.summary.date) + '</small></span></div></section>' +
      '<div class="callout callout-success mb-20">' + HW.icon("shield") + '<div><strong>结论：</strong>没有发现尚未修正的已知错误。扩充后的型号/报价唯一性、价格数值、日期格式、来源链接、分类页筛选/冻结、新增速查页、列宽行高与关键规格均已复核通过。仍存在“未知”与“样本有限”，但不是伪装成结论的错误。</div></div>' +
      '<section class="panel panel-pad"><div class="panel-head"><div><h2>复核通过的检查项</h2><p>程序化检查 + 人工复核 + 渲染抽查。</p></div><span class="badge tone-green">' + a.checks.length + ' / ' + a.checks.length + ' 通过</span></div><div class="audit-checks">' + checks + '</div></section>' +
      '<section class="section"><div class="section-head"><div><h2>本轮关键修正与升级</h2><p>不是只改显示：数据源脚本、工作簿重建与网页数据模块同步更新。</p></div></div><div class="fix-grid">' + fixes + '</div></section>' +
      '<section class="section panel panel-pad"><div class="panel-head"><div><h2>仍保留的未核实项</h2><p>按“未核实占比”排序的前12个分类×规格字段；共 ' + unf.length + ' 个字段组含未核实单元格（多数为ZOL原始缺项或需要厂商/批次确认的参数）。</p></div><a class="section-link" href="#/catalog/cpu">在分类页查看 ' + HW.icon("arrow", "icon-sm") + '</a></div><div class="unknown-panel"><div class="unknown-list">' + topUnknown + '</div><div><div class="callout callout-info mb-12">' + HW.icon("info") + '<div><strong>为什么保留空白？</strong>内存颗粒批次、SSD主控、电源电容等参数并非所有页面都会给出；与其用猜测填满，不如在购买前向商家确认或查阅官方规格书。</div></div><div class="callout callout-warning">' + HW.icon("warning") + '<div><strong>不要忽略：</strong>本页的“通过”只代表数据与格式审计结论，不代表任何报价仍是最新或最优。价格随附日期与来源类型，采购前必须复核。</div></div></div></div></section>' +
      '<section class="section panel panel-pad"><div class="panel-head"><div><h2>边界与限制</h2><p>透明说明比看似完整更重要。</p></div></div><ul class="limit-list">' + limits + '</ul></section>' +
      '<div class="callout callout-success mt-20">' + HW.icon("info") + '<div><strong>网页实现：</strong>零依赖、纯静态、无后端请求；数据为随页面发布的本地 JS 模块，文件双击即可离线使用。筛选、同品类对比、CSV 导出、来源搜索、装机兼容筛查、Ctrl+K 全局搜索和筛选链接复制均在浏览器内完成。</div></div>';
  };
})();
