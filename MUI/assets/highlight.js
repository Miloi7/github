/* ==========================================================================
 * MUI 示例浏览器 - 轻量语法高亮（零依赖）
 * 支持 HTML / CSS / JS，逐 token 转义，保证不破坏原始代码。
 * ========================================================================== */
(function () {
  'use strict';

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function tok(t, v) { return { t: t, v: v }; }

  /* ------------------------------- JS ------------------------------- */
  var JS_KW = /^(var|let|const|function|return|if|else|for|while|do|switch|case|default|break|continue|new|this|typeof|instanceof|in|of|null|undefined|true|false|try|catch|finally|throw|delete|void|yield|async|await|class|extends|super|import|export|from|static|get|set)$/;
  var JS_BI = /^(window|document|console|Math|JSON|Date|Array|Object|String|Number|Boolean|RegExp|Error|parseInt|parseFloat|isNaN|setTimeout|setInterval|clearTimeout|clearInterval|alert|localStorage|sessionStorage|navigator|location|history|require|module|exports|process|Promise|Map|Set|Symbol|encodeURIComponent|decodeURIComponent|plus|mui)$/;

  function jsTokens(code) {
    var out = [], i = 0, n = code.length;
    var lastSig = '';   // 上一个有意义的字符，用于判断 / 是除号还是正则
    while (i < n) {
      var c = code[i];

      if (c === '/' && code[i + 1] === '*') {
        var e = code.indexOf('*/', i + 2); e = e < 0 ? n : e + 2;
        out.push(tok('cm', code.slice(i, e))); i = e; continue;
      }
      if (c === '/' && code[i + 1] === '/') {
        var e2 = code.indexOf('\n', i); e2 = e2 < 0 ? n : e2;
        out.push(tok('cm', code.slice(i, e2))); i = e2; continue;
      }
      if (c === '"' || c === "'" || c === '`') {
        var q = c, j = i + 1;
        while (j < n) {
          if (code[j] === '\\') { j += 2; continue; }
          if (code[j] === q) { j++; break; }
          if (q !== '`' && code[j] === '\n') break;
          j++;
        }
        out.push(tok('str', code.slice(i, j))); i = j; lastSig = 'a'; continue;
      }
      /* 正则字面量：仅在上一个有意义字符是运算符/括号时判定 */
      if (c === '/' && /[=(,:;!&|?{}\[+\-*%<>~^]|^$/.test(lastSig)) {
        var j2 = i + 1, inClass = false, ok = false;
        while (j2 < n) {
          var ch = code[j2];
          if (ch === '\\') { j2 += 2; continue; }
          if (ch === '\n') break;
          if (ch === '[') inClass = true;
          else if (ch === ']') inClass = false;
          else if (ch === '/' && !inClass) { ok = true; j2++; break; }
          j2++;
        }
        if (ok) {
          while (j2 < n && /[gimyus]/.test(code[j2])) j2++;
          out.push(tok('rx', code.slice(i, j2))); i = j2; lastSig = 'a'; continue;
        }
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || ''))) {
        var m = /^(?:0[xX][0-9a-fA-F]+|\d*\.?\d+(?:[eE][+\-]?\d+)?)/.exec(code.slice(i));
        if (m) { out.push(tok('num', m[0])); i += m[0].length; lastSig = 'a'; continue; }
      }
      if (/[A-Za-z_$\u4e00-\u9fa5]/.test(c)) {
        var m2 = /^[A-Za-z_$\u4e00-\u9fa5][\w$\u4e00-\u9fa5]*/.exec(code.slice(i));
        var w = m2[0];
        if (JS_KW.test(w)) out.push(tok('kw', w));
        else if (JS_BI.test(w)) out.push(tok('bi', w));
        else if (code[i + w.length] === '(') out.push(tok('fn', w));
        else out.push(tok('id', w));
        i += w.length; lastSig = 'a'; continue;
      }
      if (/\s/.test(c)) {
        var j3 = i; while (j3 < n && /\s/.test(code[j3])) j3++;
        out.push(tok('ws', code.slice(i, j3))); i = j3; continue;
      }
      var m3 = /^[{}()\[\];,.<>+\-*\/%=!&|?:~^]/.exec(code.slice(i));
      if (m3) {
        out.push(tok('p', m3[0]));
        lastSig = m3[0] === ')' || m3[0] === ']' ? 'a' : m3[0];
        i += m3[0].length; continue;
      }
      if (c === '"' || c === "'") { /* unreachable */ }
      out.push(tok('pl', c)); i++; lastSig = 'a';
    }
    return out;
  }

  /* ------------------------------- CSS ------------------------------- */
  function cssTokens(code) {
    var out = [], i = 0, n = code.length, depth = 0, inValue = false;
    while (i < n) {
      var c = code[i];
      if (c === '/' && code[i + 1] === '*') {
        var e = code.indexOf('*/', i + 2); e = e < 0 ? n : e + 2;
        out.push(tok('cm', code.slice(i, e))); i = e; continue;
      }
      if (c === '"' || c === "'") {
        var q = c, j = i + 1;
        while (j < n) { if (code[j] === '\\') { j += 2; continue; } if (code[j] === q) { j++; break; } j++; }
        out.push(tok('str', code.slice(i, j))); i = j; continue;
      }
      if (c === '@') {
        var m0 = /^@[-\w]+/.exec(code.slice(i));
        if (m0) { out.push(tok('kw', m0[0])); i += m0[0].length; continue; }
      }
      if (c === '{') { depth++; inValue = false; out.push(tok('p', '{')); i++; continue; }
      if (c === '}') { depth = Math.max(0, depth - 1); inValue = false; out.push(tok('p', '}')); i++; continue; }
      if (c === ';') { inValue = false; out.push(tok('p', ';')); i++; continue; }
      if (c === ':') { inValue = depth > 0; out.push(tok('p', ':')); i++; continue; }
      if (c === '#') {
        var mh = /^#[0-9a-fA-F]{3,8}\b/.exec(code.slice(i));
        if (mh) { out.push(tok('num', mh[0])); i += mh[0].length; continue; }
        var mi = /^#[-\w]+/.exec(code.slice(i));
        if (mi) { out.push(tok('sel', mi[0])); i += mi[0].length; continue; }
      }
      if (c === '.' && /[A-Za-z_-]/.test(code[i + 1] || '')) {
        var mc = /^\.[-\w]+/.exec(code.slice(i));
        if (mc) {
          if (depth > 0 && inValue) { out.push(tok('num', mc[0])); }
          else { out.push(tok('sel', mc[0])); }
          i += mc[0].length; continue;
        }
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || ''))) {
        var mn = /^(?:\d*\.?\d+)(?:px|em|rem|%|vh|vw|s|ms|deg|pt)?/.exec(code.slice(i));
        if (mn) { out.push(tok('num', mn[0])); i += mn[0].length; continue; }
      }
      if (/[A-Za-z_\-\u4e00-\u9fa5]/.test(c)) {
        var mw = /^[-\w\u4e00-\u9fa5]+/.exec(code.slice(i));
        var w = mw[0];
        var rest = code.slice(i + w.length);
        var nm = /^\s*:/.exec(rest);
        if (depth > 0 && nm && !inValue) out.push(tok('attr', w));
        else if (depth > 0 && inValue) {
          if (/^\s*\(/.test(rest)) out.push(tok('fn', w));
          else out.push(tok('val', w));
        } else out.push(tok('sel', w));
        i += w.length; continue;
      }
      if (/\s/.test(c)) {
        var jw = i; while (jw < n && /\s/.test(code[jw])) jw++;
        out.push(tok('ws', code.slice(i, jw))); i = jw; continue;
      }
      out.push(tok('p', c)); i++;
    }
    return out;
  }

  /* ------------------------------- HTML ------------------------------- */
  function htmlTokens(src) {
    var out = [], i = 0, n = src.length;
    while (i < n) {
      if (src.substr(i, 4) === '<!--') {
        var e = src.indexOf('-->', i + 4); e = e < 0 ? n : e + 3;
        out.push(tok('cm', src.slice(i, e))); i = e; continue;
      }
      if (src[i] === '<' && src[i + 1] === '!') {
        var e2 = src.indexOf('>', i); e2 = e2 < 0 ? n : e2 + 1;
        out.push(tok('dt', src.slice(i, e2))); i = e2; continue;
      }
      if (src[i] === '<') {
        var j = i + 1, closing = false;
        if (src[j] === '/') { closing = true; j++; }
        var nm = /^[A-Za-z][\w:-]*/.exec(src.slice(j));
        if (!nm) { out.push(tok('pl', '<')); i++; continue; }
        var name = nm[0];
        out.push(tok('p', '<'));
        if (closing) out.push(tok('p', '/'));
        out.push(tok('tag', name));
        j += name.length;

        /* 属性区 */
        while (j < n) {
          var ch = src[j];
          if (ch === '>') break;
          if (ch === '/' && src[j + 1] === '>') break;
          if (/\s/.test(ch)) {
            var js = j; while (js < n && /\s/.test(src[js])) js++;
            out.push(tok('ws', src.slice(j, js))); j = js; continue;
          }
          if (ch === '"' || ch === "'") {
            var q = ch, k = j + 1;
            while (k < n && src[k] !== q) k++;
            k = k < n ? k + 1 : n;
            out.push(tok('str', src.slice(j, k))); j = k; continue;
          }
          if (ch === '=') { out.push(tok('p', '=')); j++; continue; }
          var ma = /^[^\s=>\/]+/.exec(src.slice(j));
          if (ma) {
            var restAttr = src.slice(j + ma[0].length);
            out.push(tok(/^[^=]*$/.test(ma[0]) ? 'attr' : 'attr', ma[0]));
            j += ma[0].length; continue;
          }
          out.push(tok('pl', ch)); j++;
        }
        if (src[j] === '/' ) { out.push(tok('p', '/')); j++; }
        if (src[j] === '>') { out.push(tok('p', '>')); j++; }
        i = j;

        /* script / style 内部继续高亮 */
        if (!closing && (name === 'script' || name === 'style')) {
          var re = new RegExp('</' + name, 'i');
          var m = re.exec(src.slice(i));
          var end = m ? i + m.index : n;
          var inner = src.slice(i, end);
          if (inner) {
            var sub = name === 'script' ? jsTokens(inner) : cssTokens(inner);
            out = out.concat(sub);
          }
          var closeStart = end;
          var closeEnd = src.indexOf('>', closeStart);
          closeEnd = closeEnd < 0 ? n : closeEnd + 1;
          out.push(tok('p', '</')); out.push(tok('tag', name)); out.push(tok('p', '>'));
          i = closeEnd;
        }
        continue;
      }
      /* 文本 / 实体 */
      var jt = i;
      while (jt < n && src[jt] !== '<') {
        if (src[jt] === '&') {
          var me = /^&(#\d+|#x[0-9a-fA-F]+|\w+);/.exec(src.slice(jt));
          if (me) { jt += me[0].length; continue; }
        }
        jt++;
      }
      out.push(tok('tx', src.slice(i, jt)));
      i = jt;
    }
    return out;
  }

  /* --------------------------- 渲染：按行切分 --------------------------- */
  var WRAP = { cm: 'cm', str: 'str', tag: 'tag', attr: 'attr', dt: 'dt', kw: 'kw', bi: 'bi', fn: 'fn', id: 'id', num: 'num', p: 'p', rx: 'rx', sel: 'sel', val: 'val', pl: 'pl', tx: 'tx', ws: '' };

  function toLines(tokens) {
    var lines = [[]];
    for (var k = 0; k < tokens.length; k++) {
      var t = tokens[k];
      var parts = t.v.split('\n');
      var cls = WRAP[t.t];
      for (var p = 0; p < parts.length; p++) {
        if (p > 0) lines.push([]);
        if (parts[p] === '') continue;
        if (!cls) lines[lines.length - 1].push(esc(parts[p]));
        else lines[lines.length - 1].push('<span class="tk-' + cls + '">' + esc(parts[p]) + '</span>');
      }
    }
    return lines;
  }

  function tokenize(src, lang) {
    if (lang === 'css') return cssTokens(src);
    if (lang === 'js') return jsTokens(src);
    return htmlTokens(src);
  }

  /* 返回 { html, lines } */
  function render(src, lang) {
    var lines = toLines(tokenize(src, lang));
    var buf = [];
    for (var i = 0; i < lines.length; i++) {
      var body = lines[i].join('');
      buf.push('<div class="cl" data-l="' + (i + 1) + '"><span class="ln">' + (i + 1) + '</span><span class="lc">' + (body || '') + '</span></div>');
    }
    return { html: buf.join(''), lines: lines.length, raw: lines };
  }

  window.MuiHighlight = { render: render, renderCss: function (s) { return render(s, 'css'); }, renderJs: function (s) { return render(s, 'js'); }, esc: esc };
})();
