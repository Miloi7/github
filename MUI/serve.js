#!/usr/bin/env node
/**
 * MUI 示例浏览器 - 极简静态服务器（零依赖）
 *
 * 作用：预览 iframe 需要 http:// 协议（浏览器禁止 file:// 页面互相嵌入），
 *       所以用它把整个项目根目录挂成静态站点。
 *
 * 用法：
 *   node serve.js            # 默认端口 8099
 *   node serve.js 8080       # 指定端口
 */
'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');
var { exec } = require('child_process');

/* 项目根目录 = serve.js 所在目录的上一级再上一级（examples/showcase → 项目根） */
var ROOT = path.resolve(__dirname, '..', '..');
var ENTRY = '/examples/showcase/index.html';

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.otf': 'font/otf',
  '.map': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function fail(res, code, msg) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(msg);
}

function serveFile(req, res, filePath, stat) {
  var ext = path.extname(filePath).toLowerCase();
  var type = MIME[ext] || 'application/octet-stream';
  var etag = 'W/"' + stat.size.toString(16) + '-' + stat.mtime.getTime().toString(16) + '"';

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag });
    res.end();
    return;
  }
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': stat.size,
    'ETag': etag,
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(filePath).pipe(res);
}

var server = http.createServer(function (req, res) {
  var pathname;
  try {
    pathname = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  } catch (e) {
    return fail(res, 400, 'Bad request');
  }
  if (pathname === '/' || pathname === '') {
    res.writeHead(302, { Location: ENTRY });
    res.end();
    return;
  }

  var target = path.normalize(path.join(ROOT, pathname));
  if (target !== ROOT && target.indexOf(ROOT + path.sep) !== 0) {
    return fail(res, 403, 'Forbidden');
  }

  fs.stat(target, function (err, stat) {
    if (err) {
      console.log('  404  ' + pathname);
      return fail(res, 404, 'Not found: ' + pathname);
    }
    if (stat.isDirectory()) {
      var idx = path.join(target, 'index.html');
      return fs.stat(idx, function (e2, s2) {
        if (e2) return fail(res, 403, 'Directory listing disabled. Try /examples/showcase/index.html');
        serveFile(req, res, idx, s2);
      });
    }
    serveFile(req, res, target, stat);
  });
});

function openBrowser(url) {
  var cmd = process.platform === 'win32' ? 'start "" "' + url + '"'
    : process.platform === 'darwin' ? 'open "' + url + '"'
      : 'xdg-open "' + url + '"';
  exec(cmd, function () { });
}

function listen(port, tries) {
  server.once('error', function (err) {
    if (err.code === 'EADDRINUSE' && tries > 0) {
      console.log('端口 ' + port + ' 被占用，尝试 ' + (port + 1) + ' …');
      setTimeout(function () { listen(port + 1, tries - 1); }, 30);
    } else {
      console.error('启动失败：' + err.message);
      process.exit(1);
    }
  });
  server.listen(port, '127.0.0.1', function () {
    var url = 'http://127.0.0.1:' + port + ENTRY;
    console.log('');
    console.log('  ┌────────────────────────────────────────────────────┐');
    console.log('  │  MUI 示例浏览器已启动                              │');
    console.log('  └────────────────────────────────────────────────────┘');
    console.log('');
    console.log('  站点根目录 : ' + ROOT);
    console.log('  访问地址   : ' + url);
    console.log('');
    console.log('  按 Ctrl+C 停止服务。');
    console.log('');
    if (process.argv.indexOf('--no-open') < 0) openBrowser(url);
  });
}

var argPort = parseInt(process.argv[2], 10);
listen(isNaN(argPort) ? 8099 : argPort, 12);
