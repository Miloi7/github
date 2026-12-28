/* Router and boot. Classic script only; works from file://. */
(function () {
  "use strict";
  const HW = window.HW;

  function parseRoute() {
    const raw = (location.hash || "").replace(/^#\/?/, "").replace(/\/+$/, "");
    const qi = raw.indexOf("?");
    const path = qi < 0 ? raw : raw.slice(0, qi);
    const parts = path.split("/").filter(Boolean);
    if (!parts.length || parts[0] === "overview") return { name: "overview", nav: "overview", title: "总览" };
    if (parts[0] === "catalog") {
      const cid = HW.categories[parts[1]] ? parts[1] : "cpu";
      return { name: "catalog", nav: "catalog", cid: cid, title: HW.categories[cid].label + "比价" };
    }
    if (parts[0] === "builder") return { name: "builder", nav: "builder", title: "装机助手" };
    if (parts[0] === "workspace") return { name: "workspace", nav: "workspace", title: "我的工作台" };
    if (["used", "channels", "sources", "audit"].includes(parts[0])) {
      const labels = { used: "二手行情", channels: "渠道说明", sources: "数据来源", audit: "审计记录" };
      return { name: parts[0], nav: parts[0], title: labels[parts[0]] };
    }
    return { name: "overview", nav: "overview", title: "总览" };
  }

  function route() {
    const r = parseRoute();
    if (HW.closeCompare) HW.closeCompare();
    if (HW.closeQuickSearch) HW.closeQuickSearch();
    document.body.classList.remove("modal-open");
    const view = document.getElementById("view");
    try {
      if (r.name === "overview") HW.renderOverview();
      else if (r.name === "catalog") HW.renderCatalog(r.cid);
      else if (r.name === "builder") HW.renderBuilder();
      else if (r.name === "workspace") HW.renderWorkspace();
      else if (r.name === "used") HW.renderUsed();
      else if (r.name === "channels") HW.renderChannels();
      else if (r.name === "sources") HW.renderSources();
      else if (r.name === "audit") HW.renderAudit();
      HW.setNav(r.nav);
      document.title = r.title + " · 电脑硬件工作台";
      window.scrollTo({ top: 0, behavior: "auto" });
      if (view) view.focus({ preventScroll: true });
    } catch (err) {
      console.error(err);
      view.innerHTML = '<div class="empty-state"><div class="empty-icon">' + HW.icon("warning", "icon-xl") + '</div><h3>页面渲染出现问题</h3><p>请刷新页面后重试。若问题持续存在，请检查数据模块是否完整；本页面不依赖任何后端请求。</p><button type="button" class="btn btn-primary" onclick="location.hash=\'#/overview\';location.reload();">返回总览</button></div>';
    }
  }

  if (!location.hash) history.replaceState(null, "", "#/overview");
  const skipLink = document.querySelector(".skip-link");
  if (skipLink) skipLink.addEventListener("click", function (event) {
    event.preventDefault();
    const view = document.getElementById("view");
    if (view) { view.scrollIntoView({ block: "start" }); view.focus({ preventScroll: true }); }
  });
  window.addEventListener("hashchange", route);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", route);
  else route();
})();
