/**
 * 开发期工具：对 94 个示例做「静态依赖检查 + 真实浏览器运行检查」。
 * 输出 assets/runreport.js，供页面展示每个示例的真实运行情况。
 *
 * 用法：node build-runreport.js   （需要本地服务已在 8099 端口运行）
 */
'use strict';

const fs = require('fs');
const path = require('path');

const EXAMPLES = path.resolve(__dirname, '..');       // examples/
const PROJECT = path.resolve(EXAMPLES, '..');          // 项目根
const OUT_JS = path.join(__dirname, 'assets', 'runreport.js');
const BASE = 'http://127.0.0.1:8099/examples/';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9340;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* 只把「看起来像静态资源」的引用纳入检查，避免模板占位符误报 */
const ASSET_EXT = /\.(css|js|mjs|png|jpe?g|gif|svg|webp|ico|bmp|woff2?|ttf|eot|otf|json|html?|mp3|mp4|webm)$/i;

function readSrc(rel) {
  return fs.readFileSync(path.join(EXAMPLES, rel), 'utf8');
}
function stripComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

/* --------------------------- 1. 收集示例 --------------------------- */
function walk(dir, rel, acc) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    const r = rel ? rel + '/' + ent.name : ent.name;
    if (ent.isDirectory()) {
      if (['showcase', 'node_modules'].includes(ent.name) || ent.name.startsWith('_')) continue;
      walk(abs, r, acc);
    } else if (/\.html?$/i.test(ent.name)) acc.push(r);
  }
  return acc;
}
const files = walk(EXAMPLES, '', []).sort();

/* --------------------------- 2. 静态检查 --------------------------- */
function staticCheck(rel) {
  const raw = readSrc(rel);
  const clean = stripComments(raw);
  const dir = path.dirname(path.join(EXAMPLES, rel));

  const refs = new Set();
  const external = new Set();
  const re = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(clean))) {
    const raw2 = m[1].trim().split('?')[0].split('#')[0];
    if (!raw2) continue;
    if (/^https?:\/\//i.test(raw2)) { external.add(raw2); continue; }
    if (!ASSET_EXT.test(raw2)) continue;
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw2)) continue;   // tel: mailto: data: ...
    refs.add(raw2);
  }

  const missing = [];
  for (const u of refs) {
    const p = u.startsWith('/') ? path.join(PROJECT, u) : path.resolve(dir, u);
    if (!fs.existsSync(p)) missing.push(u);
  }

  /* 有没有找到「同类但不同名」的候选文件（用于给出修复建议） */
  const SEARCH_DIRS = ['js', 'css', 'examples/js', 'examples/css', 'libs', 'examples/libs'];
  const suggests = {};
  for (const u of missing) {
    const base = path.basename(u);
    const ext = path.extname(base);
    const stem = ext ? base.slice(0, base.length - ext.length) : base;
    const firstWord = stem.split(/[._-]/)[0];      // echarts-all → echarts
    const names = [...new Set([base, firstWord + (ext || '.js'), firstWord + '.js', firstWord + '.css'])];
    let found = '';
    for (const d of SEARCH_DIRS) {
      for (const n of names) {
        if (fs.existsSync(path.join(PROJECT, d, n))) { found = d + '/' + n; break; }
      }
      if (found) break;
    }
    if (found) suggests[u] = found;
  }

  const plusCalls = (clean.match(/\bplus\.\w+/g) || []).length;
  const appOnlyComments = /需(要)?(在)?(真机|App|5\+)/.test(raw);

  return { missing, suggests, plusCalls, appOnlyComments, external: [...external] };
}

/* --------------------------- 3. 浏览器运行检查 --------------------------- */
function spawnChrome() {
  const { spawn } = require('child_process');
  return spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${path.join(process.env.TEMP || '.', 'mui-runreport-' + Date.now())}`,
    'about:blank'
  ], { stdio: 'ignore' });
}

async function main() {
  const staticMap = {};
  for (const f of files) staticMap[f] = staticCheck(f);

  const chrome = spawnChrome();
  let page = null;
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      page = list.find(t => t.type === 'page');
      if (page) break;
    } catch (e) { }
    await sleep(250);
  }
  if (!page) { console.error('Chrome 未就绪'); chrome.kill(); process.exit(1); }

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let msgId = 0;
  const pending = new Map();
  let errs = [];

  ws.onmessage = (ev2) => {
    const m = JSON.parse(ev2.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result);
      return;
    }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      const txt = (d.exception && (d.exception.description || d.exception.value)) || d.text || '';
      errs.push(String(txt).split('\n')[0].slice(0, 180));
    }
  };

  const send = (method, params = {}) => {
    const id = ++msgId;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => pending.set(id, { res, rej }));
  };
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.exceptionDetails ? null : r.result.value;
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  /* 探针：把页面上真正画出来的东西量化，避免「图标页没有文字」被误判成空白 */
  const PROBE = `(() => {
    const body = document.body;
    if (!body) return {paint:0, nodes:0};
    const vw = innerWidth, vh = innerHeight;
    let paint = 0, iconCount = 0, imgOk = 0, imgBad = 0, canvas = 0;
    const all = body.querySelectorAll('*');
    for (const el of all) {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const tag = el.tagName;
      if (tag === 'IMG') { if (el.naturalWidth > 0) { imgOk++; paint += 900; } else imgBad++; continue; }
      if (tag === 'CANVAS' || tag === 'SVG') { canvas++; paint += 900; continue; }
      if (el.children.length === 0) {
        const t = (el.textContent || '').trim();
        if (t) paint += Math.min(t.length * 26, 6000);
      }
      if (el.classList && (el.classList.contains('mui-icon') || el.classList.contains('mui-icon-extra'))) {
        iconCount++; paint += 300;
      }
      if (el.classList && el.classList.contains('mui-bar')) paint += 400;
    }
    const text = body.innerText.replace(/\\s+/g, ' ').trim();
    return {
      paint: Math.round(paint), nodes: all.length, iconCount, imgOk, imgBad, canvas,
      textLen: text.length, head: text.slice(0, 70)
    };
  })()`;

  const report = {};
  let i = 0;
  for (const f of files) {
    i++;
    errs = [];
    await send('Page.navigate', { url: BASE + f });
    for (let k = 0; k < 60; k++) {
      const st = await ev('document.readyState');
      if (st === 'complete') break;
      await sleep(60);
    }
    await sleep(420);
    const probe = (await ev(PROBE)) || {};
    report[f] = {
      missing: staticMap[f].missing,
      suggests: staticMap[f].suggests,
      plusCalls: staticMap[f].plusCalls,
      external: staticMap[f].external,
      errors: [...new Set(errs)].slice(0, 5),
      hasMui: await ev("typeof mui !== 'undefined'") === true,
      hasPlus: await ev("typeof plus !== 'undefined'") === true,
      paint: probe.paint || 0,
      nodes: probe.nodes || 0,
      iconCount: probe.iconCount || 0,
      imgOk: probe.imgOk || 0,
      imgBad: probe.imgBad || 0,
      canvas: probe.canvas || 0,
      textLen: probe.textLen || 0,
      head: probe.head || ''
    };
    if (i % 20 === 0) process.stdout.write(`  已检查 ${i}/${files.length}\n`);
  }

  ws.close();
  chrome.kill();

  /* --------------------------- 4. 归类 --------------------------- */
  for (const f of files) {
    const r = report[f];
    if (r.missing.length) r.status = 'dep';
    else if (r.errors.length) r.status = 'error';
    else if (r.paint < 400) r.status = (r.external && r.external.length) ? 'ext' : 'blank';
    else r.status = 'ok';
    delete r.head;
  }

  /* --------------------------- 5. 输出 --------------------------- */
  const counts = {};
  for (const f of files) counts[report[f].status] = (counts[report[f].status] || 0) + 1;

  console.log('\n================ 真实运行检查 ================');
  console.log('总计 ' + files.length + ' 个示例');
  console.log('  渲染正常  : ' + (counts.ok || 0));
  console.log('  缺依赖文件: ' + (counts.dep || 0));
  console.log('  JS 报错   : ' + (counts.error || 0));
  console.log('  外网依赖  : ' + (counts.ext || 0));
  console.log('  基本空白  : ' + (counts.blank || 0));

  const by = (s) => files.filter(f => report[f].status === s);
  console.log('\n---- 缺依赖 ----');
  by('dep').forEach(f => {
    const r = report[f];
    console.log('  ' + f + '  缺: ' + r.missing.join(', ') +
      (Object.keys(r.suggests).length ? '   (项目里存在: ' + Object.values(r.suggests).join(', ') + ')' : ''));
  });
  console.log('\n---- 外网依赖导致空白 ----');
  by('ext').forEach(f => console.log('  ' + f + '  → ' + report[f].external.join(', ')));
  console.log('\n---- JS 报错 ----');
  by('error').forEach(f => console.log('  ' + f + '  → ' + report[f].errors[0]));
  console.log('\n---- 基本空白 ----');
  by('blank').forEach(f => {
    const r = report[f];
    console.log('  ' + f + '  paint=' + r.paint + ' nodes=' + r.nodes + ' text=' + r.textLen + ' imgOk=' + r.imgOk + ' canvas=' + r.canvas + ' plusCalls=' + r.plusCalls);
  });
  console.log('\n---- paint 最低的 12 个（参考） ----');
  files.map(f => ({ f, p: report[f].paint })).sort((a, b) => a.p - b.p).slice(0, 12)
    .forEach(x => console.log('  ' + String(x.p).padStart(6) + '  ' + x.f));

  const payload = 'window.MUI_RUNREPORT = ' + JSON.stringify(report) + ';\n';
  fs.writeFileSync(OUT_JS, '/* 由 build-runreport.js 自动生成：每个示例在浏览器中的真实运行结果 */\n' + payload, 'utf8');
  console.log('\n已写出 ' + path.relative(process.cwd(), OUT_JS) + '  (' + Math.round(payload.length / 1024) + ' KB)');
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
