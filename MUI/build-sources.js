#!/usr/bin/env node
/**
 * 生成 assets/sources.js —— 把 examples 下所有示例源码打包成离线副本。
 *
 * 作用：即使直接用 file:// 双击打开 index.html（预览会被浏览器拦截），
 *       源码阅读功能依然可用。
 *
 * 用法： node build-sources.js
 */
'use strict';

var fs = require('fs');
var path = require('path');

var EXAMPLES = path.resolve(__dirname, '..');
var OUT = path.join(__dirname, 'assets', 'sources.js');
var HTML_EXT = /\.(html?|css|js)$/i;

function walk(dir, rel, acc) {
  var entries = fs.readdirSync(dir, { withFileTypes: true });
  entries.forEach(function (ent) {
    var abs = path.join(dir, ent.name);
    var r = rel ? rel + '/' + ent.name : ent.name;
    if (ent.isDirectory()) {
      if (ent.name === 'showcase' || ent.name === 'node_modules' || ent.name.charAt(0) === '.') return;
      walk(abs, r, acc);
    } else if (HTML_EXT.test(ent.name)) {
      /* 只收录页面源码，不收录体积大的第三方库 */
      acc.push({ rel: r, abs: abs });
    }
  });
}

var files = [];
walk(EXAMPLES, '', files);

/* 过滤：只保留示例 html（前端读取也只需要 html） */
files = files.filter(function (f) { return /\.html?$/i.test(f.rel); });

files.sort(function (a, b) { return a.rel < b.rel ? -1 : 1; });

var out = {};
var total = 0;
files.forEach(function (f) {
  var txt = fs.readFileSync(f.abs, 'utf8');
  out[f.rel] = txt;
  total += txt.length;
});

var header = '/* 源码离线副本 —— 由 build-sources.mjs 自动生成，请勿手工编辑。\n' +
  ' * 收录 ' + files.length + ' 个示例页面，共 ' + Math.round(total / 1024) + ' KB。\n' +
  ' * 重新生成：node build-sources.js\n */\n';

var body = 'window.MUI_SOURCES = ' + JSON.stringify(out, null, 0) + ';\n';

fs.writeFileSync(OUT, header + body, 'utf8');

console.log('已生成 ' + path.relative(process.cwd(), OUT));
console.log('  文件数：' + files.length);
console.log('  源码总量：' + Math.round(total / 1024) + ' KB');
console.log('  输出大小：' + Math.round((header.length + body.length) / 1024) + ' KB');
