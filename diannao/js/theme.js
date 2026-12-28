/* Local appearance: light/dark modes × ten palettes, persisted in localStorage, no network. */
(function () {
  "use strict";
  const HW = window.HW;
  const KEYS = { theme: "hw.theme.v1", mode: "hw.mode.v1" };
  const MODES = ["light", "dark"];
  const MODE_LABELS = { light: "浅色", dark: "暗色" };
  const THEMES = [
    {
      id: "ocean", name: "深海蓝", desc: { light: "默认 · 冷静蓝青", dark: "深海夜色 · 蓝青" },
      palettes: { light: { primary: "#17365d", accent: "#0f7f8c", background: "#f3f6fb" }, dark: { primary: "#91b9e6", accent: "#57c4ce", background: "#0b1119" } }
    },
    {
      id: "jade", name: "青瓷绿", desc: { light: "青绿 · 清爽", dark: "墨绿夜色 · 青瓷" },
      palettes: { light: { primary: "#16473e", accent: "#0f8174", background: "#f1f7f5" }, dark: { primary: "#92cbb6", accent: "#52c5ad", background: "#091310" } }
    },
    {
      id: "amber", name: "暖砂金", desc: { light: "暖金 · 米白纸感", dark: "暖棕夜色 · 琥珀" },
      palettes: { light: { primary: "#49351f", accent: "#9f6b17", background: "#faf6ee" }, dark: { primary: "#e2c18b", accent: "#e1b05a", background: "#15110c" } }
    },
    {
      id: "plum", name: "梅子紫", desc: { light: "紫调 · 柔和", dark: "深紫夜色 · 梅子" },
      palettes: { light: { primary: "#3a2a58", accent: "#8058a8", background: "#f6f3fa" }, dark: { primary: "#c4a6e7", accent: "#c092e9", background: "#100d17" } }
    },
    {
      id: "rose", name: "玫瑰红", desc: { light: "玫红 · 温润", dark: "暗酒红 · 玫瑰粉" },
      palettes: { light: { primary: "#57253a", accent: "#b04766", background: "#fbf3f6" }, dark: { primary: "#e2a0b5", accent: "#ee91af", background: "#160d11" } }
    },
    {
      id: "cyan", name: "湖光青", desc: { light: "湖蓝 · 明亮", dark: "深湖蓝 · 青灯" },
      palettes: { light: { primary: "#123d52", accent: "#088291", background: "#f1f8fa" }, dark: { primary: "#8fc8db", accent: "#46c4d4", background: "#081217" } }
    },
    {
      id: "terracotta", name: "赤陶橙", desc: { light: "陶土 · 暖橙", dark: "深陶褐 · 赤陶橙" },
      palettes: { light: { primary: "#4f3020", accent: "#b65427", background: "#faf4ef" }, dark: { primary: "#e4b08e", accent: "#f09a63", background: "#17100c" } }
    },
    {
      id: "graphite", name: "石墨灰", desc: { light: "中性 · 低饱和", dark: "石墨黑 · 冷灰" },
      palettes: { light: { primary: "#2e3b42", accent: "#557785", background: "#f3f6f7" }, dark: { primary: "#c0d0d9", accent: "#79b5c7", background: "#0e1113" } }
    },
    {
      id: "forest", name: "森林绿", desc: { light: "深绿 · 自然", dark: "墨林绿 · 苔光" },
      palettes: { light: { primary: "#203e25", accent: "#588134", background: "#f4f8f1" }, dark: { primary: "#a3c9a0", accent: "#8dbf63", background: "#0b120b" } }
    },
    {
      id: "indigo", name: "电子靛", desc: { light: "靛蓝 · 冷调", dark: "午夜靛 · 电子蓝" },
      palettes: { light: { primary: "#24245a", accent: "#5653c7", background: "#f3f3fb" }, dark: { primary: "#b4b4f0", accent: "#9898ef", background: "#0d0d18" } }
    }
  ];
  const byId = {};
  THEMES.forEach(t => { byId[t.id] = t; });
  let toggle = null, menu = null, initialized = false;

  function validTheme(id) { return typeof id === "string" && Object.prototype.hasOwnProperty.call(byId, id); }
  function validMode(mode) { return mode === "light" || mode === "dark"; }
  function storedTheme() {
    let id = "ocean";
    try {
      const raw = window.localStorage.getItem(KEYS.theme);
      const parsed = raw ? JSON.parse(raw) : null;
      if (validTheme(parsed)) id = parsed;
    } catch (e) { /* keep the default when storage is unavailable */ }
    return id;
  }
  function storedMode() {
    let mode = "light";
    try {
      const raw = window.localStorage.getItem(KEYS.mode);
      const parsed = raw ? JSON.parse(raw) : null;
      if (validMode(parsed)) mode = parsed;
    } catch (e) { /* keep light mode when storage is unavailable */ }
    return mode;
  }
  function currentTheme() {
    const id = document.documentElement.getAttribute("data-theme");
    return validTheme(id) ? id : "ocean";
  }
  function currentMode() {
    const mode = document.documentElement.getAttribute("data-mode");
    return validMode(mode) ? mode : "light";
  }
  function modeLabel(mode) { return MODE_LABELS[validMode(mode) ? mode : "light"]; }

  function buildMenu() {
    const root = document.getElementById("theme-root");
    if (!root || menu) return;
    const options = THEMES.map(t =>
      '<button type="button" class="theme-option" data-theme-choice="' + t.id + '" aria-pressed="false">' +
        '<span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<span class="theme-copy"><strong>' + HW.esc(t.name) + '</strong><small>' + HW.esc(t.desc.light) + '</small></span>' +
        '<span class="theme-check" aria-hidden="true">' + HW.icon("check", "icon-sm") + '</span>' +
      '</button>'
    ).join("");
    const modes = MODES.map(mode =>
      '<button type="button" class="theme-mode-btn" data-theme-mode="' + mode + '" aria-pressed="false" title="' + modeLabel(mode) + '模式">' +
        HW.icon(mode === "dark" ? "moon" : "sun", "icon-sm") +
        '<span>' + modeLabel(mode) + '</span>' +
      '</button>'
    ).join("");
    root.innerHTML = '<section class="theme-menu" id="theme-menu" role="dialog" aria-modal="false" aria-labelledby="theme-menu-title" hidden>' +
      '<div class="theme-menu-head"><div><div class="eyebrow">APPEARANCE</div><h2 id="theme-menu-title">主题颜色与模式</h2><p>浅色、暗色各 10 套配色，点击立即预览；设置只保存在本机浏览器。</p></div>' +
      '<button type="button" class="modal-close" data-theme-close aria-label="关闭主题选择">' + HW.icon("close") + '</button></div>' +
      '<div class="theme-mode-row"><span class="theme-mode-label">颜色模式</span><div class="theme-mode-switch" role="group" aria-label="颜色模式">' + modes + '</div></div>' +
      '<div class="theme-grid" role="group" aria-label="可选主题">' + options + '</div>' +
      '<div class="theme-menu-foot"><span class="theme-current" id="theme-current" role="status">当前：' + HW.esc(modeLabel(currentMode()) + " · " + byId[currentTheme()].name) + '</span><span><kbd>Esc</kbd> 关闭 · 点击页面空白处也会关闭</span></div>' +
    '</section>';
    menu = document.getElementById("theme-menu");
    menu.addEventListener("click", e => {
      const close = e.target.closest("[data-theme-close]");
      if (close) { closeMenu(true); return; }
      const modeBtn = e.target.closest("[data-theme-mode]");
      if (modeBtn) { applyMode(modeBtn.getAttribute("data-theme-mode"), true); return; }
      const choice = e.target.closest("[data-theme-choice]");
      if (choice) applyTheme(choice.getAttribute("data-theme-choice"), true);
    });
  }

  function syncUi() {
    if (!menu || !toggle) return;
    const mode = currentMode();
    const current = currentTheme();
    const theme = byId[current];
    menu.querySelectorAll("[data-theme-mode]").forEach(btn => {
      const on = btn.getAttribute("data-theme-mode") === mode;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    menu.querySelectorAll("[data-theme-choice]").forEach(btn => {
      const t = byId[btn.getAttribute("data-theme-choice")];
      if (!t) return;
      const palette = t.palettes[mode];
      const on = t.id === current;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("aria-label", modeLabel(mode) + "模式：" + t.name + "，" + t.desc[mode]);
      btn.setAttribute("title", modeLabel(mode) + " · " + t.name + " · " + t.desc[mode]);
      const chips = btn.querySelectorAll(".theme-swatch i");
      [palette.primary, palette.accent, palette.background].forEach((color, i) => {
        if (chips[i]) chips[i].style.background = color;
      });
      const desc = btn.querySelector(".theme-copy small");
      if (desc) desc.textContent = t.desc[mode];
    });
    const currentLabel = document.getElementById("theme-current");
    if (currentLabel) currentLabel.textContent = "当前：" + modeLabel(mode) + " · " + theme.name;
    toggle.setAttribute("aria-label", "选择主题与颜色模式，当前：" + modeLabel(mode) + " · " + theme.name + "（浅色、暗色各 10 套）");
    toggle.setAttribute("title", "主题与颜色模式（当前：" + modeLabel(mode) + " · " + theme.name + "）");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mode === "dark" ? theme.palettes.dark.background : theme.palettes.light.primary);
  }

  function applyTheme(id, persist) {
    const next = validTheme(id) ? id : "ocean";
    document.documentElement.setAttribute("data-theme", next);
    if (persist) {
      try { window.localStorage.setItem(KEYS.theme, JSON.stringify(next)); } catch (e) { /* local-only preference; ignore blocked storage */ }
    }
    syncUi();
    return next;
  }

  function applyMode(mode, persist) {
    const next = validMode(mode) ? mode : "light";
    document.documentElement.setAttribute("data-mode", next);
    if (persist) {
      try { window.localStorage.setItem(KEYS.mode, JSON.stringify(next)); } catch (e) { /* local-only preference; ignore blocked storage */ }
    }
    syncUi();
    return next;
  }

  function positionMenu() {
    if (!menu || !toggle) return;
    if (window.matchMedia("(max-width: 600px)").matches) {
      menu.style.top = ""; menu.style.right = ""; menu.style.left = ""; menu.style.bottom = ""; menu.style.maxHeight = "";
      return;
    }
    const rect = toggle.getBoundingClientRect();
    const bar = document.querySelector(".topbar");
    const belowBar = bar ? bar.getBoundingClientRect().bottom : rect.bottom;
    const width = Math.min(390, window.innerWidth - 24);
    let right = window.innerWidth - rect.right;
    right = Math.max(12, Math.min(right, window.innerWidth - width - 12));
    const top = Math.max(12, Math.round(Math.max(rect.bottom, belowBar) + 10));
    menu.style.top = top + "px";
    menu.style.right = right + "px";
    menu.style.left = "auto";
    menu.style.bottom = "auto";
    menu.style.maxHeight = Math.max(220, window.innerHeight - top - 12) + "px";
  }

  function openMenu() {
    if (!menu || !toggle) return;
    if (!menu.hidden) {
      const active = menu.querySelector('[data-theme-choice="' + currentTheme() + '"]');
      if (active) active.focus({ preventScroll: true });
      return;
    }
    menu.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    positionMenu();
    window.requestAnimationFrame(() => {
      const active = menu.querySelector('[data-theme-choice="' + currentTheme() + '"]') || menu.querySelector("[data-theme-choice]");
      if (active) active.focus({ preventScroll: true });
    });
  }

  function closeMenu(restoreFocus) {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  function keydown(e) {
    if (!menu || menu.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); closeMenu(true); return; }
    if (e.key === "Tab") HW.trapFocus(e, menu);
    if ((e.ctrlKey || e.metaKey) && String(e.key || "").toLowerCase() === "k") closeMenu(false);
  }

  function init() {
    if (initialized) return;
    toggle = document.getElementById("theme-toggle");
    if (!toggle) return;
    initialized = true;
    buildMenu();
    if (!menu) return;
    applyMode(storedMode(), false);
    applyTheme(storedTheme(), false);
    toggle.addEventListener("click", () => { if (menu.hidden) openMenu(); else closeMenu(true); });
    document.addEventListener("click", e => {
      if (menu.hidden) return;
      if (!menu.contains(e.target) && !toggle.contains(e.target)) closeMenu(false);
    });
    document.addEventListener("keydown", keydown);
    window.addEventListener("resize", () => { if (menu && !menu.hidden) positionMenu(); });
    window.addEventListener("hashchange", () => closeMenu(false));
    window.addEventListener("storage", e => {
      if (e.key === KEYS.mode) {
        let nextMode = "light";
        try { nextMode = e.newValue ? JSON.parse(e.newValue) : "light"; } catch (err) { nextMode = "light"; }
        applyMode(nextMode, false);
        return;
      }
      if (e.key !== KEYS.theme) return;
      let next = "ocean";
      try { next = e.newValue ? JSON.parse(e.newValue) : "ocean"; } catch (err) { next = "ocean"; }
      applyTheme(validTheme(next) ? next : "ocean", false);
    });
  }

  HW.theme = {
    list: THEMES.map(t => ({
      id: t.id, name: t.name, desc: t.desc.light, descDark: t.desc.dark,
      primary: t.palettes.light.primary, accent: t.palettes.light.accent, background: t.palettes.light.background,
      palettes: { light: Object.assign({}, t.palettes.light), dark: Object.assign({}, t.palettes.dark) }
    })),
    modes: MODES.slice(),
    get: currentTheme,
    set: function (id) { return applyTheme(id, true); },
    getMode: currentMode,
    setMode: function (mode) { return applyMode(mode, true); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
