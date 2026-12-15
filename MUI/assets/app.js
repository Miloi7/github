/* ==========================================================================
 * MUI 示例浏览器 - 主逻辑
 * 纯原生 JS，无任何外部依赖。
 * ========================================================================== */
(function () {
  'use strict';

  var DATA = window.MUI_SHOWCASE || { groups: [], examples: [], architecture: {} };
  var EX = DATA.examples.slice();
  var GR = DATA.groups.slice();
  var ARCH = DATA.architecture || {};

  var exById = {};
  EX.forEach(function (x) { exById[x.id] = x; });
  var groupById = {};
  GR.forEach(function (g) { groupById[g.id] = g; });

  var MODES = {
    h5:   { name: 'H5 可直接预览', cls: 'ok',   tip: '纯 CSS / 核心 JS 组件，浏览器里的效果与 App 内基本一致。' },
    mix:  { name: '部分功能需 App', cls: 'warn', tip: '界面可以正常预览；相册、支付、原生选择器等功能只在 5+ App 运行环境中生效。' },
    plus: { name: '仅 5+ App 运行', cls: 'dang', tip: '该示例依赖 5+ 多 webview / nativeObj 等原生架构，在普通浏览器中预览会不完整，建议直接阅读源码。' }
  };

  var DEVICES = [
    { k: '375x667', n: 'iPhone 8',  w: 375, h: 667 },
    { k: '320x568', n: 'iPhone SE', w: 320, h: 568 },
    { k: '390x844', n: 'iPhone 14', w: 390, h: 844 },
    { k: '360x640', n: 'Android',   w: 360, h: 640 },
    { k: 'fill',    n: '自适应',     w: 0,   h: 0 }
  ];

  /* --------------------- 浏览器实测结果（自动生成） --------------------- */
  var RUN = window.MUI_RUNREPORT || {};
  var RUNSTATUS = {
    ok:    { name: '实测正常',    cls: 'ok',   short: '正常' },
    dep:   { name: '缺依赖文件',  cls: 'dang', short: '缺依赖' },
    ext:   { name: '依赖外网资源', cls: 'warn', short: '外网' },
    blank: { name: '页面内容为空', cls: 'warn', short: '空白' },
    error: { name: '脚本报错',    cls: 'dang', short: '报错' }
  };

  function runOf(x) { return RUN[x.file] || null; }
  function dotCls(x) {
    var r = runOf(x);
    return r ? RUNSTATUS[r.status].cls : MODES[x.mode].cls;
  }
  function runBadge(x, extra) {
    var r = runOf(x);
    if (!r) return '';
    var s = RUNSTATUS[r.status];
    return '<span class="badge ' + (extra || 'sm') + ' ' + s.cls + '">' + s.name + '</span>';
  }

  /* 单个页面特有的原因，人工补充（自动检测只能报“缺什么/画不出来”，说不出“为什么”） */
  var SPECIAL_NOTE = {
    'echarts.html': '脚本没加载到，页面里又正好有一个 <a id="echarts">，于是 window.echarts 被浏览器解析成那个链接元素，echarts.init 直接抛 TypeError —— 三块图表全部画不出来。',
    'clouddb_wilddog.html': '野狗云数据库的 SDK 由外网 CDN 提供；拿不到这个脚本时，<head> 里的解析会卡住，整页就一直是白的。',
    'best-practices/list-to-detail/detail.html': '这是「列表 → 详情」范式里的详情子页，要靠列表页带参数打开；单独访问没有任何内容可显示，属于预期行为。'
  };

  function diagLines(ex) {
    var r = runOf(ex), out = [];
    if (!r) return out;
    if (r.status === 'dep') {
      out.push('引用了不存在的文件：' + r.missing.join('、'));
      Object.keys(r.suggests || {}).forEach(function (k) {
        out.push('项目里其实已有 ' + r.suggests[k] + '（同一份库），把引用路径改成它即可修复。');
      });
    }
    if (r.status === 'ext') {
      out.push('依赖外网脚本：' + (r.external || []).join('、'));
    } else if (r.external && r.external.length) {
      out.push('另外还依赖外网资源：' + r.external.join('、') + '，断网时可能整页空白。');
    }
    if (r.status === 'blank') {
      out.push('实测几乎没有可见内容（元素 ' + r.nodes + ' 个、图片 ' + r.imgOk + ' 张、画布 ' + r.canvas + ' 个）。');
    }
    if (r.errors && r.errors.length) {
      out.push('控制台报错：' + r.errors[0]);
    }
    if (SPECIAL_NOTE[ex.file]) out.push(SPECIAL_NOTE[ex.file]);
    if ((r.status === 'blank' || r.status === 'ext') && r.plusCalls > 0) {
      out.push('页面里另有 ' + r.plusCalls + ' 处 plus.* 调用，浏览器中会被跳过。');
    }
    return out;
  }

  function diagBar(ex) {
    var r = runOf(ex), cls = 'warn', title = '', body = [];
    if (r && r.status !== 'ok') {
      var s = RUNSTATUS[r.status];
      cls = s.cls;
      title = s.name;
      body = diagLines(ex);
    } else if (ex.mode !== 'h5') {
      cls = ex.mode === 'plus' ? 'dang' : 'warn';
      title = MODES[ex.mode].name;
      body = [MODES[ex.mode].tip];
    } else {
      return '';
    }
    return '<div class="pane-warn ' + cls + '"><b>' + E(title) + '</b>' +
      body.map(function (t) { return '<span class="pw-line">' + E(t) + '</span>'; }).join('') + '</div>';
  }

  var LS = 'mui-showcase:v1';
  var state = {
    view: 'index', id: null, tab: 'preview', device: '375x667',
    theme: 'dark', wrap: false, font: 13, info: true, q: '',
    openGroups: {}, split: 45, idxOpen: {}
  };

  /* ------------------------------ 工具 ------------------------------ */
  function E(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }

  var toastTimer = null;
  function toast(msg, kind) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast show ' + (kind || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 2000);
  }

  function save() {
    try {
      localStorage.setItem(LS, JSON.stringify({
        view: state.view, id: state.id, tab: state.tab, device: state.device,
        theme: state.theme, wrap: state.wrap, font: state.font, info: state.info,
        openGroups: state.openGroups, split: state.split, idxOpen: state.idxOpen
      }));
    } catch (e) {}
  }
  function load() {
    try {
      var raw = localStorage.getItem(LS);
      if (!raw) return;
      var o = JSON.parse(raw);
      Object.keys(o).forEach(function (k) { if (o[k] !== undefined) state[k] = o[k]; });
    } catch (e) {}
  }

  function orderedGroups() {
    return GR;
  }
  function examplesOf(gid) {
    return EX.filter(function (x) { return x.group === gid; });
  }
  function matches(x, q) {
    if (!q) return true;
    q = q.toLowerCase();
    var g = groupById[x.group];
    return (x.title + ' ' + x.id + ' ' + x.file + ' ' + x.sum + ' ' + (g ? g.name : '')).toLowerCase().indexOf(q) >= 0;
  }

  function fmtBytes(n) {
    if (n < 1024) return n + ' B';
    return (n / 1024).toFixed(1) + ' KB';
  }
  function langOf(file) {
    if (/\.css$/i.test(file)) return 'css';
    if (/\.js$/i.test(file)) return 'js';
    return 'html';
  }
  function moduleName(file) {
    var f = file.replace(/^.*\//, '');
    if (/^mui\.(min\.)?(js|css)$/i.test(f)) return 'MUI 核心';
    if (/^mui\.[\w.-]+\.(min\.)?(js|css)$/i.test(f)) return 'MUI 插件';
    if (/^app\.css$/i.test(f)) return 'App 自定义';
    if (/^icons-extra\.css$/i.test(f)) return '扩展图标';
    if (/^feedback\.(css|js)$/i.test(f)) return '页面级资源';
    if (/^(jquery|echarts|beecloud|arttmpl|city\.data|update|95516)/i.test(f)) return '第三方';
    if (/^\d|^city/i.test(f)) return '数据文件';
    if (/client|webviewGroup/i.test(f)) return '多窗口';
    return '页面资源';
  }

  /* --------------------------- 源码分析 --------------------------- */
  var analyzeCache = {};
  function analyze(src) {
    var cssDeps = [], jsDeps = [], seen = {};
    var m, reLink = /<link[^>]+href=["']([^"']+)["']/gi;
    while ((m = reLink.exec(src))) { if (!seen['c' + m[1]]) { seen['c' + m[1]] = 1; cssDeps.push(m[1]); } }
    var reScript = /<script[^>]+src=["']([^"']+)["']/gi;
    while ((m = reScript.exec(src))) { if (!seen['j' + m[1]]) { seen['j' + m[1]] = 1; jsDeps.push(m[1]); } }

    var classes = {}, reCls = /\bmui-[A-Za-z0-9_-]+/g;
    while ((m = reCls.exec(src))) { classes[m[0]] = (classes[m[0]] || 0) + 1; }

    var apis = {}, reApi = /\bmui\.([A-Za-z_$][\w$]*)/g;
    while ((m = reApi.exec(src))) { var k = 'mui.' + m[1]; apis[k] = (apis[k] || 0) + 1; }

    var plusApis = {}, rePlus = /\bplus\.([A-Za-z_$][\w$]*)(?:\.([A-Za-z_$][\w$]*))?/g;
    while ((m = rePlus.exec(src))) {
      var k2 = 'plus.' + m[1] + (m[2] ? '.' + m[2] : '');
      plusApis[k2] = (plusApis[k2] || 0) + 1;
    }

    function sortObj(o) {
      return Object.keys(o).map(function (k) { return { k: k, n: o[k] }; })
        .sort(function (a, b) { return b.n - a.n || (a.k < b.k ? -1 : 1); });
    }

    return {
      cssDeps: cssDeps, jsDeps: jsDeps,
      classes: sortObj(classes), apis: sortObj(apis), plusApis: sortObj(plusApis),
      lines: src.split('\n').length,
      bytes: new Blob([src]).size,
      hasStyle: /<style[\s>]/i.test(src),
      hasScript: /<script[\s>]/i.test(src) && /<script(?![^>]*src=)[^>]*>/i.test(src),
      hasPlus: /\bplus\./.test(src),
      hasForm: /<(form|input|select|textarea|button)\b/i.test(src),
      hasList: /mui-table-view|mui-media|mui-grid-view/i.test(src),
      hasSlider: /mui-slider/i.test(src)
    };
  }

  var sourceCache = {};
  /* file:// 下浏览器禁止 fetch 读取本地文件，改用打包好的离线副本 */
  var sourceMode = (location.protocol === 'file:') ? 'snapshot' : 'live';

  function loadSource(file) {
    if (sourceCache[file] != null) return Promise.resolve(sourceCache[file]);
    var emb = (window.MUI_SOURCES || {})[file];
    if (sourceMode === 'snapshot' && emb != null) {
      sourceCache[file] = emb;
      return Promise.resolve(emb);
    }
    return fetch('../' + file, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) {
      sourceCache[file] = t;
      return t;
    }).catch(function () {
      sourceMode = 'snapshot';
      if (emb != null) { sourceCache[file] = emb; return emb; }
      throw new Error('无法读取源码');
    });
  }

  /* ------------------------------ 侧边栏 ------------------------------ */
  function renderSidebar() {
    var q = state.q.trim();
    var visible = EX.filter(function (x) { return matches(x, q); });
    var visIds = {};
    visible.forEach(function (x) { visIds[x.id] = 1; });

    var html = [];
    html.push('<button class="nav-home' + (state.view === 'overview' ? ' active' : '') + '" data-home="1">' +
      '<span class="nh-ico">◧</span><span class="nh-txt">框架总览</span><span class="nh-sub">分层 · 覆盖对照 · 实测</span></button>');
    html.push('<button class="nav-home' + (state.view === 'index' ? ' active' : '') + '" data-index="1">' +
      '<span class="nh-ico">☰</span><span class="nh-txt">组件总览</span><span class="nh-sub">Hello MUI 目录 · 按组件分组</span></button>');

    var totalHit = 0;
    orderedGroups().forEach(function (g) {
      var items = examplesOf(g.id).filter(function (x) { return visIds[x.id]; });
      if (!items.length) return;
      totalHit += items.length;
      var open = q ? true : !!state.openGroups[g.id];
      var active = state.id && exById[state.id] && exById[state.id].group === g.id;
      var head = '<button class="grp-head' + (open ? ' open' : '') + (active ? ' has-active' : '') + '" data-grp="' + g.id + '">' +
        '<span class="gh-ico">' + g.icon + '</span>' +
        '<span class="gh-name">' + E(g.name) + '</span>' +
        '<span class="gh-count">' + items.length + '</span>' +
        '<span class="gh-caret">›</span></button>';
      var list = '<div class="grp-items' + (open ? '' : ' collapsed') + '">';
      items.forEach(function (x) {
        var sel = state.id === x.id;
        list += '<button class="ex-item' + (sel ? ' active' : '') + '" data-id="' + x.id + '" title="' + E(x.sum) + '">' +
          '<span class="ei-dot ' + dotCls(x) + '"></span>' +
          '<span class="ei-name">' + E(x.title) + '</span>' +
          (x.mode === 'h5' ? '' : '<span class="ei-flag">' + (x.mode === 'plus' ? 'App' : '混合') + '</span>') +
          '</button>';
      });
      list += '</div>';
      html.push('<section class="grp' + (active ? ' active' : '') + '">' + head + list + '</section>');
    });

    if (!totalHit) {
      html.push('<div class="nav-empty">没有匹配「' + E(q) + '」的示例<br><span>试试搜索「按钮」「列表」「picker」</span></div>');
    }
    $('#nav').innerHTML = html.join('');
    $('#navCount').textContent = (q ? totalHit + ' / ' : '') + EX.length;
  }

  /* ------------------------------ 总览页 ------------------------------ */
  function renderOverview() {
    var counts = {};
    EX.forEach(function (x) { counts[x.mode] = (counts[x.mode] || 0) + 1; });
    var runCounts = { ok: 0, dep: 0, ext: 0, blank: 0, error: 0 };
    EX.forEach(function (x) { var r = runOf(x); if (r) runCounts[r.status] = (runCounts[r.status] || 0) + 1; });
    var badList = EX.filter(function (x) { var r = runOf(x); return r && r.status !== 'ok'; });

    var h = [];
    h.push('<div class="ov">');

    /* Hero */
    h.push('<header class="ov-hero">');
    h.push('<div class="ov-hero-main">');
    h.push('<div class="ov-eyebrow">MUI · DCloud HTML5 移动端框架</div>');
    h.push('<h1>MUI 示例浏览器</h1>');
    h.push('<p class="ov-lead">把 examples 目录里的 <b>' + EX.length + '</b> 个官方示例，按框架结构重新梳理成 <b>' + GR.length + '</b> 个分类。' +
      '左边选组件，右边看效果和源码，每一段代码都能落到具体组件上。</p>');
    h.push('<div class="ov-pills">' +
      '<span class="pill"><i>' + EX.length + '</i>示例页面</span>' +
      '<span class="pill"><i>' + GR.length + '</i>组件分类</span>' +
      '<span class="pill ok"><i>' + runCounts.ok + '</i>浏览器实测正常</span>' +
      '<span class="pill bad"><i>' + badList.length + '</i>跑不全</span>' +
      '</div>');
    h.push('</div>');
    h.push('<div class="ov-hero-side">');
    h.push('<div class="hero-card"><span class="hc-k">样式文件</span><b>13</b><span class="hc-d">css/ 目录</span></div>');
    h.push('<div class="hero-card"><span class="hc-k">脚本文件</span><b>25+</b><span class="hc-d">js/ 目录</span></div>');
    h.push('</div>');
    h.push('</header>');

    /* 框架分层 */
    h.push('<section class="ov-sec"><div class="sec-head"><h2>框架分层</h2>' +
      '<p>MUI 由「样式层 → 核心 JS → 插件 → 5+ 原生能力」四段组成，示例全部落在这一套结构上。</p></div>');
    h.push('<div class="ov-intro">' + E(ARCH.intro || '') + '</div>');
    h.push('<div class="layer-grid">');
    (ARCH.layers || []).forEach(function (L, i) {
      h.push('<article class="layer-card">');
      h.push('<div class="lc-top"><span class="lc-idx">' + (i + 1) + '</span><h3>' + E(L.name) + '</h3></div>');
      h.push('<div class="lc-role">' + E(L.role) + '</div>');
      h.push('<ul class="lc-points">' + (L.points || []).map(function (p) { return '<li>' + E(p) + '</li>'; }).join('') + '</ul>');
      h.push('<div class="lc-files">' + (L.files || []).map(function (f) { return '<code>' + E(f) + '</code>'; }).join('') + '</div>');
      h.push('</article>');
    });
    h.push('</div></section>');

    /* 官方文档覆盖对照 */
    var off = ARCH.official;
    if (off && off.items) {
      var cnt = { ok: 0, partial: 0, missing: 0 };
      off.items.forEach(function (it) { cnt[it.state] = (cnt[it.state] || 0) + 1; });
      var STATE = {
        ok: { mark: '✓' },
        partial: { mark: '◐' },
        missing: { mark: '✕' }
      };
      h.push('<section class="ov-sec"><div class="sec-head"><h2>官方文档覆盖对照</h2>' +
        '<p>' + E(off.note || '') + ' 共 ' + off.items.length + ' 项：<b>' + cnt.ok + '</b> 项有独立示例、<b>' +
        cnt.partial + '</b> 项只是间接覆盖、<b>' + cnt.missing + '</b> 项完全没有。</p></div>');
      h.push('<div class="cov-grid">');
      off.items.forEach(function (it) {
        var st = STATE[it.state] || STATE.ok;
        h.push('<div class="cov-item ' + it.state + '">' +
          '<span class="cov-mark">' + st.mark + '</span>' +
          '<div class="cov-body"><b>' + E(it.name) + '</b>' +
          '<span class="cov-files">' + (it.ids && it.ids.length ? it.ids.map(function (id) {
            var x = exById[id];
            return x ? '<button class="cov-link" data-open="' + id + '">' + E(x.title) + '</button>' : '';
          }).join('') : '<i>本套没有对应示例</i>') + '</span></div>' +
          '</div>');
      });
      h.push('</div>');
      if (off.gaps && off.gaps.length) {
        h.push('<div class="cov-gaps"><h4>本套 examples 里缺的知识点</h4><ul>' +
          off.gaps.map(function (g) {
            return '<li><b>' + E(g.name) + '</b>' + E(g.note) + '</li>';
          }).join('') + '</ul></div>');
      }
      h.push('</section>');
    }

    /* 目录结构 + 最小模板 */
    h.push('<section class="ov-sec two-col">');
    h.push('<div class="col"><div class="sec-head"><h2>目录结构</h2><p>项目根目录下的关键文件。</p></div>');
    h.push('<div class="tree">');
    (ARCH.structure || []).forEach(function (s) {
      h.push('<div class="tree-row"><code class="tr-path">' + E(s.path) + '</code><span class="tr-desc">' + E(s.desc) + '</span></div>');
    });
    h.push('</div>');
    h.push('<div class="sec-head mt"><h2>三种运行模式</h2><p>每张示例卡片上的标签含义。</p></div>');
    h.push('<div class="mode-list">');
    (ARCH.modes || []).forEach(function (m) {
      var meta = MODES[m.key];
      h.push('<div class="mode-row"><span class="badge ' + meta.cls + '">' + E(m.name) + '</span><span class="mr-desc">' + E(m.desc) + '</span></div>');
    });
    h.push('</div></div>');

    h.push('<div class="col"><div class="sec-head"><h2>一个最小页面</h2><p>上面所有示例的基础骨架，复制即可开始。</p></div>');
    var qs = (ARCH.quickstart || []).join('\n');
    var hl = window.MuiHighlight.render(qs, 'html');
    h.push('<div class="mini-code">' + hl.html + '</div>');
    h.push('<button class="btn ghost" data-copy-quick="1">复制模板</button>');
    h.push('</div>');
    h.push('</section>');

    /* 分类速览 */
    h.push('<section class="ov-sec"><div class="sec-head"><h2>组件分类</h2><p>点击分类直接跳到该类示例。</p></div>');
    h.push('<div class="cat-grid">');
    GR.forEach(function (g) {
      var items = examplesOf(g.id);
      h.push('<button class="cat-card" data-goto-grp="' + g.id + '">');
      h.push('<div class="cc-top"><span class="cc-ico">' + g.icon + '</span><span class="cc-count">' + items.length + '</span></div>');
      h.push('<div class="cc-name">' + E(g.name) + '</div>');
      h.push('<div class="cc-desc">' + E(g.desc) + '</div>');
      h.push('<div class="cc-files">' + items.slice(0, 3).map(function (x) { return '<span>' + E(x.title) + '</span>'; }).join('') +
        (items.length > 3 ? '<span class="more">+' + (items.length - 3) + '</span>' : '') + '</div>');
      h.push('</button>');
    });
    h.push('</div></section>');

    /* 实测跑不全的页面 —— 直接回答「为什么有的运行不了」 */
    if (badList.length) {
      h.push('<section class="ov-sec"><div class="sec-head"><h2>这几页在浏览器里跑不全</h2>' +
        '<p>用 headless Chrome 把 94 个示例逐页打开实测的结果，不是按文件名猜的。' +
        '其余 ' + runCounts.ok + ' 个都能正常渲染。</p></div>');
      h.push('<div class="issue-list">');
      badList.forEach(function (x) {
        var r = runOf(x), s = RUNSTATUS[r.status];
        h.push('<div class="issue" role="button" tabindex="0" data-open="' + x.id + '">');
        h.push('<div class="is-top"><span class="badge sm ' + s.cls + '">' + s.name + '</span>' +
          '<b>' + E(x.title) + '</b><code>' + E(x.file) + '</code></div>');
        h.push('<ul class="is-reasons">' + diagLines(x).map(function (t) { return '<li>' + E(t) + '</li>'; }).join('') + '</ul>');
        h.push('</div>');
      });
      h.push('</div></section>');
    }

    /* 全部示例表 */
    h.push('<section class="ov-sec"><div class="sec-head"><h2>全部示例</h2><p>共 ' + EX.length + ' 个页面，按分类排列。</p></div>');
    h.push('<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      '<th style="width:110px">分类</th><th style="width:190px">名称</th><th>说明</th>' +
      '<th style="width:150px">文件</th><th style="width:120px">浏览器实测</th></tr></thead><tbody>');
    GR.forEach(function (g) {
      examplesOf(g.id).forEach(function (x) {
        h.push('<tr data-open="' + x.id + '">' +
          '<td><span class="td-grp">' + g.icon + ' ' + E(g.name) + '</span></td>' +
          '<td class="td-name">' + E(x.title) + '</td>' +
          '<td class="td-sum">' + E(x.sum) + '</td>' +
          '<td><code class="td-file">' + E(x.file) + '</code></td>' +
          '<td>' + runBadge(x, 'sm') + '</td>' +
          '</tr>');
      });
    });
    h.push('</tbody></table></div></section>');

    h.push('</div>');
    $('#stage').innerHTML = h.join('');
    $('#stage').scrollTop = 0;
  }

  /* ---------------------- 组件总览（Hello MUI 官方目录样式） ---------------------- */
  function helloGroups() {
    var hi = window.MUI_SHOWCASE.helloIndex || { groups: [] };
    return hi.groups || [];
  }

  function renderIndex() {
    var q = state.q.trim().toLowerCase();
    var all = helloGroups();
    var shown = 0;
    var h = [];

    h.push('<div class="ix">');
    h.push('<header class="ix-head">');
    h.push('<div class="ix-headmain"><div class="ix-eyebrow">HELLO MUI · 官方示例目录</div>' +
      '<h1>组件总览</h1>' +
      '<p class="ix-lead">按原版「Hello mui」目录的 <b>' + all.length + '</b> 个分组整理全部示例：' +
      '只有一个示例的分组点一下直接进入，其余分组点开后选子项。</p></div>');
    h.push('<div class="ix-acts">' +
      '<button class="btn ghost" data-ix="expand">全部展开</button>' +
      '<button class="btn ghost" data-ix="collapse">全部收起</button></div>');
    h.push('</header>');

    h.push('<div class="ix-grid">');
    all.forEach(function (g) {
      var items = g.items.filter(function (it) { return exById[it[0]]; });
      if (q) {
        var gHit = (g.en + ' ' + g.zh + ' ' + g.key).toLowerCase().indexOf(q) >= 0;
        items = items.filter(function (it) {
          var x = exById[it[0]];
          return gHit || (it[1] + ' ' + x.title + ' ' + x.file).toLowerCase().indexOf(q) >= 0;
        });
        if (!items.length) return;
      }
      shown += items.length;

      var label = g.en
        ? '<span class="ix-en">' + E(g.en) + '</span><span class="ix-zh">' + E(g.zh) + '</span>'
        : '<span class="ix-zh solo">' + E(g.zh) + '</span>';

      if (items.length === 1 && !q) {
        var only = items[0], ox = exById[only[0]];
        h.push('<div class="ix-card single">' +
          '<button class="ix-row" data-open="' + only[0] + '" title="' + E(ox.file) + ' · 点击直接打开">' +
          '<span class="ix-label">' + label + '</span>' +
          '<span class="ix-meta"><span class="ei-dot ' + dotCls(ox) + '"></span>' +
          '<span class="ix-chev">›</span></span></button></div>');
        return;
      }

      var bad = items.some(function (it) {
        var r = runOf(exById[it[0]]);
        return r && r.status !== 'ok';
      });
      var open = q ? true : !!state.idxOpen[g.key];
      var inner = items.map(function (it) {
        var x = exById[it[0]];
        return '<button class="ix-item" data-open="' + it[0] + '" title="' + E(x.title + ' · ' + x.file) + '">' +
          '<span class="ei-dot ' + dotCls(x) + '"></span>' +
          '<span class="ix-iname">' + E(it[1]) + '</span>' +
          '<code class="ix-file">' + E(x.file.replace(/^.*\//, '')) + '</code>' +
          '</button>';
      }).join('');

      h.push('<div class="ix-card ix-grp' + (open ? ' open' : '') + '" data-ix-grp="' + g.key + '">' +
        '<button class="ix-row" data-ix-toggle="' + g.key + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        '<span class="ix-label">' + label + '</span>' +
        '<span class="ix-meta">' +
        (bad ? '<span class="ix-warn" title="组内有跑不全的示例">!</span>' : '') +
        '<span class="ix-num">' + items.length + '</span><span class="ix-chev">›</span></span></button>' +
        '<div class="ix-items"><div class="ix-inner">' + inner + '</div></div>' +
        '</div>');
    });
    h.push('</div>');
    if (q && !shown) {
      h.push('<div class="ix-empty">没有匹配「' + E(state.q.trim()) + '」的示例<br><span>试试搜索 button / 列表 / picker</span></div>');
    }
    h.push('<footer class="ix-foot">分组与子项命名沿用 Hello MUI 官方目录；' +
      '<span class="ei-dot ok"></span> 实测正常，<span class="ei-dot dang"></span> 跑不全。' +
      '原版目录之后新增的示例已归入对应分组或「更多」。</footer>');
    h.push('</div>');
    $('#stage').innerHTML = h.join('');
    $('#stage').scrollTop = 0;
  }

  /* ------------------------------ 详情页 ------------------------------ */
  function renderDetail() {
    var ex = exById[state.id];
    if (!ex) { go('#/'); return; }
    var g = groupById[ex.group];
    var idx = EX.indexOf(ex);

    var tabBtns = [
      { k: 'preview', n: '预览' },
      { k: 'code', n: '源码' },
      { k: 'split', n: '分屏' }
    ].map(function (t) {
      return '<button class="seg-btn' + (state.tab === t.k ? ' active' : '') + '" data-tab="' + t.k + '">' + t.n + '</button>';
    }).join('');

    var h = [];
    h.push('<div class="dt">');

    /* 头部 */
    h.push('<div class="dt-head">');
    h.push('<div class="dt-titlewrap">');
    h.push('<div class="dt-crumb"><button data-home="1">总览</button><span>›</span><button data-goto-grp="' + g.id + '">' + E(g.name) + '</button></div>');
    h.push('<h1>' + E(ex.title) + '</h1>');
    h.push('<div class="dt-meta"><code>' + E(ex.file) + '</code>' +
      runBadge(ex, 'sm') +
      '<span class="badge sm">' + MODES[ex.mode].name + '</span>' +
      '<span id="dtStat" class="dt-stat">读取中…</span></div>');
    h.push('<p class="dt-sum">' + E(ex.sum) + '</p>');
    h.push('</div>');
    h.push('<div class="dt-tools">');
    h.push('<div class="seg">' + tabBtns + '</div>');
    h.push('<div class="toolrow">');
    h.push('<button class="btn ghost icon" data-nav="prev" title="上一个（←）">‹</button>');
    h.push('<button class="btn ghost icon" data-nav="next" title="下一个（→）">›</button>');
    h.push('<button class="btn ghost' + (state.info ? ' on' : '') + '" data-toggle-info="1" title="说明面板">说明</button>');
    h.push('<button class="btn ghost" data-open-new="1" title="新窗口打开">新窗口</button>');
    h.push('</div>');
    h.push('</div>');
    h.push('</div>');

    /* 主体 */
    h.push('<div class="dt-body' + (state.info ? ' with-info' : '') + ' split" data-mode="' + state.tab + '">');

    /* 预览区 */
    h.push('<section class="pane pane-preview" data-pane="preview">');
    h.push('<div class="pane-bar">');
    h.push('<div class="pb-left"><span class="pb-dot r"></span><span class="pb-dot y"></span><span class="pb-dot g"></span>' +
      '<span class="pb-url">/examples/' + E(ex.file) + '</span></div>');
    h.push('<div class="pb-right">');
    h.push('<select id="deviceSel" class="sel">' + DEVICES.map(function (d) {
      return '<option value="' + d.k + '"' + (state.device === d.k ? ' selected' : '') + '>' + d.n + (d.w ? ' · ' + d.w + '×' + d.h : ' · 自适应') + '</option>';
    }).join('') + '</select>');
    h.push('<button class="btn mini" data-reload="1">刷新</button>');
    h.push('<button class="btn mini" data-fs="1">全屏</button>');
    h.push('</div></div>');

    h.push(diagBar(ex));
    h.push('<div class="stage-wrap" id="stageWrap"><div class="stage-frame" id="stageFrame" data-fw="' +
      (deviceOf().w || '') + '" data-fh="' + (deviceOf().h || '') + '">' +
      '<iframe id="previewFrame" src="../' + E(ex.file) + '" title="预览"></iframe>' +
      '</div></div>');
    h.push('</section>');

    /* 源码区 */
    h.push('<section class="pane pane-code" data-pane="code">');
    h.push('<div class="pane-bar code-bar">');
    h.push('<div class="pb-left"><span class="lang-tag">HTML</span>' +
      '<span class="src-mode ' + sourceMode + '" title="' +
      (sourceMode === 'live' ? '通过 HTTP 实时读取示例源码，改完即刷新即见' : '读取 assets/sources.js 里的离线快照，改完示例需重新生成') + '">' +
      (sourceMode === 'live' ? '实时' : '快照') + '</span>' +
      '<input id="codeFind" class="find" placeholder="在源码中查找…" spellcheck="false">' +
      '<span id="findCount" class="find-count"></span></div>');
    h.push('<div class="pb-right">');
    h.push('<button class="btn mini' + (state.wrap ? ' on' : '') + '" data-wrap="1">换行</button>');
    h.push('<button class="btn mini" data-font="dec">A-</button>');
    h.push('<button class="btn mini" data-font="inc">A+</button>');
    h.push('<button class="btn mini" data-copy="1">复制</button>');
    h.push('<button class="btn mini" data-download="1">下载</button>');
    h.push('</div></div>');
    h.push('<div class="jump-bar">' +
      '<button class="jump" data-jump="style">跳至 &lt;style&gt;</button>' +
      '<button class="jump" data-jump="script">跳至 &lt;script&gt;</button>' +
      '<button class="jump" data-jump="body">跳至 &lt;body&gt;</button>' +
      '<span class="jump-tip">点击右侧「关键类名」可自动定位</span></div>');
    h.push('<div class="code-scroll" id="codeScroll"><div class="code-inner" id="codeInner"><div class="code-loading">正在读取源码…</div></div></div>');
    h.push('</section>');

    h.push('<div class="splitter" id="splitter"></div>');

    /* 说明面板 */
    h.push('<aside class="pane-info" id="infoPane"><div class="info-loading">正在分析…</div></aside>');

    h.push('</div></div>');
    $('#stage').innerHTML = h.join('');
    $('#stage').scrollTop = 0;

    applyCodePrefs();
    fitFrames();
    bindSplitter();

    loadSource(ex.file).then(function (src) {
      var a = analyze(src);
      analyzeCache[ex.file] = a;
      var stat = $('#dtStat');
      if (stat) stat.textContent = a.lines + ' 行 · ' + fmtBytes(a.bytes);
      renderCode(src, a);
      renderInfo(ex, a);
      lastSrc = src;
    }).catch(function (err) {
      var ci = $('#codeInner');
      if (ci) ci.innerHTML = '<div class="code-error">读取源码失败：' + E(err.message) +
        '<br>请通过 <code>启动演示.bat</code> 或本地 HTTP 服务打开本页面（浏览器对 file:// 有安全限制）。</div>';
      var ip = $('#infoPane');
      if (ip) ip.innerHTML = '<div class="info-error">无源码，无法分析。</div>';
    });
  }

  var lastSrc = '';

  function deviceOf() {
    for (var i = 0; i < DEVICES.length; i++) if (DEVICES[i].k === state.device) return DEVICES[i];
    return DEVICES[0];
  }

  function renderCode(src, a) {
    var r = window.MuiHighlight.render(src, 'html');
    var inner = $('#codeInner');
    if (!inner) return;
    inner.innerHTML = r.html;
    applyCodePrefs();
  }

  function applyCodePrefs() {
    var sc = $('#codeScroll');
    var frame = $('#stageFrame');
    if (sc) {
      sc.classList.toggle('wrap', state.wrap);
      sc.style.setProperty('--code-font', state.font + 'px');
    }
    $$('[data-wrap]').forEach(function (b) { b.classList.toggle('on', state.wrap); });
  }

  function renderInfo(ex, a) {
    var pane = $('#infoPane');
    if (!pane) return;
    var h = [];
    h.push('<div class="info-head"><h2>看懂这个示例</h2><button class="btn mini" data-toggle-info="1">收起 ×</button></div>');

    h.push('<div class="info-block"><h3>说明</h3><p>' + E(ex.sum) + '</p></div>');

    if (ex.points && ex.points.length) {
      h.push('<div class="info-block"><h3>关键点</h3><ul class="points">' +
        ex.points.map(function (p) { return '<li>' + E(p) + '</li>'; }).join('') + '</ul></div>');
    }

    h.push('<div class="info-block"><h3>运行模式</h3>' +
      '<div class="mode-note ' + MODES[ex.mode].cls + '"><b>' + MODES[ex.mode].name + '</b><p>' + E(MODES[ex.mode].tip) + '</p></div></div>');

    /* 浏览器实测 */
    var rr = runOf(ex);
    if (rr) {
      var rs = RUNSTATUS[rr.status];
      var rlines = diagLines(ex);
      h.push('<div class="info-block"><h3>浏览器实测 <span class="hint">headless Chrome</span></h3>');
      h.push('<div class="mode-note ' + rs.cls + '"><b>' + rs.name + '</b>' +
        (rlines.length
          ? '<ul class="points tight">' + rlines.map(function (t) { return '<li>' + E(t) + '</li>'; }).join('') + '</ul>'
          : '<p>页面渲染正常，控制台没有报错。</p>') +
        '</div>');
      h.push('<div class="stats mt8">' +
        '<div class="stat"><b>' + rr.nodes + '</b><span>元素</span></div>' +
        '<div class="stat"><b>' + rr.imgOk + '</b><span>图片</span></div>' +
        '<div class="stat"><b>' + rr.canvas + '</b><span>画布</span></div>' +
        '<div class="stat"><b>' + rr.plusCalls + '</b><span>plus 调用</span></div>' +
        '</div>');
      h.push('</div>');
    }

    /* 结构速览 */
    var tags = [];
    if (a.hasList) tags.push('列表/网格');
    if (a.hasSlider) tags.push('轮播');
    if (a.hasForm) tags.push('表单');
    if (a.hasStyle) tags.push('内联样式');
    if (a.hasScript) tags.push('内联脚本');
    if (a.hasPlus) tags.push('5+ API');
    h.push('<div class="info-block"><h3>结构特征</h3><div class="chips">' +
      (tags.length ? tags.map(function (t) { return '<span class="chip static">' + E(t) + '</span>'; }).join('') : '<span class="muted">无</span>') +
      '</div></div>');

    /* 依赖 */
    h.push('<div class="info-block"><h3>依赖资源</h3>');
    if (!a.cssDeps.length && !a.jsDeps.length) {
      h.push('<p class="muted">无外部依赖</p>');
    } else {
      h.push('<div class="dep-list">');
      a.cssDeps.forEach(function (d) {
        h.push('<div class="dep"><span class="dep-ico css">CSS</span><code>' + E(d) + '</code><span class="dep-mod">' + E(moduleName(d)) + '</span></div>');
      });
      a.jsDeps.forEach(function (d) {
        h.push('<div class="dep"><span class="dep-ico js">JS</span><code>' + E(d) + '</code><span class="dep-mod">' + E(moduleName(d)) + '</span></div>');
      });
      h.push('</div>');
    }
    h.push('</div>');

    /* 关键类名 */
    var cls = a.classes.filter(function (c) { return c.k !== 'mui-' && c.k.length > 4; });
    h.push('<div class="info-block"><h3>关键类名 <span class="hint">点击定位</span></h3>');
    h.push('<div class="chips">' + (cls.length ? cls.slice(0, 18).map(function (c) {
      return '<button class="chip' + (c.n > 1 ? ' hot' : '') + '" data-find="' + E(c.k) + '">' + E(c.k) + (c.n > 1 ? '<i>' + c.n + '</i>' : '') + '</button>';
    }).join('') : '<span class="muted">无</span>') + '</div>');
    if (cls.length > 18) h.push('<div class="more-note">另有 ' + (cls.length - 18) + ' 个类名未显示</div>');
    h.push('</div>');

    /* mui API */
    if (a.apis.length) {
      h.push('<div class="info-block"><h3>调用的 mui API</h3><div class="chips">' +
        a.apis.map(function (c) {
          return '<button class="chip api" data-find="' + E(c.k) + '">' + E(c.k) + '</button>';
        }).join('') + '</div></div>');
    }
    if (a.plusApis.length) {
      h.push('<div class="info-block"><h3>调用的 plus API</h3><div class="chips">' +
        a.plusApis.map(function (c) {
          return '<button class="chip plusa" data-find="' + E(c.k) + '">' + E(c.k) + '</button>';
        }).join('') + '</div></div>');
    }

    /* 统计 */
    h.push('<div class="info-block"><h3>统计</h3><div class="stats">' +
      '<div class="stat"><b>' + a.lines + '</b><span>行</span></div>' +
      '<div class="stat"><b>' + fmtBytes(a.bytes) + '</b><span>大小</span></div>' +
      '<div class="stat"><b>' + a.classes.length + '</b><span>mui 类</span></div>' +
      '<div class="stat"><b>' + (a.cssDeps.length + a.jsDeps.length) + '</b><span>依赖</span></div>' +
      '</div></div>');

    pane.innerHTML = h.join('');
  }

  /* --------------------------- 代码交互 --------------------------- */
  function highlightTerm(term, silent) {
    var sc = $('#codeScroll');
    if (!sc) return 0;
    $$('.cl.hit', sc).forEach(function (n) { n.classList.remove('hit'); });
    var hits = [];
    $$('.cl', sc).forEach(function (n) {
      if (n.textContent.indexOf(term) >= 0) hits.push(n);
    });
    hits.forEach(function (n) { n.classList.add('hit'); });
    if (hits.length) {
      hits[0].scrollIntoView({ block: 'center' });
      if (!silent) toast('定位「' + term + '」，共 ' + hits.length + ' 处');
    } else if (!silent) {
      toast('源码中没有找到「' + term + '」', 'warn');
    }
    return hits.length;
  }

  function jumpTo(kind) {
    var sc = $('#codeScroll');
    if (!sc) return;
    var lines = $$('.cl', sc);
    var target = null;
    for (var i = 0; i < lines.length; i++) {
      var t = lines[i].textContent;
      if (kind === 'style' && /<style/.test(t)) { target = lines[i]; break; }
      if (kind === 'script' && /<script(?![^>]*src=)/.test(t) && t.indexOf('src=') < 0) { target = lines[i]; break; }
      if (kind === 'body' && /<body/.test(t)) { target = lines[i]; break; }
    }
    if (target) {
      $$('.cl.hit', sc).forEach(function (n) { n.classList.remove('hit'); });
      target.classList.add('hit');
      target.scrollIntoView({ block: 'center' });
    } else {
      toast('本页没有 &lt;' + kind + '&gt; 块', 'warn');
    }
  }

  function fitFrames() {
    var frame = $('#stageFrame');
    var wrap = $('#stageWrap');
    if (!frame || !wrap) return;
    var fw = +frame.dataset.fw, fh = +frame.dataset.fh;
    if (!fw) {
      frame.classList.add('fill');
      frame.style.transform = '';
      frame.style.width = '';
      frame.style.height = '';
      return;
    }
    frame.classList.remove('fill');
    frame.style.width = fw + 'px';
    frame.style.height = fh + 'px';
    var s = Math.min(1, (wrap.clientWidth - 30) / fw, (wrap.clientHeight - 30) / fh);
    s = Math.max(s, 0.25);
    frame.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }

  function bindSplitter() {
    var sp = $('#splitter');
    var body = $('.dt-body');
    if (!sp || !body) return;
    var drag = false;
    body.style.setProperty('--split', state.split);

    function availWidth() {
      var info = $('#infoPane');
      var iw = (info && info.offsetParent) ? info.getBoundingClientRect().width : 0;
      return Math.max(120, body.getBoundingClientRect().width - iw - 5);
    }
    sp.addEventListener('mousedown', function (e) {
      drag = true; e.preventDefault();
      document.body.classList.add('dragging');
    });
    window.addEventListener('mousemove', function (e) {
      if (!drag) return;
      var r = body.getBoundingClientRect();
      var pct = ((e.clientX - r.left) / availWidth()) * 100;
      pct = Math.max(24, Math.min(76, pct));
      state.split = Math.round(pct);
      body.style.setProperty('--split', state.split);
    });
    window.addEventListener('mouseup', function () {
      if (drag) { drag = false; document.body.classList.remove('dragging'); save(); fitFrames(); }
    });
  }

  /* --------------------------- 路由 / 导航 --------------------------- */
  function go(hash) { location.hash = hash; }

  function applyView() {
    var app = $('#app');
    document.documentElement.setAttribute('data-theme', state.theme);
    app.setAttribute('data-theme', state.theme);
    app.setAttribute('data-view', state.view);
    $('#sidebar').classList.toggle('show', false);
  }

  function render() {
    applyView();
    renderSidebar();
    if (state.view === 'detail' && exById[state.id]) {
      renderDetail();
    } else if (state.view === 'overview') {
      renderOverview();
    } else {
      state.view = 'index';
      renderIndex();
    }
    save();
  }

  function openExample(id, noHash) {
    if (!exById[id]) return;
    state.view = 'detail';
    state.id = id;
    state.openGroups[exById[id].group] = true;
    if (!noHash) {
      var target = '#/e/' + id + (state.tab !== 'preview' ? '/' + state.tab : '');
      if (location.hash !== target) { location.hash = target; return; }
    }
    render();
    $('#main').scrollTop = 0;
  }

  function parseHash() {
    var h = location.hash.replace(/^#/, '');
    if (h === '/framework') { state.view = 'overview'; return; }
    if (h === '' || h === '/' || h === '/index') { state.view = 'index'; return; }
    var m = /^\/e\/([^\/]+)(?:\/(preview|code|split))?$/.exec(h);
    if (m) {
      var id = m[1];
      if (exById[id]) {
        state.view = 'detail';
        state.id = id;
        state.openGroups[exById[id].group] = true;
        if (m[2]) state.tab = m[2];
        return;
      }
    }
    state.view = 'index';
  }

  function step(d) {
    if (state.view !== 'detail') return;
    var i = EX.indexOf(exById[state.id]);
    if (i < 0) return;
    var n = (i + d + EX.length) % EX.length;
    openExample(EX[n].id);
  }

  /* --------------------------- 事件绑定 --------------------------- */
  function bindGlobal() {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      var hit;
      if ((hit = t.closest('[data-id]'))) { openExample(hit.dataset.id); return; }
      if ((hit = t.closest('[data-open]'))) { openExample(hit.dataset.open); return; }
      if ((hit = t.closest('[data-index]'))) { go('#/'); return; }
      if ((hit = t.closest('[data-home]'))) { go('#/framework'); return; }
      if ((hit = t.closest('[data-ix-toggle]'))) {
        var key = hit.dataset.ixToggle;
        var card = hit.closest('.ix-grp');
        var willOpen = !card.classList.contains('open');
        card.classList.toggle('open', willOpen);
        hit.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        state.idxOpen[key] = willOpen;
        save();
        return;
      }
      if ((hit = t.closest('[data-ix]'))) {
        var expand = hit.dataset.ix === 'expand';
        $$('.ix-grp').forEach(function (c) {
          c.classList.toggle('open', expand);
          var b = c.querySelector('[data-ix-toggle]');
          if (b) b.setAttribute('aria-expanded', expand ? 'true' : 'false');
          state.idxOpen[c.dataset.ixGrp] = expand;
        });
        save();
        return;
      }
      if ((hit = t.closest('[data-goto-grp]'))) {
        var gid = hit.dataset.gotoGrp;
        state.openGroups[gid] = true;
        state.q = '';
        var qi = $('#q'); if (qi) qi.value = '';
        renderSidebar();
        go('#/framework');
        setTimeout(function () {
          var first = $('[data-grp="' + gid + '"]');
          if (first) {
            first.scrollIntoView({ block: 'center' });
            var item = $('.grp.active .ex-item') || $('[data-grp="' + gid + '"] + .grp-items .ex-item');
            if (item) item.classList.add('pulse');
          }
        }, 60);
        return;
      }
      if ((hit = t.closest('[data-grp]'))) {
        var g = hit.dataset.grp;
        state.openGroups[g] = !state.openGroups[g];
        renderSidebar(); save(); return;
      }
      if ((hit = t.closest('[data-tab]'))) {
        state.tab = hit.dataset.tab;
        if (state.id) {
          try {
            history.replaceState(null, '', '#/e/' + state.id + (state.tab === 'preview' ? '' : '/' + state.tab));
          } catch (e) {}
        }
        render(); return;
      }
      if ((hit = t.closest('[data-nav]'))) { step(hit.dataset.nav === 'next' ? 1 : -1); return; }
      if ((hit = t.closest('[data-toggle-info]'))) { state.info = !state.info; render(); return; }
      if ((hit = t.closest('[data-open-new]'))) {
        var ex = exById[state.id];
        window.open('../' + ex.file, '_blank'); return;
      }
      if ((hit = t.closest('[data-reload]'))) {
        var fr = $('#previewFrame');
        if (fr) fr.src = fr.src;
        return;
      }
      if ((hit = t.closest('[data-fs]'))) {
        var w = $('#stageWrap');
        if (w) {
          w.classList.toggle('fs');
          setTimeout(fitFrames, 30);
        }
        return;
      }
      if ((hit = t.closest('[data-wrap]'))) { state.wrap = !state.wrap; applyCodePrefs(); save(); return; }
      if ((hit = t.closest('[data-font]'))) {
        state.font = Math.max(10, Math.min(20, state.font + (hit.dataset.font === 'inc' ? 1 : -1)));
        applyCodePrefs(); save(); return;
      }
      if ((hit = t.closest('[data-copy]'))) { copyText(lastSrc); return; }
      if ((hit = t.closest('[data-download]'))) {
        var ex2 = exById[state.id];
        downloadText(ex2.file.replace(/^.*\//, ''), lastSrc);
        return;
      }
      if ((hit = t.closest('[data-jump]'))) { jumpTo(hit.dataset.jump); return; }
      if ((hit = t.closest('[data-find]'))) {
        if (state.tab === 'preview') { state.tab = 'split'; render(); setTimeout(function () { highlightTerm(hit.dataset.find); }, 80); }
        else highlightTerm(hit.dataset.find);
        return;
      }
      if ((hit = t.closest('[data-copy-quick]'))) {
        copyText((ARCH.quickstart || []).join('\n')); return;
      }
      if ((hit = t.closest('[data-act="theme"]'))) {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyView(); save(); return;
      }
      if (t.closest('#menuBtn')) { $('#sidebar').classList.toggle('show'); return; }
      if (t.closest('#stageWrap') && !t.closest('.pane-bar')) { /* noop */ }
    });

    document.addEventListener('change', function (ev) {
      if (ev.target.id === 'deviceSel') {
        state.device = ev.target.value;
        var f = $('#stageFrame');
        var d = deviceOf();
        f.dataset.fw = d.w || '';
        f.dataset.fh = d.h || '';
        fitFrames(); save();
      }
    });

    var findTimer = null;
    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'q') {
        state.q = ev.target.value;
        renderSidebar();
        if (state.view === 'index') renderIndex();
        return;
      }
      if (ev.target.id === 'codeFind') {
        clearTimeout(findTimer);
        var v = ev.target.value;
        findTimer = setTimeout(function () {
          var n = 0;
          if (v) n = highlightTerm(v, true);
          var c = $('#findCount');
          if (c) c.textContent = v ? (n ? n + ' 处' : '无匹配') : '';
        }, 200);
      }
    });

    document.addEventListener('keydown', function (ev) {
      var tag = (ev.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (ev.key === 'Escape') {
        if (typing) { ev.target.blur(); return; }
        var w = $('#stageWrap');
        if (w && w.classList.contains('fs')) { w.classList.remove('fs'); fitFrames(); }
        return;
      }
      if (typing) return;
      if (ev.key === 'ArrowLeft') { step(-1); ev.preventDefault(); }
      else if (ev.key === 'ArrowRight') { step(1); ev.preventDefault(); }
      else if (ev.key === '/') { var qi = $('#q'); if (qi) { qi.focus(); qi.select(); ev.preventDefault(); } }
      else if (ev.key === 'c' && !ev.metaKey && !ev.ctrlKey) { if (state.tab === 'preview') { state.tab = 'code'; render(); } else if (state.tab === 'code') { state.tab = 'split'; render(); } else { state.tab = 'preview'; render(); } }
    });

    window.addEventListener('hashchange', function () {
      parseHash();
      render();
    });
    window.addEventListener('resize', function () { fitFrames(); });
  }

  function copyText(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制到剪贴板'); },
        function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('已复制到剪贴板'); } catch (e) { toast('复制失败', 'warn'); }
    document.body.removeChild(ta);
  }
  function downloadText(name, text) {
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ------------------------------ 启动 ------------------------------ */
  function boot() {
    load();
    // 窄屏默认收起说明面板，避免一进来就被侧栏遮住
    if (window.innerWidth <= 980) state.info = false;
    // 支持 ?theme=light 之类的分享链接
    try {
      var sp = new URLSearchParams(location.search);
      if (sp.get('theme') === 'light' || sp.get('theme') === 'dark') state.theme = sp.get('theme');
      if (sp.get('tab')) state.tab = sp.get('tab');
      if (sp.get('info') === '0') state.info = false;
    } catch (e) {}
    if (location.protocol === 'file:') {
      var b = document.createElement('div');
      b.className = 'proto-note';
      b.innerHTML = '<b>file:// 方式打开</b><span>预览与源码都正常，只是源码读的是打包快照（改过示例想实时看，请用 <code>启动演示.bat</code>）。</span>' +
        '<button class="pn-close">知道了</button>';
      document.body.appendChild(b);
      b.querySelector('.pn-close').addEventListener('click', function () { b.remove(); });
    }
    parseHash();
    bindGlobal();
    render();
    // 首屏后补一次自适应
    setTimeout(fitFrames, 60);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
