/* global HW_META, HW_CATEGORIES, HW_SOURCES, HW_USED, HW_AUDIT */
(function () {
  "use strict";
  const HW = window.HW = window.HW || {};
  HW.meta = window.HW_META;
  HW.categories = window.HW_CATEGORIES;
  HW.sources = window.HW_SOURCES;
  HW.used = window.HW_USED;
  HW.audit = window.HW_AUDIT;

  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  HW.esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ESC[ch]);
  };
  HW.safeUrl = function (url) {
    const s = String(url || "").trim();
    return /^https?:\/\//i.test(s) ? s : "";
  };
  HW.icon = function (name, cls) {
    return '<svg class="icon ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  };
  HW.iconBtn = function (name, cls) { return HW.icon(name, cls); };

  HW.number = function (n) {
    if (typeof n !== "number" || !isFinite(n)) return null;
    return new Intl.NumberFormat("zh-CN", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
  };
  HW.money = function (n, withSign) {
    const s = HW.number(n);
    if (s === null) return HW.esc(n == null ? "—" : n);
    return (withSign === false ? "" : "¥") + s;
  };
  HW.range = function (low, high, withSign) {
    const a = HW.money(low, withSign);
    if (low === high || high == null) return a;
    return a + " – " + HW.money(high, withSign);
  };
  HW.short = function (text, n) {
    const s = String(text == null ? "" : text);
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  };
  HW.isUnknown = function (v) { return /^(未核实|未识别|需复核|暂无)/.test(String(v || "")); };
  HW.groupOf = function (verify) {
    const c = String(verify || "").charAt(0);
    if (c === "D") return "history";
    if (c === "C") return "reference";
    return "market";
  };
  HW.verifyCode = function (verify) { return String(verify || "").charAt(0); };
  HW.verifyLabel = function (verify) { return String(verify || "").slice(2) || "待复核"; };
  HW.toneOfGroup = function (group) { return group === "history" ? "purple" : group === "reference" ? "orange" : "green"; };
  HW.ranges = function (offers) {
    const vals = offers.map(o => o.low).filter(v => typeof v === "number");
    if (!vals.length) return null;
    return { low: Math.min(...vals), high: Math.max(...offers.map(o => o.high).filter(v => typeof v === "number")), count: offers.length };
  };
  HW.scopeInfo = function (offers, marketOnly) {
    const market = offers.filter(o => o.group === "market");
    const reference = offers.filter(o => o.group === "reference");
    const history = offers.filter(o => o.group === "history");
    let primary, label, tone;
    if ((marketOnly && market.length) || (!marketOnly && market.length)) { primary = market; label = "A/B 市场·媒体观察"; tone = "green"; }
    else if (reference.length) { primary = reference; label = "C 数据库/经销商参考"; tone = "orange"; }
    else { primary = history; label = "D 历史样本"; tone = "purple"; }
    const range = HW.ranges(primary);
    const allRange = HW.ranges(offers);
    return { market, reference, history, primary, primaryGroup: primary === market ? "market" : primary === reference ? "reference" : "history", label, tone, range, allRange };
  };
  HW.highlightSpecs = {
    cpu: ["核心/线程", "插槽", "加速/睿频", "三级缓存", "核显"],
    motherboard: ["主芯片组", "CPU插槽", "板型", "内存类型", "无线/蓝牙"],
    memory: ["内存代数", "容量/套装", "内存频率", "时序/CL", "颗粒/加强信息"],
    gpu: ["显卡芯片", "显存容量", "显存类型", "显存位宽", "建议电源"],
    ssd: ["容量", "接口类型", "通道/协议", "顺序读取", "闪存架构/颗粒", "TBW/写入寿命"],
    hdd: ["容量", "转速", "缓存", "接口/速率", "记录方式"],
    power: ["额定功率", "80PLUS认证", "模组", "电源版本/标准", "质保"],
    case: ["机箱结构", "显卡限长", "CPU散热限高", "水冷支持"],
    cooler: ["散热方式", "热管/冷排", "风扇规格", "支持平台", "质保"],
    monitor: ["屏幕尺寸", "分辨率", "面板类型", "刷新率", "HDR/亮度"],
    keyboard: ["连接方式", "轴体/结构", "布局/按键数", "热插拔", "电池/续航"],
    mouse: ["连接方式", "传感器", "最高DPI", "回报率", "重量"],
    gamepad: ["适用平台", "连接方式", "按键/摇杆技术", "震动/体感", "供电/续航"],
    speaker: ["音箱类型/系统", "输出功率", "单元/频响", "连接/输入", "调节/功能"],
    headset: ["佩戴/用途", "驱动单元", "声道/空间音频", "麦克风", "连接/接口", "续航"]
  };
  HW.catShort = { cpu: "CPU", motherboard: "MB", memory: "RAM", gpu: "GPU", ssd: "SSD", hdd: "HDD", power: "PSU", case: "CASE", cooler: "COOL", monitor: "MON", keyboard: "KB", mouse: "MOUSE", gamepad: "PAD", speaker: "SPK", headset: "HS" };
  HW.catColors = { cpu: "#1f5f99", motherboard: "#476b9e", memory: "#19818a", gpu: "#b4562b", ssd: "#4e6cad", hdd: "#8b6a3f", power: "#a87617", case: "#5c6f8a", cooler: "#16806c", monitor: "#6852ae", keyboard: "#247887", mouse: "#935aa7", gamepad: "#b34b55", speaker: "#a86a2c", headset: "#3d6a9e" };
  HW.catColor = function (cid) { return HW.catColors[cid] || "#1f5f99"; };
  HW.debounce = function (fn, ms) {
    let timer;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(ctx, args), ms);
    };
  };
  HW.store = {
    get: function (key, fallback) {
      try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* file:// or privacy mode may block storage; ignore */ }
    }
  };
  HW.toast = function (message) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    while (root.children.length >= 3) root.firstElementChild.remove();
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transform = "translateY(5px)"; el.style.transition = "all .2s"; }, 2300);
    setTimeout(() => el.remove(), 2600);
  };
  HW.setNav = function (name) {
    document.querySelectorAll("#main-nav a").forEach(a => {
      const active = a.getAttribute("data-nav") === name;
      a.classList.toggle("is-active", active);
      if (active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  };
  HW.sourceById = (function () {
    const map = {};
    (HW.sources.items || []).forEach(s => { map[s.id] = s; });
    return map;
  })();
  HW.getSource = function (id) { return HW.sourceById[id] || null; };

  HW.downloadCsv = function (filename, rows) {
    const quote = v => {
      let s = v == null ? "" : String(v);
      // Guard against spreadsheet formula interpretation when the CSV is opened in Excel/WPS.
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = "\uFEFF" + rows.map(row => row.map(quote).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  HW.downloadText = function (filename, text, mime) {
    const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  HW.trapFocus = function (event, container) {
    if (event.key !== "Tab" || !container) return;
    const focusables = Array.from(container.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(el => el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== "hidden");
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  };
  HW.clamp = function (n, a, b) { return Math.min(b, Math.max(a, n)); };
  HW.plural = function (n, one, many) { return n + " " + (n === 1 ? one : many); };
})();
