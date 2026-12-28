/* PC build assistant: local compatibility screening and budget estimate.
   All checks use structured fields shipped with the page; no network requests. */
(function () {
  "use strict";
  const HW = window.HW;
  const STORE_KEY = "hw.builder.v1";
  const ORDER = ["cpu", "motherboard", "memory", "gpu", "ssd", "power", "cooler", "case"];
  const INFO = {
    cpu: { label: "CPU 处理器", badge: "CPU", desc: "插槽、核显、TDP 字段" },
    motherboard: { label: "主板", badge: "MB", desc: "插槽、内存代际/槽数、板型、存储接口" },
    memory: { label: "内存", badge: "RAM", desc: "DDR4/DDR5、套装条数" },
    gpu: { label: "显卡", badge: "GPU", desc: "显卡长度、建议电源、供电接口" },
    ssd: { label: "固态硬盘", badge: "SSD", desc: "M.2 / SATA 接口" },
    power: { label: "电源", badge: "PSU", desc: "额定功率、显卡供电接口" },
    cooler: { label: "CPU 散热器", badge: "COOL", desc: "支持平台、风冷高度 / 水冷排规格" },
    case: { label: "机箱", badge: "CASE", desc: "主板板型、显卡限长、散热限高、水冷支持" }
  };
  /* Demo only: these are actual SKUs in this dataset, not a purchase recommendation. */
  const DEMO = {
    cpu: "CPU-1929615", motherboard: "MB-1440303", memory: "RAM-1380988", gpu: "GPU-2130983",
    ssd: "SSD-1425885", power: "PSU-1379618", cooler: "COOL-1424264", case: "CASE-1955966"
  };
  const RECO_PROFILES = {
    office: { label: "办公学习", help: "更重视基础配置、内存/SSD 容量、主板接口与基础显卡；不按游戏帧数排序。", cpuMin: [4, 8], ramMin: 16, vramMin: 4, ssdMin: 1, weights: { cpu: .10, gpu: .04, motherboard: .16, memory: .14, ssd: .20, power: .12, cooler: .08, case: .16 } },
    gaming: { label: "游戏娱乐", help: "用途权重明显偏向显卡，同时保留 6核12线程以上 CPU 与 16GB 以上内存；不代表实测帧数。", cpuMin: [6, 12], ramMin: 16, vramMin: 8, ssdMin: 1, weights: { cpu: .15, gpu: .45, motherboard: .08, memory: .07, ssd: .08, power: .06, cooler: .04, case: .07 } },
    video: { label: "视频剪辑", help: "更重视多核 CPU、32GB 以上内存、显存与 M.2 容量；不代表具体软件跑分。", cpuMin: [6, 12], ramMin: 32, vramMin: 8, ssdMin: 1, weights: { cpu: .22, gpu: .30, motherboard: .08, memory: .14, ssd: .12, power: .06, cooler: .03, case: .05 } },
    design: { label: "设计建模", help: "更重视多核 CPU、显存、32GB 以上内存与 M.2 容量；不代表具体建模/渲染实测。", cpuMin: [6, 12], ramMin: 32, vramMin: 8, ssdMin: 1, weights: { cpu: .20, gpu: .32, motherboard: .10, memory: .14, ssd: .10, power: .06, cooler: .03, case: .05 } }
  };
  const RECO_PRESETS = [[3500, 5500], [5500, 8500], [8500, 13000], [13000, 20000], [20000, 35000]];
  const RECO_MAX_BUDGET = 60000;
  const RECO_DEFAULT = { purpose: "gaming", min: 5500, max: 8500 };
  const recoState = { purpose: RECO_DEFAULT.purpose, min: RECO_DEFAULT.min, max: RECO_DEFAULT.max, minText: String(RECO_DEFAULT.min), maxText: String(RECO_DEFAULT.max), results: null, error: "" };
  const recoResultCache = new Map();
  let recoCatalog = null;
  const recoQualityCache = {};
  const PART_SPECS = {
    cpu: ["插槽", "核心/线程", "核显", "加速/睿频"],
    motherboard: ["CPU插槽", "板型", "内存类型", "存储接口"],
    memory: ["内存代数", "容量/套装", "内存频率", "时序/CL"],
    gpu: ["显卡芯片", "显存容量", "供电接口", "建议电源"],
    ssd: ["容量", "接口类型", "通道/协议", "闪存架构/颗粒"],
    power: ["额定功率", "显卡供电接口", "原生12V-2x6/16pin", "80PLUS认证"],
    cooler: ["散热方式", "支持平台", "热管/冷排", "尺寸"],
    case: ["机箱结构", "适用主板", "显卡限长", "CPU散热限高"]
  };
  const OPTION_FIELDS = {
    cpu: ["插槽", "核心/线程"],
    motherboard: ["CPU插槽", "板型"],
    memory: ["内存代数", "内存频率"],
    gpu: ["显存容量", "供电接口"],
    ssd: ["容量", "接口类型"],
    power: ["额定功率", "显卡供电接口"],
    cooler: ["散热方式", "热管/冷排"],
    case: ["机箱结构", "显卡限长"]
  };
  const state = { parts: emptyParts(), budget: "" };
  let productMaps = {};

  function emptyParts() { const o = {}; ORDER.forEach(cid => { o[cid] = ""; }); return o; }
  function productMap(cid) {
    if (productMaps[cid]) return productMaps[cid];
    const map = {};
    HW.categories[cid].products.forEach(p => { map[p.sku] = p; });
    return (productMaps[cid] = map);
  }
  function product(cid, sku) { return sku ? productMap(cid)[sku] || null : null; }
  function selectedProducts() { const o = {}; ORDER.forEach(cid => { o[cid] = product(cid, state.parts[cid]); }); return o; }
  function saveState() { HW.store.set(STORE_KEY, { parts: state.parts, budget: state.budget }); }
  function loadState() {
    state.parts = emptyParts();
    state.budget = "";
    const saved = HW.store.get(STORE_KEY, null);
    if (!saved || typeof saved !== "object") return;
    ORDER.forEach(cid => {
      const sku = saved.parts && saved.parts[cid];
      if (sku && product(cid, sku)) state.parts[cid] = sku;
    });
    if (typeof saved.budget === "string" || typeof saved.budget === "number") state.budget = String(saved.budget).replace(/[^\d.]/g, "").slice(0, 12);
  }

  /* ---------- small parsers over the workbook fields ---------- */
  function labelSocket(s) {
    return { LGA1700: "LGA 1700", LGA1851: "LGA 1851", AM5: "Socket AM5", AM4: "Socket AM4" }[s] || s || "未核实";
  }
  function normalizeSocket(v) {
    const s = String(v || "").toUpperCase().replace(/\s+/g, "");
    if (/1851/.test(s)) return "LGA1851";
    if (/1700/.test(s)) return "LGA1700";
    if (/AM5/.test(s)) return "AM5";
    if (/AM4/.test(s)) return "AM4";
    return "";
  }
  function numberList(v) {
    const s = String(v || "");
    if (!s || HW.isUnknown(s)) return [];
    return (s.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(n => isFinite(n));
  }
  function firstNumber(v) { const a = numberList(v); return a.length ? a[0] : null; }
  function watts(v) { const m = String(v || "").match(/(\d+(?:\.\d+)?)\s*W/i); return m ? Number(m[1]) : null; }
  function cleanDetails(v, n) { return HW.short(String(v || "未核实").replace(/\s+/g, " "), n || 160); }

  function memoryInfo(mb) {
    const raw = mb.specs["内存类型"] || "";
    const gen = /DDR5/i.test(raw) ? "DDR5" : /DDR4/i.test(raw) ? "DDR4" : "";
    const m = raw.match(/(\d+)\s*[×xX*]\s*DDR[45]\s*DIMM/i);
    const slots = m ? Number(m[1]) : null;
    return { gen: gen, slots: slots, raw: raw };
  }
  function ramInfo(ram) {
    const rawGen = ram.specs["内存代数"] || "";
    const gen = /DDR5/i.test(rawGen) ? "DDR5" : /DDR4/i.test(rawGen) ? "DDR4" : "";
    const texts = [ram.specs["容量/套装"], ram.model].concat(ram.offers.map(o => o.pack)).join(" ");
    let count = null;
    let m = texts.match(/(\d+)\s*[×xX*]\s*\d+(?:\.\d+)?\s*GB/i);
    if (m) count = Number(m[1]);
    if (count === null) {
      m = texts.match(/\d+(?:\.\d+)?\s*GB\s*[×xX*]\s*(\d+)/i);
      if (m) count = Number(m[1]);
    }
    if (count === null && /单条|1\s*条/i.test(texts)) count = 1;
    return { gen: gen, count: count, raw: ram.specs["容量/套装"] || ram.model };
  }

  function formFactor(v) {
    const s = String(v || "").toUpperCase().replace(/[\s_]/g, "");
    if (/E-?ATX|EATX/.test(s)) return "EATX";
    if (/MICRO-?ATX|MICROATX|M-?ATX|MATX/.test(s)) return "MATX";
    if (/MINI-?ITX|MINIITX|ITX/.test(s)) return "ITX";
    if (/(^|[^A-Z])ATX/.test(s)) return "ATX";
    return "";
  }
  function labelForm(f) { return { EATX: "E-ATX", ATX: "ATX", MATX: "Micro ATX", ITX: "Mini-ITX" }[f] || f || "未核实"; }
  function deriveCaseForms(struct) {
    const s = String(struct || "").toUpperCase();
    if (!s || HW.isUnknown(s)) return [];
    if (/EATX|E-ATX/.test(s)) return ["EATX", "ATX", "MATX", "ITX"];
    if (/MATX|M-ATX/.test(s)) return ["MATX", "ITX"];
    if (/ITX/.test(s)) return ["ITX"];
    if (/ATX/.test(s)) return ["ATX", "MATX", "ITX"];
    return [];
  }
  function caseForms(p) {
    const raw = p.specs["适用主板"] || "";
    const forms = [];
    if (raw && !HW.isUnknown(raw)) {
      const u = raw.toUpperCase();
      if (/E-?ATX|EATX/.test(u)) forms.push("EATX");
      if (/M-?ATX|MATX|MICRO[-\s]?ATX/.test(u)) forms.push("MATX");
      if (/MINI[-\s]?ITX|MINIITX|ITX/.test(u)) forms.push("ITX");
      const cleaned = u.replace(/E-?ATX|EATX/g, " ").replace(/M-?ATX|MATX|MICRO[-\s]?ATX/g, " ").replace(/MINI[-\s]?ITX|MINIITX|ITX/g, " ");
      if (/(^|[^A-Z])ATX/.test(cleaned)) forms.push("ATX");
    }
    if (forms.length) return { forms: Array.from(new Set(forms)), fallback: false, basis: "适用主板", raw: raw };
    const derived = deriveCaseForms(p.specs["机箱结构"]);
    if (derived.length) return { forms: derived, fallback: true, basis: "机箱结构推导", raw: p.specs["机箱结构"] || "" };
    return { forms: [], fallback: false, basis: "未核实", raw: raw || p.specs["机箱结构"] || "" };
  }
  function gpuLength(p) { const nums = numberList(p.specs["散热/尺寸"]); return nums.length ? Math.max.apply(null, nums) : null; }
  function caseLimit(p, field) { return firstNumber(p.specs[field]); }

  function caseWater(p) {
    const raw = p.specs["水冷支持"] || "";
    if (!raw || HW.isUnknown(raw)) return { values: [], raw: raw };
    const allowed = [120, 140, 200, 240, 280, 360, 420];
    const values = numberList(raw).filter(n => allowed.indexOf(n) !== -1);
    return { values: Array.from(new Set(values)), raw: raw };
  }
  function waterSupport(p) { return caseWater(p).values; }

  function radiatorSize(p) {
    const hp = String(p.specs["热管/冷排"] || "");
    const model = String(p.model || "");
    const allowed = [120, 140, 200, 240, 280, 360, 420];
    const values = [];
    const fieldRe = /(\d{3})\s*(?:mm)?\s*(?:冷排|水冷)/gi;
    let m;
    while ((m = fieldRe.exec(hp)) !== null) { if (allowed.indexOf(Number(m[1])) !== -1) values.push(Number(m[1])); }
    numberList(model).forEach(n => { if (allowed.indexOf(n) !== -1) values.push(n); });
    let radFromDim = null;
    const dims = numberList(p.specs["尺寸"]);
    if (dims.length) {
      const max = Math.max.apply(null, dims);
      if (max >= 450) radFromDim = 420;
      else if (max >= 370) radFromDim = 360;
      else if (max >= 300) radFromDim = 280;
      else if (max >= 245) radFromDim = 240;
      else if (max >= 185) radFromDim = 200;
      else if (max >= 135) radFromDim = 140;
      else radFromDim = 120;
    }
    const uniq = Array.from(new Set(values));
    if (!uniq.length && radFromDim) uniq.push(radFromDim);
    return { values: uniq, rad: uniq.length ? Math.max.apply(null, uniq) : null, conflict: uniq.length > 1, fromDimension: !values.length && !!radFromDim };
  }
  function isAio(p) { return /水冷/.test(p.specs["散热方式"] || "") || /冷排/.test(p.specs["热管/冷排"] || ""); }
  function coolerGeometry(p) {
    if (isAio(p)) {
      const r = radiatorSize(p);
      return { type: "aio", rad: r.rad, values: r.values, conflict: r.conflict, fromDimension: r.fromDimension, reason: r.rad == null ? "冷排规格未核实或无法解析" : "" };
    }
    const dims = numberList(p.specs["尺寸"]);
    if (!dims.length) return { type: "air", height: null, reason: "风冷尺寸未核实或无法解析" };
    if (Math.max.apply(null, dims) > 400) return { type: "air", height: null, reason: "尺寸字段疑似异常（超过400mm）" };
    const low = /AXP|下压|卧式|矮版|LP|ITX/i.test(p.model + " " + p.brand);
    return { type: "air", height: low ? Math.min.apply(null, dims) : Math.max.apply(null, dims), low: low, reason: "" };
  }
  function hasIgpu(p) {
    const v = String(p.specs["核显"] || "");
    if (!v || HW.isUnknown(v)) return null;
    if (/^(无|不支持)/.test(v)) return false;
    return true;
  }
  function ssdBus(p) {
    const v = String(p.specs["接口类型"] || "");
    if (/M\.2/i.test(v)) return "M.2";
    if (/SATA/i.test(v)) return "SATA";
    return "";
  }
  function boardStorage(p) {
    const raw = String(p.specs["存储接口"] || "");
    if (!raw || HW.isUnknown(raw)) return { ok: false, raw: raw, m2: false, sata: false };
    return { ok: true, raw: raw, m2: /M\.2/i.test(raw), sata: /SATA/i.test(raw) };
  }
  function gpuPowerNeed(p) {
    const raw = String(p.specs["供电接口"] || "");
    const out = { ok: false, raw: raw, pin8: 0, pin6: 0, pin16: 0, unknown: [] };
    if (!raw || HW.isUnknown(raw)) return out;
    raw.toLowerCase().replace(/\s+/g, "").split(/[+＋]/).filter(Boolean).forEach(token => {
      if (/^8pin$/.test(token)) out.pin8++;
      else if (/^6pin$/.test(token)) out.pin6++;
      else if (/^(?:16pin|12v-?2x6|12vhpwr)$/.test(token)) out.pin16++;
      else out.unknown.push(token);
    });
    out.ok = !out.unknown.length && (out.pin8 + out.pin6 + out.pin16) > 0;
    return out;
  }
  function psuPowerPorts(p) {
    const raw8 = String(p.specs["显卡供电接口"] || "");
    const raw16 = String(p.specs["原生12V-2x6/16pin"] || "");
    let pin8 = null, pin16 = null;
    if (raw8 && !HW.isUnknown(raw8)) {
      const compact = raw8.replace(/\s+/g, "");
      const m = compact.match(/8pin[^0-9]{0,4}(\d+)个/i) || compact.match(/(\d+)个8pin/i);
      if (m) pin8 = Number(m[1]);
    }
    if (raw16 && !HW.isUnknown(raw16)) {
      const m = raw16.replace(/\s+/g, "").match(/^(\d+)个/);
      if (m) pin16 = Number(m[1]);
    }
    return { pin8: pin8, pin16: pin16, raw8: raw8, raw16: raw16 };
  }

  function coolerSocketStatus(cooler, socket) {
    const raw = String(cooler.specs["支持平台"] || "");
    if (!raw || HW.isUnknown(raw)) return { status: "warn", reason: "散热器“支持平台”未核实，需查官网扣具列表" };
    const u = " " + raw.toUpperCase().replace(/\s+/g, "").replace(/AM5\/4(?![0-9])/g, "AM5/AM4") + " ";
    if (socket === "LGA1700") {
      return /1700|17XX/.test(u) ? { status: "pass", reason: "" } : { status: "fail", reason: "支持平台中未列出 LGA 1700 / 17XX" };
    }
    if (socket === "LGA1851") {
      if (/1851/.test(u)) return { status: "pass", reason: "" };
      if (/1700|17XX/.test(u)) return { status: "warn", reason: "仅列出 LGA 1700 等旧平台，未明确列出 LGA 1851；需确认扣具版本" };
      return { status: "fail", reason: "支持平台中未列出 LGA 1851" };
    }
    if (socket === "AM5") {
      if (/AM5/.test(u)) return { status: "pass", reason: "" };
      if (/AM4/.test(u)) return { status: "warn", reason: "仅列出 AM4，未明确列出 AM5；需确认扣具与厂商兼容说明" };
      return { status: "fail", reason: "支持平台中未列出 AM5" };
    }
    if (socket === "AM4") {
      if (/AM4/.test(u)) return { status: "pass", reason: "" };
      if (/AM5/.test(u)) return { status: "warn", reason: "仅列出 AM5，未明确列出 AM4；需确认扣具" };
      return { status: "fail", reason: "支持平台中未列出 AM4" };
    }
    return { status: "warn", reason: "CPU 插槽未核实，无法检查散热器扣具" };
  }

  /* ---------- compatibility rules ---------- */
  function buildChecks(P) {
    const out = [];
    function add(label, status, detail, id) { out.push({ id: id, label: label, status: status, detail: detail }); }

    /* 1 CPU socket vs motherboard socket */
    if (!P.cpu || !P.motherboard) add("CPU 插槽 ↔ 主板插槽", "wait", "请选择 CPU 与主板。", "socket");
    else {
      const a = normalizeSocket(P.cpu.specs["插槽"]), b = normalizeSocket(P.motherboard.specs["CPU插槽"]);
      if (!a || !b) add("CPU 插槽 ↔ 主板插槽", "warn", "插槽字段未核实或无法解析（CPU：" + cleanDetails(P.cpu.specs["插槽"], 60) + "；主板：" + cleanDetails(P.motherboard.specs["CPU插槽"], 60) + "），请查厂商规格。", "socket");
      else if (a === b) add("CPU 插槽 ↔ 主板插槽", "pass", labelSocket(a) + " 一致。", "socket");
      else add("CPU 插槽 ↔ 主板插槽", "fail", "CPU 为 " + labelSocket(a) + "，主板为 " + labelSocket(b) + "，不能直接安装。", "socket");
    }

    /* 2 memory generation and module count */
    if (!P.motherboard || !P.memory) add("内存代际与槽位 ↔ 主板", "wait", "请选择主板与内存。", "memory");
    else {
      const m = memoryInfo(P.motherboard), r = ramInfo(P.memory);
      if (!m.gen || !r.gen) add("内存代际与槽位 ↔ 主板", "warn", "主板内存类型或内存代数未核实（主板：" + cleanDetails(m.raw, 70) + "；内存：" + cleanDetails(r.raw, 70) + "）。", "memory");
      else if (m.gen !== r.gen) add("内存代际与槽位 ↔ 主板", "fail", "主板支持 " + m.gen + "，内存为 " + r.gen + "，代数不匹配。", "memory");
      else if (m.slots === null) add("内存代际与槽位 ↔ 主板", "warn", "代际一致（" + m.gen + "），但主板 DIMM 槽数未能解析（" + cleanDetails(m.raw, 80) + "）。", "memory");
      else if (r.count === null) add("内存代际与槽位 ↔ 主板", "warn", "代际一致（" + m.gen + "），主板 " + m.slots + " 槽；内存套装条数未能解析，请核包装。", "memory");
      else if (r.count > m.slots) add("内存代际与槽位 ↔ 主板", "fail", "内存套装 " + r.count + " 条，主板仅 " + m.slots + " 个 DIMM 槽。", "memory");
      else add("内存代际与槽位 ↔ 主板", "pass", "主板 " + m.gen + " / " + m.slots + " 槽；内存 " + r.gen + " 套装 " + r.count + " 条，可安装。", "memory");
    }

    /* 3 board form factor vs case */
    if (!P.motherboard || !P.case) add("主板板型 ↔ 机箱", "wait", "请选择主板与机箱。", "form");
    else {
      const f = formFactor(P.motherboard.specs["板型"]), c = caseForms(P.case);
      if (!f) add("主板板型 ↔ 机箱", "warn", "主板板型未核实（" + cleanDetails(P.motherboard.specs["板型"], 70) + "）。", "form");
      else if (!c.forms.length) add("主板板型 ↔ 机箱", "warn", "机箱适用主板未核实，且无法由机箱结构推导。", "form");
      else if (c.forms.indexOf(f) !== -1) add("主板板型 ↔ 机箱", "pass", labelForm(f) + " 在机箱支持范围（" + c.forms.map(labelForm).join(" / ") + "）。" + (c.fallback ? "注：适用主板未核实，此项由机箱结构推导。" : ""), "form");
      else add("主板板型 ↔ 机箱", "fail", "主板为 " + labelForm(f) + "，机箱仅支持 " + c.forms.map(labelForm).join(" / ") + "。", "form");
    }

    /* 4 GPU length vs case limit */
    if (!P.gpu || !P.case) add("显卡长度 ↔ 机箱限长", "wait", "请选择显卡与机箱。", "gpu-length");
    else {
      const len = gpuLength(P.gpu), limit = caseLimit(P.case, "显卡限长");
      if (len === null) add("显卡长度 ↔ 机箱限长", "warn", "显卡尺寸未核实或无法解析；请查显卡与机箱官网尺寸。", "gpu-length");
      else if (limit === null) add("显卡长度 ↔ 机箱限长", "warn", "机箱显卡限长未核实；请查机箱官网。", "gpu-length");
      else if (len <= limit) add("显卡长度 ↔ 机箱限长", "pass", "显卡最长边 " + HW.number(len) + "mm ≤ 机箱限长 " + HW.number(limit) + "mm（未检查厚度、越肩与前置风扇/冷排占位）。", "gpu-length");
      else add("显卡长度 ↔ 机箱限长", "fail", "显卡最长边 " + HW.number(len) + "mm > 机箱限长 " + HW.number(limit) + "mm。实际安装还要扣除前置风扇/冷排占位。", "gpu-length");
    }

    /* 5 cooler socket support */
    if (!P.cooler || !P.cpu) add("散热器扣具 ↔ CPU 平台", "wait", "请选择 CPU 与散热器。", "cooler-socket");
    else {
      const socket = normalizeSocket(P.cpu.specs["插槽"]);
      if (!socket) add("散热器扣具 ↔ CPU 平台", "warn", "CPU 插槽未核实，无法检查散热器扣具。", "cooler-socket");
      else {
        const r = coolerSocketStatus(P.cooler, socket);
        if (r.status === "pass") add("散热器扣具 ↔ CPU 平台", "pass", "支持平台包含 " + labelSocket(socket) + "。", "cooler-socket");
        else if (r.status === "fail") add("散热器扣具 ↔ CPU 平台", "fail", r.reason + "（原文：" + cleanDetails(P.cooler.specs["支持平台"], 100) + "）。", "cooler-socket");
        else add("散热器扣具 ↔ CPU 平台", "warn", r.reason + "（原文：" + cleanDetails(P.cooler.specs["支持平台"], 100) + "）。", "cooler-socket");
      }
    }

    /* 6 cooler height or radiator support vs case */
    if (!P.cooler || !P.case) add("散热器空间 ↔ 机箱", "wait", "请选择散热器与机箱。", "cooler-space");
    else {
      const geo = coolerGeometry(P.cooler);
      if (geo.type === "aio") {
        const water = caseWater(P.case);
        if (geo.rad === null) add("散热器空间 ↔ 机箱", "warn", "冷排规格" + geo.reason + "，无法与机箱水冷支持比对。", "cooler-space");
        else if (!water.values.length) add("散热器空间 ↔ 机箱", "warn", "机箱水冷支持未核实；所选冷排为 " + geo.rad + "mm，请查机箱说明书。", "cooler-space");
        else if (geo.conflict) add("散热器空间 ↔ 机箱", "warn", "冷排规格字段不一致（检测到 " + geo.values.join(" / ") + "mm），按较大 " + geo.rad + "mm 检查；机箱列出 " + water.values.join(" / ") + "mm。安装前必须核对型号/版本与说明书。", "cooler-space");
        else if (water.values.indexOf(geo.rad) !== -1) add("散热器空间 ↔ 机箱", "pass", "冷排 " + geo.rad + "mm 在机箱水冷支持范围（" + water.values.join(" / ") + "mm）。未检查冷排厚度、风扇/冷头与内存避让。", "cooler-space");
        else add("散热器空间 ↔ 机箱", "fail", "冷排 " + geo.rad + "mm，机箱水冷支持仅列出 " + water.values.join(" / ") + "mm。", "cooler-space");
      } else {
        const limit = caseLimit(P.case, "CPU散热限高");
        if (geo.height === null) add("散热器空间 ↔ 机箱", "warn", geo.reason + "，无法比对机箱限高。", "cooler-space");
        else if (limit === null) add("散热器空间 ↔ 机箱", "warn", "机箱 CPU 散热限高未核实；所选风冷近似高度 " + HW.number(geo.height) + "mm。", "cooler-space");
        else if (geo.height <= limit) add("散热器空间 ↔ 机箱", "pass", "风冷近似高度 " + HW.number(geo.height) + "mm ≤ 机箱限高 " + HW.number(limit) + "mm（" + (geo.low ? "按小尺寸边近似" : "按最大边近似") + "，以厂商尺寸为准）。", "cooler-space");
        else add("散热器空间 ↔ 机箱", "fail", "风冷近似高度 " + HW.number(geo.height) + "mm > 机箱限高 " + HW.number(limit) + "mm（" + (geo.low ? "按小尺寸边近似" : "按最大边近似") + "；务必复核厂商尺寸）。", "cooler-space");
      }
    }

    /* 7 GPU recommended PSU vs rated wattage */
    if (!P.gpu || !P.power) add("电源额定功率 ↔ 显卡建议电源", "wait", "请选择显卡与电源。", "psu");
    else {
      const rec = watts(P.gpu.specs["建议电源"]), rated = watts(P.power.specs["额定功率"]);
      if (rec === null) add("电源额定功率 ↔ 显卡建议电源", "warn", "显卡建议电源未核实；请查显卡官网。所选电源额定 " + (rated === null ? "未核实" : HW.number(rated) + "W") + "。", "psu");
      else if (rated === null) add("电源额定功率 ↔ 显卡建议电源", "warn", "电源额定功率未核实；显卡建议 " + HW.number(rec) + "W。", "psu");
      else if (rated >= rec) add("电源额定功率 ↔ 显卡建议电源", "pass", "电源额定 " + HW.number(rated) + "W ≥ 显卡建议 " + HW.number(rec) + "W（高 " + HW.number(rated - rec) + "W）。仅按建议电源口径，未计算整机峰值与瞬时功耗。", "psu");
      else add("电源额定功率 ↔ 显卡建议电源", "fail", "电源额定 " + HW.number(rated) + "W < 显卡建议 " + HW.number(rec) + "W。", "psu");
    }

    /* 8 GPU power connectors vs PSU reported ports. This is a conservative reminder, never a hard fail. */
    if (!P.gpu || !P.power) add("电源显卡接口 ↔ 显卡供电", "wait", "请选择显卡与电源。", "gpu-power");
    else {
      const need = gpuPowerNeed(P.gpu), ports = psuPowerPorts(P.power), issues = [];
      if (!need.ok) {
        const rawNeed = cleanDetails(need.raw, 80);
        const unsupported = need.unknown.length ? "；无法解析的标注：" + cleanDetails(need.unknown.join(" + "), 40) : "";
        add("电源显卡接口 ↔ 显卡供电", "warn", "显卡供电接口未核实或无法解析（原文：" + rawNeed + unsupported + "）。无法核对电源接口数量，请查显卡与电源原装线材说明。", "gpu-power");
      } else {
        if (need.pin6) issues.push("显卡原始字段含 6pin，而电源字段只统计 8Pin 显卡供电接口，无法核对 6pin 原装模组线");
        if (need.pin8) {
          if (ports.pin8 === null) issues.push("显卡标注 8pin × " + need.pin8 + "，但电源“显卡供电接口”未核实或未能解析");
          else if (ports.pin8 < need.pin8) issues.push("电源标注 8Pin 显卡接口 " + ports.pin8 + " 个，少于显卡标注的 " + need.pin8 + " 个");
        }
        if (need.pin16) {
          if (ports.pin16 === null) issues.push("显卡标注 16pin / 12V-2x6 × " + need.pin16 + "，但电源“原生 12V-2x6/16pin”数量未核实");
          else if (ports.pin16 < need.pin16) issues.push("电源标注原生 12V-2x6/16pin " + ports.pin16 + " 个，少于显卡标注的 " + need.pin16 + " 个");
        }
        if (issues.length) {
          add("电源显卡接口 ↔ 显卡供电", "warn", issues.join("；") + "。这可能是字段未列全，或可用原装转接线解决，不能仅据此判定不能安装；请核对显卡与电源的线材说明，不建议使用来源不明的转接或一分二线。", "gpu-power");
        } else {
          const gpuBits = [];
          if (need.pin8) gpuBits.push("8pin × " + need.pin8);
          if (need.pin16) gpuBits.push("16pin / 12V-2x6 × " + need.pin16);
          const psuBits = [];
          if (need.pin8) psuBits.push("8Pin 显卡接口 " + ports.pin8 + " 个");
          if (need.pin16) psuBits.push("原生 12V-2x6/16pin " + ports.pin16 + " 个");
          add("电源显卡接口 ↔ 显卡供电", "pass", "显卡标注 " + gpuBits.join("、") + "；电源标注 " + psuBits.join("、") + "，数量满足本次保守核对。未核对单路功率、瞬时功耗、接口版本、线材电流规格与实际插头状态，也不能据此替代电源说明书。", "gpu-power");
        }
      }
    }

    /* 9 SSD interface vs motherboard storage headers */
    if (!P.ssd || !P.motherboard) add("SSD 接口 ↔ 主板存储接口", "wait", "请选择 SSD 与主板。", "ssd");
    else {
      const bus = ssdBus(P.ssd), storage = boardStorage(P.motherboard);
      if (!bus) add("SSD 接口 ↔ 主板存储接口", "warn", "SSD 接口类型未核实（" + cleanDetails(P.ssd.specs["接口类型"], 80) + "）。", "ssd");
      else if (!storage.ok) add("SSD 接口 ↔ 主板存储接口", "warn", "主板存储接口未核实；所选 SSD 为 " + bus + "。", "ssd");
      else if (bus === "M.2") {
        if (storage.m2) add("SSD 接口 ↔ 主板存储接口", "pass", "SSD 为 M.2；主板标注含 M.2（" + cleanDetails(storage.raw, 90) + "）。未核对 PCIe 代数、M.2 长度与通道共享。", "ssd");
        else add("SSD 接口 ↔ 主板存储接口", "fail", "SSD 为 M.2，但主板存储接口未列出 M.2（" + cleanDetails(storage.raw, 90) + "）。", "ssd");
      } else {
        if (storage.sata) add("SSD 接口 ↔ 主板存储接口", "pass", "SSD 为 SATA；主板标注含 SATA。", "ssd");
        else add("SSD 接口 ↔ 主板存储接口", "fail", "SSD 为 SATA，但主板存储接口未列出 SATA。", "ssd");
      }
    }

    /* 10 Extra reminder: CPU iGPU / discrete GPU. */
    if (!P.cpu) add("CPU 核显 / 独立显卡", "wait", "请选择 CPU；如 CPU 无核显，还需选择独立显卡。", "igpu");
    else {
      const ig = hasIgpu(P.cpu);
      if (ig === null) add("CPU 核显 / 独立显卡", "warn", "CPU 核显字段未核实；若该型号无核显且不选独显，将无法提供视频输出。", "igpu");
      else if (ig && P.gpu) add("CPU 核显 / 独立显卡", "pass", "CPU 带核显，已选独立显卡；独显可提供显示输出。", "igpu");
      else if (ig) add("CPU 核显 / 独立显卡", "pass", "CPU 带核显，可不配独立显卡。", "igpu");
      else if (P.gpu) add("CPU 核显 / 独立显卡", "pass", "CPU 无核显，已选独立显卡。", "igpu");
      else add("CPU 核显 / 独立显卡", "warn", "该 CPU 未标注核显，且尚未选独立显卡；若需视频输出，应加独立显卡（或用原有独显）。", "igpu");
    }
    return out;
  }

  /* ---------- prices and budget ---------- */
  function primaryForBudget(scope) {
    if (scope.market.length) return { group: "market", label: "A/B 当前观察", range: HW.ranges(scope.market) };
    if (scope.reference.length) return { group: "reference", label: "C 数据库/经销商参考", range: HW.ranges(scope.reference) };
    return null;
  }
  function budgetAnalysis(parts) {
    const source = parts || state.parts;
    const items = [], excluded = [];
    let low = 0, high = 0, marketCount = 0, referenceCount = 0;
    let selectedCount = 0;
    ORDER.forEach(cid => {
      const p = product(cid, source[cid]);
      if (!p) return;
      selectedCount++;
      const scope = HW.scopeInfo(p.offers, false), cur = primaryForBudget(scope);
      if (!cur || !cur.range) { excluded.push({ cid: cid, p: p, scope: scope }); return; }
      items.push({ cid: cid, p: p, scope: scope, group: cur.group, label: cur.label, range: cur.range });
      low += cur.range.low; high += cur.range.high;
      if (cur.group === "market") marketCount++; else referenceCount++;
    });
    return { items: items, excluded: excluded, low: low, high: high, marketCount: marketCount, referenceCount: referenceCount, selectedCount: selectedCount };
  }
  function targetInfo(a) {
    const raw = String(state.budget || "").trim();
    if (raw === "") return null;
    const target = Number(raw);
    if (!isFinite(target) || target < 0) return { invalid: true, label: "目标预算" };
    if (!a.items.length) return { target: target, tone: "neutral", text: "目标预算 " + HW.money(target) + "；尚无可估算配件。" };
    if (target < a.low) return { target: target, tone: "warn", text: "目标预算低于当前估算下限 " + HW.money(a.low - target) + "。" };
    if (target > a.high) return { target: target, tone: "neutral", text: "目标预算高于当前估算上限 " + HW.money(target - a.high) + "。" };
    return { target: target, tone: "pass", text: "目标预算落在当前估算区间内。" };
  }
  function powerAnchors(P) {
    function take(p, field) {
      if (!p) return "";
      const raw = p.specs[field];
      return raw && !HW.isUnknown(raw) ? cleanDetails(raw, 100) : "未核实";
    }
    return { cpu: take(P.cpu, "TDP/最大加速功耗"), gpu: take(P.gpu, "最大功耗") };
  }

  /* ---------- local rule recommender (no AI, no network) ---------- */
  function recoPrice(p) {
    const scope = HW.scopeInfo(p.offers, false);
    if (!scope || !scope.range || scope.primaryGroup === "history") return null;
    const low = Number(scope.range.low), high = Number(scope.range.high);
    if (!isFinite(low) || !isFinite(high) || high < low) return null;
    return { group: scope.primaryGroup, low: low, high: high };
  }
  function recoCpuFeature(p) {
    const coreRaw = String((p.facets && p.facets.cpu_cores) || p.specs["核心/线程"] || "");
    const m = coreRaw.match(/(\d+)核(?:心)?\s*\/?\s*(\d+)线程/);
    const socket = normalizeSocket((p.facets && p.facets.cpu_socket) || p.specs["插槽"]);
    const igpu = (p.facets && p.facets.cpu_igpu) ? p.facets.cpu_igpu === "带核显" : hasIgpu(p) === true;
    return {
      socket: socket, cores: m ? Number(m[1]) : 0, threads: m ? Number(m[2]) : 0,
      boost: firstNumber(p.specs["加速/睿频"]) || 0, cache: firstNumber(p.specs["三级缓存"]) || 0,
      igpu: igpu, maxW: (function () { const n = numberList(p.specs["TDP/最大加速功耗"]); return n.length ? Math.max.apply(null, n) : null; })()
    };
  }
  function recoGpuFeature(p) {
    return {
      vram: firstNumber((p.facets && p.facets.gpu_vram) || p.specs["显存容量"]) || 0,
      bus: firstNumber(p.specs["显存位宽"]) || 0, memType: (p.facets && p.facets.gpu_memtype) || "", streams: firstNumber(p.specs["流处理器"]) || 0,
      rec: watts(p.specs["建议电源"]), length: gpuLength(p), need: gpuPowerNeed(p), maxW: firstNumber(p.specs["最大功耗"]) || null
    };
  }
  function recoBoardFeature(p) {
    const chip = String((p.facets && p.facets.mb_chipset) || p.specs["主芯片组"] || "");
    let chipTier = 1;
    if (/[ZX]\d{3,4}/i.test(chip)) chipTier = 4; else if (/B\d{3,4}/i.test(chip)) chipTier = 2; else if (/[HA]\d{3,4}/i.test(chip)) chipTier = 1.2;
    const storage = String(p.specs["存储接口"] || "");
    let m2 = 0;
    const re = /(\d+)\s*[×xX*]\s*M\.2/g; let m;
    while ((m = re.exec(storage)) !== null) m2 += Number(m[1]) || 0;
    if (!m2 && boardStorage(p).m2) m2 = 1;
    const mem = memoryInfo(p);
    return {
      socket: normalizeSocket((p.facets && p.facets.mb_socket) || p.specs["CPU插槽"]), memGen: mem.gen, slots: mem.slots,
      form: formFactor((p.facets && p.facets.mb_form) || p.specs["板型"]), m2: m2, chipTier: chipTier, chipset: chip,
      wifi: /无线|WIFI|Wi-Fi/i.test(String(p.specs["无线/蓝牙"] || ""))
    };
  }
  function recoRamFeature(p) {
    const info = ramInfo(p);
    return {
      gen: (p.facets && p.facets.ram_gen) || info.gen, cap: firstNumber((p.facets && p.facets.ram_capacity) || p.specs["容量/套装"]) || 0,
      freq: firstNumber((p.facets && p.facets.ram_freq) || p.specs["内存频率"]) || 0, count: info.count, ddr5: /DDR5/.test((p.facets && p.facets.ram_gen) || info.gen || "")
    };
  }
  function recoSsdFeature(p) {
    const rawCap = String((p.facets && p.facets.ssd_capacity) || p.specs["容量"] || "");
    const cap = /TB/i.test(rawCap) ? (firstNumber(rawCap) || 0) * 1024 : (firstNumber(rawCap) || 0);
    const protocol = String((p.facets && p.facets.ssd_protocol) || "");
    return {
      cap: cap, bus: ssdBus(p), protocol: /5\.0|4\.0\/5\.0/.test(protocol) ? 4 : /4\.0/.test(protocol) ? 3 : /3\.0/.test(protocol) ? 2 : 1,
      flash: (p.facets && p.facets.ssd_flash) || ""
    };
  }
  function recoPsuFeature(p) {
    const ports = psuPowerPorts(p);
    return {
      watt: watts(p.specs["额定功率"]) || 0, cert: (p.facets && p.facets.psu_plus) || "",
      modular: (p.facets && p.facets.psu_modular) || "", pin8: ports.pin8, pin16: ports.pin16
    };
  }
  function recoCoolerFeature(p) {
    const geo = coolerGeometry(p), spec = String((p.facets && p.facets.cooler_spec) || p.specs["热管/冷排"] || "");
    const m = spec.match(/(\d+)\s*(?:热管|个)/);
    return { geo: geo, heatPipes: m ? Number(m[1]) : (firstNumber(spec) || 0) };
  }
  function recoCaseFeature(p) {
    return {
      forms: caseForms(p).forms, gpuLimit: caseLimit(p, "显卡限长"), coolerLimit: caseLimit(p, "CPU散热限高"),
      water: caseWater(p).values
    };
  }
  function recoFeature(cid, p) {
    if (cid === "cpu") return recoCpuFeature(p);
    if (cid === "motherboard") return recoBoardFeature(p);
    if (cid === "memory") return recoRamFeature(p);
    if (cid === "gpu") return recoGpuFeature(p);
    if (cid === "ssd") return recoSsdFeature(p);
    if (cid === "power") return recoPsuFeature(p);
    if (cid === "cooler") return recoCoolerFeature(p);
    return recoCaseFeature(p);
  }
  function recoGpuPass(item) {
    const f = item.f;
    return f.need.ok && !f.need.pin6 && (f.need.pin8 + f.need.pin16) > 0 && f.rec !== null && f.length !== null;
  }
  function recoCatalogData() {
    if (recoCatalog) return recoCatalog;
    const catalog = {};
    ORDER.forEach(cid => {
      const items = [], bySku = {};
      HW.categories[cid].products.forEach(p => {
        const price = recoPrice(p);
        if (!price) return;
        const item = { cid: cid, sku: p.sku, p: p, price: price, f: recoFeature(cid, p) };
        items.push(item); bySku[item.sku] = item;
      });
      catalog[cid] = { items: items, bySku: bySku };
    });
    catalog.gpuPass = catalog.gpu.items.filter(recoGpuPass);
    catalog.priceRank = {};
    ORDER.forEach(cid => {
      const its = catalog[cid].items;
      const vals = its.map(x => Math.log(Math.max(1, x.price.low)));
      const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      const map = {};
      its.forEach(x => { map[x.sku] = max > min ? (Math.log(Math.max(1, x.price.low)) - min) / (max - min) : 0.5; });
      catalog.priceRank[cid] = map;
    });
    recoCatalog = catalog;
    return catalog;
  }
  function recoNormalize(items, valueOf) {
    const out = {};
    if (!items.length) return out;
    const vals = items.map(valueOf);
    const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    items.forEach(x => { out[x.sku] = max > min ? (valueOf(x) - min) / (max - min) : 0.5; });
    return out;
  }
  function recoCpuRaw(profileName, f) {
    if (profileName === "office") return f.cores * 1.0 + f.threads * .15 + f.boost * 4 + f.cache * .12;
    if (profileName === "gaming") return f.boost * 20 + f.cache * .9 + f.cores * .5 + f.threads * .1;
    if (profileName === "video") return f.cores * 5 + f.threads * 1.2 + f.boost * 5 + f.cache * .4;
    return f.cores * 4 + f.threads * 1.3 + f.boost * 5 + f.cache * .45;
  }
  function recoGpuRaw(profileName, f) {
    const mem = { GDDR7: 10, GDDR6X: 8, GDDR6: 7 }[f.memType] || 5;
    if (profileName === "office") return 1;
    if (profileName === "gaming") return f.vram * 6 + f.bus / 24 + mem + f.streams / 512;
    if (profileName === "video") return f.vram * 9 + f.bus / 24 + mem - 2 + f.streams / 700;
    return f.vram * 7 + f.bus / 24 + mem - 2 + f.streams / 700;
  }
  function recoQualityMaps(profileName) {
    if (recoQualityCache[profileName]) return recoQualityCache[profileName];
    const catalog = recoCatalogData(), profile = RECO_PROFILES[profileName], Q = {};
    const cpuEligible = catalog.cpu.items.filter(x => x.f.cores >= profile.cpuMin[0] && x.f.threads >= profile.cpuMin[1]);
    const cpuSpec = recoNormalize(cpuEligible, x => recoCpuRaw(profileName, x.f));
    const gpuSpec = recoNormalize(catalog.gpuPass, x => recoGpuRaw(profileName, x.f));
    Q.cpu = {};
    catalog.cpu.items.forEach(x => {
      const raw = cpuSpec[x.sku] == null ? 0 : cpuSpec[x.sku], pr = catalog.priceRank.cpu[x.sku];
      Q.cpu[x.sku] = profileName === "office" ? raw * .55 + pr * .15 + (x.f.igpu ? .25 : 0) : raw * .78 + pr * .22;
    });
    Q.gpu = {};
    catalog.gpuPass.forEach(x => {
      const raw = gpuSpec[x.sku] == null ? 0 : gpuSpec[x.sku], pr = catalog.priceRank.gpu[x.sku];
      Q.gpu[x.sku] = profileName === "office" ? (1 - pr) * .2 : profileName === "gaming" ? raw * .6 + pr * .4 : raw * .65 + pr * .35;
    });
    Q.motherboard = recoNormalize(catalog.motherboard.items, x => x.f.m2 * 2 + (x.f.slots >= 4 ? 2 : 0) + (x.f.wifi ? 4 : 0) + x.f.chipTier * 2 + (x.f.form === "ATX" ? 1 : 0) + catalog.priceRank.motherboard[x.sku] * 1.5);
    Q.memory = recoNormalize(catalog.memory.items, x => {
      const capCap = profileName === "office" || profileName === "gaming" ? 32 : 64;
      return Math.min(x.f.cap, capCap) / 8 + x.f.freq / 1000 * 1.8 + (x.f.count >= 2 ? 2 : 0) + (x.f.ddr5 ? 1 : 0);
    });
    Q.ssd = recoNormalize(catalog.ssd.items, x => {
      const capCap = profileName === "office" || profileName === "gaming" ? 2048 : 4096;
      return Math.min(x.f.cap, capCap) / 1024 * 10 + x.f.protocol * 2 + (x.f.flash === "TLC" ? 2 : x.f.flash === "QLC" ? 0 : 1);
    });
    Q.power = recoNormalize(catalog.power.items, x => ({ "钛金牌": 5, "白金牌": 4.5, "金牌": 4, "银牌": 3, "铜牌": 2, "未核实": 1.5 }[x.f.cert] || 1) + ({ "全模组": 3, "模组（未细分）": 2.5, "非模组": 1.5 }[x.f.modular] || 1));
    Q.cooler = recoNormalize(catalog.cooler.items, x => {
      const g = x.f.geo;
      return g.type === "air" ? (x.f.heatPipes ? x.f.heatPipes * .45 : 0) + 1.5 : (g.rad || 0) / 100 + 1;
    });
    Q.case = recoNormalize(catalog.case.items, x => x.f.forms.length * 2 + (x.f.gpuLimit || 0) / 100 + (x.f.coolerLimit || 0) / 50 + x.f.water.length);
    recoQualityCache[profileName] = Q;
    return Q;
  }
  function recoEligible(profileName) {
    const catalog = recoCatalogData(), profile = RECO_PROFILES[profileName];
    const cpu = catalog.cpu.items.filter(x => x.f.socket && x.f.cores >= profile.cpuMin[0] && x.f.threads >= profile.cpuMin[1]);
    const motherboard = catalog.motherboard.items.filter(x => x.f.socket && x.f.memGen && x.f.slots && x.f.m2 > 0 && x.f.form);
    const memory = catalog.memory.items.filter(x => x.f.gen && x.f.cap >= profile.ramMin && x.f.count !== null);
    const gpu = catalog.gpuPass.filter(x => x.f.vram >= profile.vramMin);
    const ssd = catalog.ssd.items.filter(x => x.f.bus === "M.2" && x.f.cap >= profile.ssdMin * 1024);
    const power = catalog.power.items;
    const cooler = catalog.cooler.items.filter(x => {
      const g = x.f.geo;
      return g.type === "aio" ? g.rad !== null && !g.conflict && !g.reason : g.height !== null && !g.reason;
    });
    const cas = catalog.case.items.filter(x => x.f.forms.length && x.f.gpuLimit !== null);
    return { cpu: cpu, motherboard: motherboard, memory: memory, gpu: gpu, power: power, ssd: ssd, cooler: cooler, case: cas };
  }
  function recoCoolerSocketPass(cooler, socket) { return coolerSocketStatus(cooler.p, socket).status === "pass"; }
  function recoCoolerFitsCase(cooler, caseItem) {
    const g = cooler.f.geo, c = caseItem.f;
    if (g.type === "aio") return g.rad !== null && !g.conflict && c.water.indexOf(g.rad) !== -1;
    return g.height !== null && c.coolerLimit !== null && g.height <= c.coolerLimit;
  }
  function recoCompatible(cid, st, cand) {
    const catalog = recoCatalogData();
    if (cid === "motherboard") return cand.f.socket === catalog.cpu.bySku[st.sel.cpu].f.socket;
    if (cid === "memory") {
      const mb = catalog.motherboard.bySku[st.sel.motherboard].f;
      return cand.f.gen === mb.memGen && cand.f.count !== null && cand.f.count <= mb.slots;
    }
    if (cid === "power") {
      const g = catalog.gpu.bySku[st.sel.gpu].f, p = cand.f;
      if (g.rec === null || p.watt < g.rec) return false;
      if (g.need.pin8 > 0 && (p.pin8 === null || p.pin8 < g.need.pin8)) return false;
      if (g.need.pin16 > 0 && (p.pin16 === null || p.pin16 < g.need.pin16)) return false;
      return true;
    }
    if (cid === "ssd") return cand.f.bus === "M.2" && catalog.motherboard.bySku[st.sel.motherboard].f.m2 > 0;
    if (cid === "case") {
      const mb = catalog.motherboard.bySku[st.sel.motherboard].f, g = catalog.gpu.bySku[st.sel.gpu].f;
      return cand.f.forms.indexOf(mb.form) !== -1 && cand.f.gpuLimit !== null && g.length !== null && cand.f.gpuLimit >= g.length;
    }
    if (cid === "cooler") {
      const cpu = catalog.cpu.bySku[st.sel.cpu].f;
      return recoCoolerSocketPass(cand, cpu.socket) && recoCoolerFitsCase(cand, catalog.case.bySku[st.sel.case]);
    }
    return true;
  }
  const RECO_STEPS = ["cpu", "motherboard", "memory", "gpu", "power", "ssd", "case", "cooler"];
  function recoPruneBuckets(states, bucketSize, perBucket) {
    const buckets = new Map();
    states.forEach(st => {
      const key = Math.floor(st.high / bucketSize);
      let arr = buckets.get(key);
      if (!arr) { arr = []; buckets.set(key, arr); }
      if (arr.length < perBucket) arr.push(st);
    });
    const out = [];
    buckets.forEach(arr => { out.push.apply(out, arr); });
    return out;
  }
  function recoRunBeam(profileName, maxBudget) {
    const profile = RECO_PROFILES[profileName], qmaps = recoQualityMaps(profileName), pool = recoEligible(profileName);
    let states = [{ sel: {}, low: 0, high: 0, util: 0 }];
    for (const cid of RECO_STEPS) {
      const next = [];
      for (const st of states) {
        for (const cand of pool[cid]) {
          const high = st.high + cand.price.high;
          if (high > maxBudget) continue;
          if (!recoCompatible(cid, st, cand)) continue;
          const util = st.util + profile.weights[cid] * (qmaps[cid][cand.sku] == null ? 0 : qmaps[cid][cand.sku]) + (cand.price.group === "market" ? 0.008 : 0);
          const sel = Object.assign({}, st.sel); sel[cid] = cand.sku;
          next.push({ sel: sel, low: st.low + cand.price.low, high: high, util: util });
        }
      }
      next.sort((a, b) => b.util - a.util);
      states = recoPruneBuckets(next, 200, 30);
    }
    return states;
  }
  function recoPartsMap(sel) {
    const skuMap = {}, P = {};
    ORDER.forEach(cid => { skuMap[cid] = sel[cid]; P[cid] = product(cid, sel[cid]); });
    return { skuMap: skuMap, P: P };
  }
  function recoStateInfo(st) {
    const catalog = recoCatalogData();
    if (recoStateInfo.cache && recoStateInfo.cache[st.key]) return recoStateInfo.cache[st.key];
    const parts = recoPartsMap(st.sel), checks = buildChecks(parts.P), analysis = budgetAnalysis(parts.skuMap);
    const allPass = checks.length === 10 && checks.every(c => c.status === "pass") && analysis.items.length === 8 && analysis.selectedCount === 8 && analysis.excluded.length === 0;
    const info = { skuMap: parts.skuMap, P: parts.P, checks: checks, analysis: analysis, allPass: allPass };
    if (!recoStateInfo.cache) recoStateInfo.cache = {};
    recoStateInfo.cache[st.key] = info;
    return info;
  }
  function recoStateKey(sel) { return ORDER.map(cid => sel[cid]).join("|"); }
  function recoRecommend(profileName, minBudget, maxBudget) {
    if (!RECO_PROFILES[profileName]) throw new Error("请选择有效的用途");
    if (!isFinite(minBudget) || !isFinite(maxBudget) || minBudget < 0 || maxBudget <= 0) throw new Error("请输入有效的预算范围");
    if (maxBudget > RECO_MAX_BUDGET) throw new Error("最高预算请不超过 ¥" + HW.number(RECO_MAX_BUDGET));
    if (minBudget > maxBudget) throw new Error("最低预算不能高于最高预算");
    const cacheKey = profileName + "|" + minBudget + "|" + maxBudget;
    if (recoResultCache.has(cacheKey)) return recoResultCache.get(cacheKey);
    const rawStates = recoRunBeam(profileName, maxBudget).map(st => { st.key = recoStateKey(st.sel); return st; });
    const valid = rawStates.filter(st => st.low >= minBudget && st.high <= maxBudget).sort((a, b) => b.util - a.util);
    function infoFor(st) {
      const info = recoStateInfo(st);
      if (info.allPass && info.analysis.low >= minBudget && info.analysis.high <= maxBudget) return info;
      return null;
    }
    const picked = [], usedPairs = new Set();
    function addState(st, info) {
      picked.push({ st: st, info: info });
      usedPairs.add(st.sel.cpu + "|" + st.sel.gpu);
    }
    for (let band = 0; band < 3 && picked.length < 3; band++) {
      const low = minBudget + (maxBudget - minBudget) * band / 3;
      const high = minBudget + (maxBudget - minBudget) * (band + 1) / 3;
      for (const st of valid) {
        if (st.high < low || st.high > high) continue;
        const pair = st.sel.cpu + "|" + st.sel.gpu;
        if (usedPairs.has(pair)) continue;
        const info = infoFor(st);
        if (!info) continue;
        addState(st, info); break;
      }
    }
    if (picked.length < 3) {
      for (const st of valid) {
        if (picked.length >= 3) break;
        const pair = st.sel.cpu + "|" + st.sel.gpu;
        if (usedPairs.has(pair) || picked.some(x => x.st === st)) continue;
        const info = infoFor(st);
        if (!info) continue;
        addState(st, info);
      }
    }
    picked.sort((a, b) => a.info.analysis.high - b.info.analysis.high);
    const orientations = picked.length >= 3 ? ["更省预算", "均衡推荐", "规格更高"] : picked.length === 2 ? ["更省预算", "规格更高"] : ["可选方案"];
    const builds = picked.map((x, i) => {
      const counts = { pass: 0, warn: 0, fail: 0, wait: 0 };
      x.info.checks.forEach(c => { counts[c.status] = (counts[c.status] || 0) + 1; });
      return {
        index: i, orientation: orientations[i] || "可选方案", parts: x.info.skuMap, checks: x.info.checks, counts: counts,
        low: x.info.analysis.low, high: x.info.analysis.high, marketCount: x.info.analysis.marketCount, referenceCount: x.info.analysis.referenceCount
      };
    });
    const result = { profile: profileName, label: RECO_PROFILES[profileName].label, min: minBudget, max: maxBudget, builds: builds };
    recoResultCache.set(cacheKey, result);
    return result;
  }
  HW.recommendConfigs = function (profileName, minBudget, maxBudget) { return recoRecommend(profileName, minBudget, maxBudget); };

  /* ---------- rendering ---------- */
  function optionBrief(cid, p) {
    const bits = [];
    (OPTION_FIELDS[cid] || []).forEach(field => {
      let value = p.specs[field];
      if (!value || HW.isUnknown(value)) return;
      value = String(value).replace(/\s+/g, " ").trim();
      if (cid === "motherboard" && field === "板型") value = value.replace(/板型$/, "");
      bits.push(HW.short(value, 22));
    });
    const scope = HW.scopeInfo(p.offers, false), range = scope.range;
    if (range) {
      const prefix = scope.primaryGroup === "market" ? "A/B " : scope.primaryGroup === "reference" ? "C参考 " : "D历史 ";
      bits.push(prefix + HW.range(range.low, range.high));
    }
    return bits;
  }
  function optionLabel(cid, p) { return [p.model].concat(optionBrief(cid, p)).join(" · "); }
  function optionsHtml(cid) {
    const products = HW.categories[cid].products, groups = {};
    products.forEach(p => { (groups[p.brand] = groups[p.brand] || []).push(p); });
    const brands = Object.keys(groups).sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
    return '<option value="">— 请选择 —</option>' + brands.map(b => '<optgroup label="' + HW.esc(b) + '">' + groups[b]
      .slice().sort((x, y) => x.model.localeCompare(y.model, "zh-Hans-CN"))
      .map(p => '<option value="' + HW.esc(p.sku) + '"' + (state.parts[cid] === p.sku ? " selected" : "") + '>' + HW.esc(optionLabel(cid, p)) + '</option>').join("") + '</optgroup>').join("");
  }
  function partCardHtml(cid) {
    const info = INFO[cid], cat = HW.categories[cid];
    return '<article class="part-card" id="part-' + cid + '" style="--cat:' + HW.catColor(cid) + '">' +
      '<div class="part-head"><div class="part-title"><span class="part-badge">' + HW.esc(info.badge) + '</span><div><h2>' + HW.esc(info.label) + '</h2><p>' + HW.esc(info.desc) + '</p></div></div>' +
      '<a class="section-link" href="#/catalog/' + cid + '">分类页 ' + cat.products.length + ' 款 ' + HW.icon("arrow", "icon-sm") + '</a></div>' +
      '<label class="sr-only" for="bp-' + cid + '">选择' + HW.esc(info.label) + '</label>' +
      '<select class="part-select" id="bp-' + cid + '" data-part="' + cid + '" title="选项内附关键规格与当前参考价；选中后可在下方查看详情">' + optionsHtml(cid) + '</select>' +
      '<div class="part-picked" id="b-picked-' + cid + '"></div>' +
    '</article>';
  }
  function tierLine(label, offers) {
    const r = HW.ranges(offers);
    if (!r) return "";
    return '<span class="tier-item"><b>' + label + '</b> ' + HW.range(r.low, r.high) + ' <em>' + r.count + '条</em></span>';
  }
  function pickedHtml(cid, p) {
    if (!p) {
      const hints = {
        cpu: "选择后检查：插槽、是否带核显。",
        motherboard: "选择后检查：插槽、内存代际/槽数、板型与存储接口。",
        memory: "选择后检查：DDR4/DDR5 代际与套装条数。",
        gpu: "选择后检查：长度、建议电源、供电接口；无核显 CPU 是否需要独显。",
        ssd: "选择后检查：M.2 / SATA 是否被主板标注支持。",
        power: "选择后检查：额定功率是否达到显卡建议电源，以及显卡供电接口数量。",
        cooler: "选择后检查：支持平台、风冷高度或水冷排规格。",
        case: "选择后检查：板型、显卡限长、散热限高与水冷支持。"
      };
      return '<div class="picked-empty">' + HW.icon("info", "icon-sm") + '<span>' + hints[cid] + '</span></div>';
    }
    const scope = HW.scopeInfo(p.offers, false), main = scope.range;
    const fields = (PART_SPECS[cid] || HW.highlightSpecs[cid] || []).filter(k => Object.prototype.hasOwnProperty.call(p.specs, k)).slice(0, 4);
    const specs = fields.map(k => '<div><span class="k">' + HW.esc(k) + '</span><span class="v ' + (HW.isUnknown(p.specs[k]) ? "unknown" : "") + '" title="' + HW.esc(p.specs[k]) + '">' + HW.esc(HW.short(p.specs[k], 60)) + '</span></div>').join("");
    const tiers = [tierLine("A/B", scope.market), tierLine("C参考", scope.reference), tierLine("D历史", scope.history)].filter(Boolean).join("");
    return '<div class="picked-main"><div class="picked-price"><strong class="' + (scope.primaryGroup === "reference" ? "reference" : scope.primaryGroup === "history" ? "history" : "") + '">' + (main ? HW.range(main.low, main.high) : "未核实") + '</strong><span class="badge tone-' + scope.tone + '">' + HW.esc(scope.label) + '</span><span class="tiny muted">' + (main ? main.count + "条" : "无可用报价") + '</span></div>' +
      '<div class="picked-tiers">' + (tiers || '<span class="tiny muted">暂无分层价格</span>') + '</div>' +
      '<a class="section-link picked-link" href="#/catalog/' + cid + '?q=' + encodeURIComponent(p.model) + '">查看全部报价与来源 ' + HW.icon("arrow", "icon-sm") + '</a></div>' +
      '<dl class="picked-specs">' + (specs || '<div><span class="k">规格</span><span class="v">暂无结构化规格</span></div>') + '</dl>';
  }
  function renderPicked(cid) { const el = document.getElementById("b-picked-" + cid); if (el) el.innerHTML = pickedHtml(cid, product(cid, state.parts[cid])); }
  function renderAllPicked() { ORDER.forEach(renderPicked); }

  function renderStats(checks, selected) {
    const c = { pass: 0, warn: 0, fail: 0, wait: 0 };
    checks.forEach(x => { c[x.status] = (c[x.status] || 0) + 1; });
    const el = document.getElementById("builder-stats");
    if (el) el.innerHTML =
      '<div class="bstat is-pass"><strong>' + c.pass + '</strong><span>通过</span></div>' +
      '<div class="bstat is-warn"><strong>' + c.warn + '</strong><span>需确认</span></div>' +
      '<div class="bstat is-fail"><strong>' + c.fail + '</strong><span>不兼容</span></div>' +
      '<div class="bstat is-wait"><strong>' + c.wait + '</strong><span>待选择</span></div>';
    const sel = document.getElementById("builder-selected");
    if (sel) sel.textContent = "已选 " + selected + " / 8";
  }
  function renderBudget(a) {
    const el = document.getElementById("builder-budget");
    if (!el) return;
    const target = targetInfo(a);
    let html = "";
    if (!a.items.length && !a.excluded.length) {
      html += '<div class="empty-mini">' + HW.icon("info", "icon-sm") + '<span>选择配件后，这里按“A/B 优先、缺失降到 C 参考、D 历史不计入”汇总当前可估算的预算区间。</span></div>';
    } else if (a.items.length) {
      html += '<div class="budget-total"><span>' + (a.selectedCount < 8 ? '已选 ' + a.selectedCount + ' / 8 项 · 当前可估算合计' : '当前可估算合计') + '</span><strong>' + HW.range(a.low, a.high) + '</strong><small>' + a.items.length + ' 项计入；A/B ' + a.marketCount + ' 项，C 参考 ' + a.referenceCount + ' 项。' + (a.excluded.length ? '另有 ' + a.excluded.length + ' 项仅 D 历史/无可用当前报价，未计入。' : '') + '</small></div>';
    } else {
      html += '<div class="empty-mini">' + HW.icon("warning", "icon-sm") + '<span>当前所选 ' + a.excluded.length + ' 项均只有 D 历史样本或没有可用当前报价，暂不计出“当前预算”。请在分类页核对最新报价。</span></div>';
    }
    if (target && target.invalid) html += '<div class="budget-target-line is-warn">' + HW.icon("warning", "icon-sm") + '目标预算应为非负数字。</div>';
    else if (target) {
      const partial = a.items.length > 0 && (a.selectedCount < 8 || a.items.length < a.selectedCount);
      html += '<div class="budget-target-line is-' + target.tone + '">' + HW.icon(target.tone === "pass" ? "check" : "target", "icon-sm") + '目标 ' + HW.money(target.target) + ' · ' + HW.esc(target.text.replace("目标预算 ", "").replace("目标预算", "")) + (partial ? '（仅按已计入的 ' + a.items.length + ' 项比较）' : '') + '</div>';
    }
    if (a.referenceCount) html += '<div class="budget-note">含 ' + a.referenceCount + ' 项 C 参考价（更新日未明，可能滞后）；只看 A/B 的预算将不完整。</div>';
    if (a.selectedCount > 0 && a.selectedCount < 8) html += '<div class="budget-note">尚未选全 8 类配件；合计与目标比较只覆盖已选且可估算的项目，不代表整机总价。</div>';
    html += '<div class="budget-note">价格是公开快照，不含运费/税费；不是成交价。D 历史样本只作锚点，未计入当前预算。</div>';
    el.innerHTML = html;
  }
  function renderPowerAnchors(P) {
    const el = document.getElementById("builder-power-anchor");
    if (!el) return;
    if (!P.cpu && !P.gpu) { el.innerHTML = ""; return; }
    const a = powerAnchors(P);
    function row(label, value, selected) {
      return '<div><dt>' + label + '</dt><dd' + (value === "未核实" ? ' class="unknown"' : "") + '>' + (selected ? HW.esc(value) : "未选择") + '</dd></div>';
    }
    el.innerHTML = '<div class="power-anchor"><div class="power-anchor-head"><h3>' + HW.icon("chip", "icon-sm") + '功耗锚点</h3><span>字段摘录 · 不是整机功耗</span></div>' +
      '<dl>' + row("CPU", a.cpu, !!P.cpu) + row("显卡", a.gpu, !!P.gpu) + '</dl>' +
      '<p>只摘录 CPU“TDP/最大加速功耗”和显卡“最大功耗”字段，不把数值相加，也不参与兼容判定。整机峰值还需计入主板、存储、风扇、负载与瞬时功耗。</p></div>';
  }
  const STATUS_LABEL = { pass: "通过", warn: "需确认", fail: "不兼容", wait: "待选择" };
  function checkIcon(status) { return { pass: "check", fail: "close", warn: "warning", wait: "info" }[status] || "info"; }
  function renderChecks(checks) {
    const el = document.getElementById("builder-checks");
    if (!el) return;
    el.innerHTML = checks.map(x => '<div class="compat-check is-' + x.status + '"><span class="compat-icon">' + HW.icon(checkIcon(x.status), "icon-sm") + '</span><div class="compat-body"><div class="compat-label"><span>' + HW.esc(x.label) + '</span><span class="badge compat-badge-' + x.status + '">' + HW.esc(STATUS_LABEL[x.status] || x.status) + '</span></div><p>' + HW.esc(x.detail) + '</p></div></div>').join("");
  }
  function currentChecks(P) { return buildChecks(P || selectedProducts()); }
  function renderSide() {
    const P = selectedProducts(), checks = currentChecks(P);
    let selected = 0; ORDER.forEach(cid => { if (P[cid]) selected++; });
    renderStats(checks, selected);
    renderBudget(budgetAnalysis());
    renderPowerAnchors(P);
    renderChecks(checks);
  }
  function syncSelects() { ORDER.forEach(cid => { const el = document.getElementById("bp-" + cid); if (el) el.value = state.parts[cid] || ""; }); }
  function syncBudgetInput() { const el = document.getElementById("b-budget"); if (el) el.value = state.budget || ""; }
  function setSaveNote() {
    const el = document.getElementById("builder-save-note");
    const savedCount = HW.builds ? HW.builds.entries().length : 0;
    if (el) el.innerHTML = '<span class="live-dot"></span>当前配置自动保存 · 方案库 ' + savedCount + ' 个 · <a href="#/workspace">打开工作台</a>';
  }
  function applyParts(parts, toastText) {
    ORDER.forEach(cid => { state.parts[cid] = parts && product(cid, parts[cid]) ? parts[cid] : ""; });
    saveState(); syncSelects(); renderAllPicked(); renderSide(); setSaveNote();
    if (toastText) HW.toast(toastText);
  }

  function exportCsv() {
    const P = selectedProducts();
    if (!ORDER.some(cid => P[cid])) { HW.toast("请先选择至少一件配件再导出"); return; }
    const checks = buildChecks(P), a = budgetAnalysis(), target = targetInfo(a);
    const header = ["记录类型", "类别", "SKU_ID", "品牌", "型号/项目", "关键规格或价格说明", "价格下限(元)", "价格上限(元)", "证据口径", "报价条数", "主要来源ID", "来源链接", "检查结果", "备注"];
    const rows = [header];
    ORDER.forEach(cid => {
      const p = P[cid]; if (!p) return;
      const scope = HW.scopeInfo(p.offers, false);
      const tiers = [["A/B", scope.market], ["C参考", scope.reference], ["D历史", scope.history]];
      let mainLabel = "", mainRange = null, mainOffer = null;
      for (let i = 0; i < tiers.length; i++) {
        const r = HW.ranges(tiers[i][1]);
        if (r) { mainLabel = tiers[i][0]; mainRange = r; mainOffer = tiers[i][1][0]; break; }
      }
      const specs = (HW.highlightSpecs[cid] || []).filter(k => k in p.specs).map(k => k + "=" + p.specs[k]).join("；");
      const excludedNote = mainLabel === "D历史" ? "仅D历史样本，未计入当前预算" : "";
      rows.push(["所选配件", HW.meta.categoryLabels[cid], p.sku, p.brand, p.model, specs, mainRange ? mainRange.low : "", mainRange ? mainRange.high : "", mainLabel, mainRange ? mainRange.count : "", mainOffer ? mainOffer.sourceId : "", mainOffer ? mainOffer.link : "", "", excludedNote]);
    });
    checks.forEach(c => rows.push(["兼容检查", "兼容规则", "", "", c.label, "", "", "", "", "", "", "", STATUS_LABEL[c.status] || c.status, c.detail]));
    if (a.items.length) rows.push(["预算", "当前估算", "", "", "A/B优先+缺失降级C", "含A/B " + a.marketCount + "项；C参考 " + a.referenceCount + "项；D历史不计入", a.low, a.high, "可估算项合计", a.items.length, "", "", "", "不含运费/税费；非成交价"]);
    if (target) rows.push(["预算", "目标预算", "", "", "目标预算", "", "", "", "", "", "", "", target.invalid ? "无效" : target.tone === "warn" ? "低于区间" : target.tone === "pass" ? "区间内" : "高于区间", target.invalid ? "目标预算应为非负数字" : "目标 " + target.target + "；" + target.text]);
    const anchors = powerAnchors(P);
    if (P.cpu || P.gpu) rows.push(["功耗锚点", "字段摘录", "", "", "CPU TDP/最大加速", "仅摘录，不参与兼容判定", "", "", "", "", "", "", "", "CPU：" + (P.cpu ? anchors.cpu : "未选择") + "；显卡：" + (P.gpu ? anchors.gpu : "未选择") + "。不是整机功耗。"]);
    rows.push(["说明", "使用边界", "", "", "快速筛查，不替代厂商兼容表", "价格为2026-12-27公开页面快照；兼容检查不覆盖CPU供电、QVL、显卡厚度、电源瞬时功耗、线材与接口版本、扣具版本与排位冲突", "", "", "", "", "", "", "", "下单前查厂商规格书、QVL与说明书；未核实项不要当作已确认"]);
    HW.downloadCsv("装机清单_" + HW.meta.siteDate + ".csv", rows);
    HW.toast("已导出采购清单与兼容检查结果");
  }

  function savePlan() {
    if (!ORDER.some(cid => product(cid, state.parts[cid]))) { HW.toast("请先选择至少一件配件再保存方案"); return; }
    if (!HW.builds) { HW.toast("方案库模块未加载，请刷新页面"); return; }
    const input = document.getElementById("builder-plan-name");
    const item = HW.builds.save(state.parts, state.budget, input ? input.value : "");
    if (!item) { HW.toast("方案保存失败"); return; }
    if (input) input.value = "";
    setSaveNote();
    HW.toast("已保存方案「" + item.name + "」，可在工作台查看");
  }

  /* ---------- recommender UI ---------- */
  function recoSsdCapText(cap) {
    const n = Math.round((Number(cap) / 1024) * 10) / 10;
    return (Number.isInteger(n) ? String(n) : n.toFixed(1)) + "TB";
  }
  function recoPartSummary(cid, item) {
    const f = item.f, p = item.p;
    if (cid === "cpu") return f.cores + "核心/" + f.threads + "线程 · " + labelSocket(f.socket) + (f.igpu ? " · 带核显" : " · 无核显");
    if (cid === "motherboard") return (f.chipset || "芯片组未核实") + " · " + labelForm(f.form) + " · " + f.memGen + " " + f.slots + "槽" + (f.wifi ? " · 无线" : "");
    if (cid === "memory") return f.cap + "GB " + f.gen + " " + f.freq + "MHz" + (f.count ? " · " + f.count + "条" : "");
    if (cid === "gpu") return f.vram + "GB " + (f.memType || "") + " · " + f.bus + "bit" + (f.rec ? " · 建议电源 " + f.rec + "W" : "");
    if (cid === "ssd") return recoSsdCapText(f.cap) + " · " + (f.bus || "接口未核实") + " · " + String((p.facets && p.facets.ssd_protocol) || p.specs["通道/协议"] || "协议未核实");
    if (cid === "power") return f.watt + "W" + (f.cert && f.cert !== "未核实" ? " · " + f.cert : "") + " · 8Pin " + (f.pin8 === null ? "未核实" : f.pin8 + "个") + (f.pin16 ? " · 原生16pin " + f.pin16 + "个" : "");
    if (cid === "cooler") return f.geo.type === "aio" ? "水冷 · 冷排 " + f.geo.rad + "mm" : "风冷" + (f.heatPipes ? " · " + f.heatPipes + "热管" : " · 热管数未核实");
    if (cid === "case") return f.forms.map(labelForm).join(" / ") + " · 显卡限长 " + f.gpuLimit + "mm" + (f.coolerLimit ? " · 散热限高 " + f.coolerLimit + "mm" : "");
    return "";
  }
  function recoWhy(profileName, parts) {
    const cat = recoCatalogData();
    const cpu = cat.cpu.bySku[parts.cpu].f, gpu = cat.gpu.bySku[parts.gpu].f, ram = cat.memory.bySku[parts.memory].f, ssd = cat.ssd.bySku[parts.ssd].f;
    const cpuText = cpu.cores + "核心/" + cpu.threads + "线程";
    if (profileName === "gaming") return "游戏用途的权重更偏向显卡：本方案为 " + gpu.vram + "GB 显存、" + gpu.bus + "bit 位宽的显卡，搭配 " + cpuText + " CPU。";
    if (profileName === "office") return "办公学习更重视基础配置、容量与接口：本方案为 " + cpuText + " CPU、" + ram.cap + "GB 内存与 " + recoSsdCapText(ssd.cap) + " M.2 SSD。";
    if (profileName === "video") return "视频剪辑更重视多核、内存与显存：本方案为 " + cpuText + " CPU、" + ram.cap + "GB 内存、" + gpu.vram + "GB 显存与 " + recoSsdCapText(ssd.cap) + " SSD。";
    return "设计建模更重视多核、显存与内存：本方案为 " + cpuText + " CPU、" + ram.cap + "GB 内存、" + gpu.vram + "GB 显存与 " + recoSsdCapText(ssd.cap) + " SSD。";
  }
  function recoCardHtml(build, i) {
    const cat = recoCatalogData();
    const rows = ORDER.map(cid => {
      const item = cat[cid].bySku[build.parts[cid]];
      const ref = item.price.group === "reference";
      return '<li class="reco-part' + (ref ? ' is-ref' : '') + '"><span class="reco-part-k">' + HW.esc(INFO[cid].badge) + '</span><div class="reco-part-main"><strong title="' + HW.esc(item.p.model) + '">' + HW.esc(item.p.model) + '</strong><small>' + HW.esc(recoPartSummary(cid, item)) + '</small></div><span class="reco-part-price"><b>' + HW.esc(HW.range(item.price.low, item.price.high)) + '</b><small>' + (ref ? "C参考" : "A/B") + '</small></span></li>';
    }).join("");
    const pass = (build.counts && build.counts.pass) || 0;
    const note = build.referenceCount ? "含 C 参考价 " + build.referenceCount + " 项，需回来源复核" : "全部为 A/B 当前观察";
    return '<article class="reco-card" aria-labelledby="reco-card-title-' + i + '">' +
      '<div class="reco-card-head"><div><span class="reco-kicker">方案 ' + (i + 1) + '</span><h3 id="reco-card-title-' + i + '">' + HW.esc(build.orientation) + '</h3></div><span class="badge tone-green">' + pass + ' / 10 通过</span></div>' +
      '<div class="reco-total"><span>当前参考合计</span><strong>' + HW.range(build.low, build.high) + '</strong><small>' + HW.esc(note) + ' · 落在所选预算内</small></div>' +
      '<ul class="reco-part-list">' + rows + '</ul>' +
      '<p class="reco-why"><b>为什么是它</b>' + HW.esc(recoWhy(recoState.results.profile, build.parts)) + '</p>' +
      '<button type="button" class="btn btn-primary btn-sm reco-load" data-builder-action="reco-load" data-reco-index="' + i + '" aria-label="载入方案 ' + (i + 1) + '：' + HW.esc(build.orientation) + '">' + HW.icon("build", "icon-sm") + '载入这套配置</button>' +
    '</article>';
  }
  function recoResultsHtml() {
    if (recoState.error) {
      return '<div class="reco-message is-error" role="alert">' + HW.icon("warning", "icon-lg") + '<div><strong>无法生成推荐</strong><p>' + HW.esc(recoState.error) + '</p></div></div>';
    }
    if (!recoState.results) {
      return '<div class="reco-placeholder">' + HW.icon("target", "icon-lg") + '<div><strong>选择用途与价格范围后开始筛选</strong><p>点选快捷预算、修改任意字段，或点击“生成推荐配置”。每次最多生成 3 套完整 8 类配置。</p></div></div>';
    }
    const r = recoState.results;
    if (!r.builds.length) {
      return '<div class="reco-message">' + HW.icon("info", "icon-lg") + '<div><strong>这个预算范围内没有找到合适的完整配置</strong><p>没有同时满足 8 类配件完整性、10 项兼容检查全部通过、用途最低规格门槛和预算区间的组合。请提高最高预算、调整区间或更换用途。</p></div></div>';
    }
    const short = r.builds.length < 3 ? '<p class="reco-short-note">' + HW.icon("info", "icon-sm") + '在所选范围内只找到 ' + r.builds.length + ' 套不重复的 CPU/显卡组合；放宽预算范围可增加候选。</p>' : "";
    return '<div class="reco-result"><div class="reco-result-head"><div><h3>按规则生成 ' + r.builds.length + ' 套候选</h3><p>' + HW.esc(r.label) + ' · ' + HW.money(r.min) + '–' + HW.money(r.max) + ' · 全部通过 10 项快速检查</p></div><span class="badge tone-teal">' + r.builds.length + ' / 3 套</span></div>' +
      '<div class="reco-grid">' + r.builds.map(recoCardHtml).join("") + '</div>' +
      short +
      '<div class="reco-footnotes"><p>' + HW.icon("info", "icon-sm") + '点击“载入这套配置”会替换当前 8 类配件，并把目标预算设为本次选择的最高预算 ' + HW.money(r.max) + '。</p><p>' + HW.icon("shield", "icon-sm") + '所有候选均为含独立显卡的完整 8 类配置。按当前 A/B 或 C 参考价计算；D 历史样本不计入。C 参考价可能滞后，下单前需回到来源复核。显示器、键鼠、操作系统与装机费不在内。</p></div></div>';
  }
  function recoLiveText() {
    if (recoState.error) return "未生成推荐：" + recoState.error;
    if (!recoState.results) return "尚未生成推荐";
    const n = recoState.results.builds.length;
    return n ? "已生成 " + n + " 套推荐配置，全部通过十项快速检查" : "当前预算范围内没有找到符合条件的完整配置";
  }
  function renderRecoResults() {
    const box = document.getElementById("reco-results");
    if (box) box.innerHTML = recoResultsHtml();
    const live = document.getElementById("reco-live");
    if (live) live.textContent = recoLiveText();
  }
  function recoSyncMeta() {
    const help = document.getElementById("reco-purpose-help");
    if (help) help.textContent = RECO_PROFILES[recoState.purpose].help;
    document.querySelectorAll('[data-builder-action="reco-preset"]').forEach(btn => {
      const on = !recoState.error && Number(btn.getAttribute("data-reco-min")) === recoState.min && Number(btn.getAttribute("data-reco-max")) === recoState.max;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function recoGenerateFromForm() {
    const purposeEl = document.getElementById("reco-purpose"), minEl = document.getElementById("reco-min"), maxEl = document.getElementById("reco-max");
    const purpose = purposeEl ? purposeEl.value : recoState.purpose;
    const minRaw = minEl ? minEl.value.trim() : String(recoState.min), maxRaw = maxEl ? maxEl.value.trim() : String(recoState.max);
    if (RECO_PROFILES[purpose]) recoState.purpose = purpose;
    recoState.minText = minRaw; recoState.maxText = maxRaw;
    try {
      if (minRaw === "" || maxRaw === "") throw new Error("请填写最低预算和最高预算");
      const min = Math.round(Number(minRaw)), max = Math.round(Number(maxRaw));
      if (!isFinite(min) || !isFinite(max)) throw new Error("预算必须是数字");
      const result = recoRecommend(purpose, min, max);
      recoState.min = min; recoState.max = max; recoState.results = result; recoState.error = "";
      recoState.minText = String(min); recoState.maxText = String(max);
      if (minEl) minEl.value = min;
      if (maxEl) maxEl.value = max;
    } catch (err) {
      recoState.results = null;
      recoState.error = (err && err.message) || "无法生成推荐";
    }
    recoSyncMeta();
    renderRecoResults();
  }
  function recoLoadBuild(index) {
    const r = recoState.results, build = r && r.builds && r.builds[index];
    if (!build) { HW.toast("这个推荐方案已失效，请重新生成"); return; }
    state.budget = String(r.max);
    applyParts(build.parts, "已载入推荐方案 " + (index + 1) + " · " + build.orientation + "；目标预算设为 " + HW.money(r.max));
    syncBudgetInput();
  }
  function recoPanelHtml() {
    const options = Object.keys(RECO_PROFILES).map(id => '<option value="' + id + '"' + (recoState.purpose === id ? " selected" : "") + '>' + HW.esc(RECO_PROFILES[id].label) + '</option>').join("");
    const presets = RECO_PRESETS.map(p => {
      const on = !recoState.error && recoState.min === p[0] && recoState.max === p[1];
      return '<button type="button" class="reco-preset' + (on ? ' is-active' : '') + '" data-builder-action="reco-preset" data-reco-min="' + p[0] + '" data-reco-max="' + p[1] + '" aria-pressed="' + (on ? "true" : "false") + '">' + HW.money(p[0]) + '–' + HW.money(p[1]) + '</button>';
    }).join("");
    return '<section class="builder-reco panel" id="builder-reco" aria-labelledby="reco-title">' +
      '<div class="builder-reco-head"><div><div class="eyebrow">' + HW.icon("target", "icon-sm") + 'RULE RECOMMENDER · LOCAL · NO AI</div><h2 id="reco-title">按预算推荐配置</h2><p>选择用途和价格范围，最多筛出 3 套完整的 8 类配置。全程本地规则计算，不调用 AI、不上传需求；结果不是实测评测榜。</p></div><span class="badge tone-teal">规则筛选</span></div>' +
      '<div class="reco-form">' +
        '<label class="reco-field reco-field-purpose"><span>主要用途</span><select id="reco-purpose" aria-describedby="reco-purpose-help">' + options + '</select></label>' +
        '<label class="reco-field"><span>最低预算（元）</span><input id="reco-min" type="number" min="0" max="' + RECO_MAX_BUDGET + '" step="100" inputmode="numeric" value="' + HW.esc(recoState.minText) + '"></label>' +
        '<label class="reco-field"><span>最高预算（元）</span><input id="reco-max" type="number" min="0" max="' + RECO_MAX_BUDGET + '" step="100" inputmode="numeric" value="' + HW.esc(recoState.maxText) + '"></label>' +
        '<button type="button" class="btn btn-teal reco-submit" data-builder-action="reco-generate">' + HW.icon("target", "icon-sm") + '生成推荐配置</button>' +
      '</div>' +
      '<div class="reco-helper" id="reco-purpose-help">' + HW.esc(RECO_PROFILES[recoState.purpose].help) + '</div>' +
      '<div class="reco-presets"><span class="reco-presets-label">快捷预算</span>' + presets + '<span class="reco-rule-note">CPU/GPU 排序综合当前价格档位与核心/显存规格。</span></div>' +
      '<div class="reco-live" id="reco-live" role="status" aria-live="polite"></div>' +
      '<div class="reco-results" id="reco-results">' + recoResultsHtml() + '</div>' +
    '</section>';
  }

  function bindEvents() {
    const page = document.getElementById("builder-root");
    if (!page) return;
    page.addEventListener("change", e => {
      const sel = e.target.closest("select[data-part]");
      if (sel) {
        const cid = sel.getAttribute("data-part");
        state.parts[cid] = sel.value;
        saveState(); renderPicked(cid); renderSide(); setSaveNote();
        return;
      }
      if (e.target && e.target.matches("#reco-purpose,#reco-min,#reco-max")) recoGenerateFromForm();
    });
    page.addEventListener("input", e => {
      if (e.target && e.target.id === "b-budget") {
        state.budget = String(e.target.value || "").replace(/[^\d.]/g, "");
        saveState(); renderBudget(budgetAnalysis());
      }
    });
    page.addEventListener("click", e => {
      const btn = e.target.closest("[data-builder-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-builder-action");
      if (action === "demo") applyParts(DEMO, "已载入测试配置（仅用于演示兼容检查，不是购买推荐）");
      else if (action === "clear") { state.parts = emptyParts(); state.budget = ""; saveState(); syncSelects(); syncBudgetInput(); renderAllPicked(); renderSide(); setSaveNote(); HW.toast("已清空装机配置"); }
      else if (action === "save") savePlan();
      else if (action === "export") exportCsv();
      else if (action === "reco-generate") recoGenerateFromForm();
      else if (action === "reco-preset") {
        const minEl = document.getElementById("reco-min"), maxEl = document.getElementById("reco-max");
        if (minEl) minEl.value = btn.getAttribute("data-reco-min");
        if (maxEl) maxEl.value = btn.getAttribute("data-reco-max");
        recoGenerateFromForm();
      } else if (action === "reco-load") recoLoadBuild(Number(btn.getAttribute("data-reco-index")));
    });
    page.addEventListener("keydown", e => {
      if (e.target && e.target.id === "builder-plan-name" && e.key === "Enter") { e.preventDefault(); savePlan(); }
      else if (e.target && (e.target.id === "reco-min" || e.target.id === "reco-max") && e.key === "Enter") { e.preventDefault(); recoGenerateFromForm(); }
    });
  }

  HW.builderSummary = function (parts) {
    const P = {}, counts = { pass: 0, warn: 0, fail: 0, wait: 0 };
    let selected = 0;
    ORDER.forEach(cid => {
      P[cid] = product(cid, parts && parts[cid]);
      if (P[cid]) selected++;
    });
    const checks = buildChecks(P);
    checks.forEach(c => { counts[c.status] = (counts[c.status] || 0) + 1; });
    const a = budgetAnalysis(parts);
    return {
      checks: checks, counts: counts, selectedCount: selected,
      budget: { low: a.low, high: a.high, count: a.items.length, marketCount: a.marketCount, referenceCount: a.referenceCount, excluded: a.excluded.length }
    };
  };

  HW.renderBuilder = function () {
    HW.setNav("builder");
    loadState();
    const view = document.getElementById("view");
    view.innerHTML = '' +
      '<div id="builder-root">' +
      '<section class="builder-hero"><div><div class="eyebrow">' + HW.icon("build", "icon-sm") + 'BUILD · LOCAL COMPATIBILITY DESK</div><h1>装机助手</h1><p class="lead">选 8 类核心配件，即时筛查插槽、内存代际/槽数、主板板型、显卡限长、散热扣具与机箱空间、电源额定功率与显卡供电接口、SSD 接口及 CPU 核显，并摘录 CPU/显卡功耗字段。也可按预算与用途，用本地规则生成最多 3 套完整配置，不使用 AI。预算按 A/B 优先、缺失降到 C 参考；D 历史样本不计入当前预算。</p></div><div class="builder-hero-side"><div><strong>8</strong><span>类核心配件</span></div><div><strong>8+2</strong><span>硬限制 + 供电/核显提醒</span></div><div><strong>0</strong><span>外部请求</span></div></div></section>' +
      '<div class="callout callout-info mb-16">' + HW.icon("info") + '<div><strong>这是快速筛查，不是兼容性认证：</strong>规则只读取随页面发布的结构化字段；未检查 CPU 供电相数、主板 QVL 内存批次、显卡厚度/越肩、电源瞬时功耗、线材电流规格/接口版本、散热器扣具版本、水冷排位与风扇位冲突。供电接口提醒只比较原始标注数量，不足以确认一定能安装。下单前请查厂商兼容列表、官网尺寸与说明书。</div></div>' +
      '<div class="builder-toolbar panel"><div class="builder-toolbar-left"><button type="button" class="btn btn-teal btn-sm" data-builder-action="demo">' + HW.icon("build", "icon-sm") + '载入测试配置</button><button type="button" class="btn btn-ghost btn-sm" data-builder-action="clear">' + HW.icon("reset", "icon-sm") + '清空</button><span class="builder-plan-save"><input id="builder-plan-name" type="text" maxlength="40" placeholder="方案名称（可选）" aria-label="方案名称"><button type="button" class="btn btn-soft btn-sm" data-builder-action="save">' + HW.icon("star", "icon-sm") + '保存方案</button></span><button type="button" class="btn btn-primary btn-sm" data-builder-action="export">' + HW.icon("download", "icon-sm") + '导出采购清单 CSV</button></div><div class="builder-save" id="builder-save-note"></div></div>' +
      recoPanelHtml() +
      '<div class="builder-layout"><aside class="builder-side"><section class="panel builder-result"><div class="panel-head builder-result-head"><div><h2>兼容与预算</h2><p>随选择即时更新；同一组配件可能因版本不同而改变结果。</p></div><span class="badge tone-blue" id="builder-selected">已选 0 / 8</span></div><div class="builder-stats" id="builder-stats"></div><div class="budget-box"><label for="b-budget" class="budget-label">目标预算（元，可选）</label><input id="b-budget" type="number" min="0" step="100" placeholder="例如 10000" value="' + HW.esc(state.budget || "") + '"><div id="builder-budget"></div></div><div id="builder-power-anchor"></div><div class="builder-result-sub"><h3>兼容检查</h3><span class="tiny muted">10 项 · 8 硬限制 + 2 提醒</span></div><div class="check-list" id="builder-checks"></div></section></aside>' +
      '<div class="builder-main" id="builder-page"><div class="builder-main-head"><div><h2>选择配件 <span class="tiny muted">可选部分配件，检查会提示“待选择”</span></h2><p>下拉框按品牌分组，每个选项内附关键规格与当前参考价；选中后可看分层报价、兼容相关规格并跳转到完整来源。</p></div></div>' + ORDER.map(partCardHtml).join("") + '</div></div>' +
      '<div class="callout callout-success mt-20">' + HW.icon("info") + '<div><strong>价格口径：</strong>“当前可估算合计”按每个 SKU 优先取 A/B 当前观察，若无 A/B 再降到 C 数据库/经销商参考；只有 D 历史样本的配件不计入当前预算。目标预算只与估算区间比较，不会自动生成配件；需要按预算和用途选型时，使用上方的本地规则推荐。导出的 CSV 会同时保留每条兼容结论、主要来源与价格口径。</div></div>' +
      '</div>';
    bindEvents();
    setSaveNote();
    renderAllPicked();
    renderSide();
    recoSyncMeta();
  };
})();
