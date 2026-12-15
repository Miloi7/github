# MUI 示例浏览器

把 `examples/` 目录里的 **94 个 MUI 官方示例**，整理成一份可以「边看效果、边读源码、边看讲解」的本地文档站。

- **框架整理**：按 MUI 的分层结构（基础样式 → 组件 → 插件 → 5+ 原生能力）和 15 个组件分类重新组织
- **实时预览**：在手机尺寸的画框里直接跑示例，支持 5 种屏幕尺寸与全屏
- **源码阅读**：自带语法高亮、行号、搜索定位、一键复制/下载
- **看得懂**：每个示例自动分析出依赖文件、关键类名、调用的 `mui.*` / `plus.*` API，并配有人工撰写的说明与关键点

---

## 一、怎么打开

**两种都行，功能完全一样。**

### 方式 A：直接双击 `index.html`
打开就能用：预览、源码、说明面板全都正常。

原因是浏览器只是不允许 `file://` 页面之间**用脚本互相读取**（`contentDocument` 为 `null`），但 `iframe` 的**显示**是不受限制的——本项目也不需要读 iframe 内部，所以没有影响。

唯一的差别：源码读的是 `assets/sources.js` 里的**离线快照**（浏览器禁止 `fetch` 读本地文件）。源码区顶部会标一个灰色的「快照」角标。

> **边界情况**：Chrome / Edge / Firefox 实测都正常。极少数浏览器（如部分 Safari 版本）不允许本地页面互相嵌入，这时预览区会是空白——改用下面的方式 B 即可。

### 方式 B：双击 `启动演示.bat`（推荐日常使用）
启动一个本地服务并自动打开浏览器：

```
http://127.0.0.1:8099/examples/showcase/index.html
```

比方式 A 多两个好处：
1. **源码实时读取**：改完示例刷新页面就能看到新代码，不用重新生成快照（源码区角标变成绿色的「实时」）
2. 地址可以发给别人 / 在别的设备上访问

**没有 Node.js 时**，在项目根目录（`B-DigitalLife初始框架1`）执行：

```bash
python -m http.server 8099
```

然后访问同一个地址。停止服务：在启动它的命令行窗口按 `Ctrl + C`。

> **只有一种情况建议用方式 B**：你刚改过 `examples/` 里的示例文件，想立刻看到新源码。否则两种方式体验一致。

---

## 二、界面说明

```
┌──────────────┬──────────────────────────────────────────────┐
│ 分类树 94 项 │  标题 / 文件 / 行数 / 运行模式                │
│              ├──────────────────────────────┬───────────────┤
│ ▸ 布局与排版 │  预览 │ 源码 │ 分屏            │  看懂这个示例  │
│ ▸ 导航与侧滑 │                              │  · 说明        │
│ ▸ 选项卡     │   手机画框里的真实示例        │  · 关键点      │
│ ▸ 按钮与角标 │   或高亮后的源码              │  · 依赖资源    │
│ ▸ 表单控件   │                              │  · 关键类名    │
│ ▸ 列表与卡片 │                              │  · mui API     │
│ ...          │                              │  · 统计        │
└──────────────┴──────────────────────────────┴───────────────┘
```

### 组件总览（默认首页）
打开就是「Hello mui」风格的组件目录：**31 个分组、94 个示例**，分组名与子项名沿用官方 Hello MUI 首页（`hellomui/list.html`）。

- **单示例分组**（如 accordion、badge、dialog、input）只有一行，点一下直接进入该示例
- **多示例分组**（如 button、list、tab bar、模板）点一下展开子项，再点子项进入
- 右上角「全部展开 / 全部收起」；顶部搜索框输入关键字会实时过滤并自动展开命中分组
- 每个子项右侧标着对应文件名；小圆点颜色 = 浏览器实测结果（绿正常 / 红跑不全）
- 展开状态记在本地，从详情返回后保持原样

地址栏路由：`#/` 组件总览、`#/framework` 框架总览、`#/e/<id>` 某个示例。

### 左侧分类树
- 每个分类可折叠，右侧数字是该类示例数量
- 条目前的**小圆点颜色**是 headless Chrome 逐页实测的结果：绿色 = 正常渲染，红色 = 缺依赖 / 报错，黄色 = 内容为空 / 依赖外网
- 顶部「框架总览」是本项目的入口页，里面有 MUI 的分层、目录结构、最小页面模板，以及**「哪几页在浏览器里跑不全」的实测清单**
- 搜索框支持按**标题 / 文件名 / 分类 / 说明**过滤

### 三种视图
| 视图 | 用途 |
| --- | --- |
| 预览 | 只看效果，可选 iPhone SE / 8 / 14、Android、自适应，支持全屏 |
| 源码 | 只看代码，适合对照讲解 |
| 分屏 | 左边效果右边代码，**中间的分隔条可以拖动**调整比例 |

### 右栏「看懂这个示例」
- **说明 / 关键点**：人工撰写的这页讲什么、要看哪里
- **运行模式**：这一页在设计上需要什么环境（H5 / 部分需 App / 仅 5+ App）
- **浏览器实测**：headless Chrome 打开这一页的真实结果 —— 渲染了多少元素、几张图、几个画布、几处 `plus.*` 调用；跑不全时给出**具体原因**（缺哪个文件、报什么错、项目里有没有可替换的同名库）
- **结构特征**：列表 / 轮播 / 表单 / 内联脚本 / 5+ API
- **依赖资源**：页面引用了哪些 css、js，并标注是 MUI 核心、MUI 插件还是第三方
- **关键类名**：按出现次数排序的 `mui-*` 类名，**点一下就会在源码里高亮定位**
- **调用的 mui / plus API**：例如 `mui.init`、`plus.webview.create`，同样可以点击定位

### 快捷键
| 键 | 作用 |
| --- | --- |
| `←` / `→` | 上一个 / 下一个示例（跨分类连续切换） |
| `/` | 聚焦搜索框 |
| `C` | 在 预览 → 源码 → 分屏 之间循环 |
| `Esc` | 退出全屏预览 / 取消输入焦点 |

其它：源码区有独立的「在源码中查找」（显示命中数）、`换行` 开关、字号 `A-` / `A+`、跳至 `<style>` / `<script>` / `<body>`；顶栏 `◐` 切换深浅色。

---

## 三、目录结构

```
examples/showcase/
├── index.html            # 页面外壳
├── assets/
│   ├── catalog.js        # 【手工维护】94 条示例 + 15 个分类 + 框架分层 + 官方覆盖对照 + Hello MUI 目录分组（helloIndex）
│   ├── sources.js        # 【自动生成】示例源码离线副本，可安全删除
│   ├── runreport.js      # 【自动生成】每页的真实运行结果（缺失时页面自动降级，不报错）
│   ├── highlight.js      # 零依赖的 HTML / CSS / JS 语法高亮
│   ├── app.js            # 浏览器的全部逻辑：路由、渲染、分析、交互
│   └── showcase.css      # 全部样式（深色 / 浅色两套变量）
├── serve.js              # 零依赖静态服务器，站点根目录挂在项目根
├── build-sources.js      # 重新生成 assets/sources.js
├── build-runreport.js    # 重新实测 94 个示例，生成 assets/runreport.js
├── 启动演示.bat          # Windows 一键启动
├── screenshots/          # 界面截图
└── README.md
```

**为什么站点根目录是项目根？** 因为所有示例都用 `../css/mui.min.css`、`../js/mui.min.js` 这样的相对路径引用资源，服务必须挂在 `B-DigitalLife初始框架1` 这一层，示例才能正常加载样式和脚本。

---

## 四、维护与扩展

### 新增了一个示例页面
在 `assets/catalog.js` 的 `examples` 数组里加一行：

```js
e('你的文件.html', '分类id', '标题', '一句话说明', 'h5', [
  '第一个关键点',
  '第二个关键点'
])
```

分类 id 取自 `groups` 数组：`layout / nav / tab / button / form / list / feedback / picker / slider / refresh / media / net / integration / page / practice`；运行模式取 `h5 / mix / plus`。

### 修改了示例源码
正常预览会自动读取最新文件（HTTP 请求不走缓存）。
只有当你希望**离线双击**也能看到最新源码时，才需要执行：

```bash
node build-sources.js
```

### 想刷新「实测结果」
示例改多之后（比如把 `echarts.html` 的路径修好了），重新跑一次实测即可：

```bash
node build-runreport.js      # 需要本地服务已在 8099 端口运行
```

它会重新打开 94 个页面，生成 `assets/runreport.js`，页面上的圆点颜色、徽标、问题清单会自动跟着变。

---

## 五、运行模式与实测结果

### 5.1 运行模式（人工标注的设计意图）

| 标签 | 含义 | 举例 |
| --- | --- | --- |
| **H5 可直接预览** | 纯 CSS + 核心 JS 组件，浏览器里的效果与 App 内基本一致 | 按钮、列表、表单、弹窗、选择器、轮播 |
| **部分功能需 App** | 界面能正常预览，但相册、支付、原生选择器等功能只在 5+ 运行环境中生效 | 登录页、设置页、ECharts、Ajax |
| **仅 5+ App 运行** | 依赖多 webview、nativeObj 等原生架构，浏览器里只能读源码 | `tab-webview-*`、`offcanvas-*-plus-*`、`nav-nativeObj`、图片原生预览 |

标签是**设计意图**，不等于「在浏览器里一定跑不起来」。所以页面里另有一份**实测结果**。

### 5.2 实测结果（headless Chrome 逐页打开）

运行 `node build-runreport.js` 会真的把 94 个页面逐个打开，记录渲染元素数、图片数、画布数、控制台异常、缺失的依赖文件，写进 `assets/runreport.js`。

当前结果：

| 状态 | 数量 | 说明 |
| --- | ---: | --- |
| 实测正常 | 92 | 页面结构、图片、画布都正常渲染，控制台无报错 |
| 缺依赖文件 | 1 | `echarts.html` |
| 页面内容为空 | 1 | `best-practices/list-to-detail/detail.html` |

**两个跑不全的页面，原因都已查清：**

1. **`echarts.html`** —— 它引用 `../libs/echarts-all.js`，但项目里**没有 `libs/` 目录**。
   于是 `echarts` 未定义；又因为页面里有一个 `<a id="echarts">`，浏览器的「id 即全局变量」机制让 `window.echarts` 变成那个链接元素，`echarts.init(...)` 直接抛
   `TypeError: echarts.init is not a function`，三块图表全部画不出来。
   修复：项目里其实已有同一份库 `js/echarts.js`，把引用路径改成它即可。
2. **`best-practices/list-to-detail/detail.html`** —— 这是「列表 → 详情」范式里的**详情子页**，内容要靠 `listview.html` 带参数打开后填充；单独访问必然是空的，属于预期行为。

另外 `clouddb_wilddog.html` 会在 `<head>` 里同步加载 `https://cdn.wilddog.com/...` 的 SDK：**联网时正常，断网时整页空白**（页面里的实测栏会提示这一点）。

> 这类「需要 5+ 环境」的示例（`tab-webview-*` 等）在浏览器里**通常不报错**，只是界面没有内容 —— 因为 `plus.*` 调用都写在 `mui.plusReady` 回调里，浏览器里这些回调根本不会执行。所以页面把「设计意图」和「实测结果」分开标注，避免互相误导。

---

## 六、示例分类总览

| 分类 | 数量 | 包含 |
| --- | ---: | --- |
| 布局与排版 | 4 | typography、grid-default、grid-pagination、card |
| 导航与侧滑 | 11 | nav 系列 4 个、offcanvas div/webview 模式 7 个 |
| 选项卡 | 18 | tabbar 系列 3 个、顶部/侧边选项卡 7 个、webview 主/子页 8 个 |
| 按钮与角标 | 6 | buttons 及 4 个变体、badges |
| 表单控件 | 8 | input、checkbox、radio、switches、range、numbox、date、list-with-input |
| 列表与卡片 | 10 | tableviews 系列 4 个、media-list、三行列表、索引列表 2 个、accordion、pagination |
| 弹窗与提示 | 7 | dialog、modals、actionsheet×2、popovers、message-bottom、progressbar |
| 选择器 | 2 | picker、dtpicker |
| 轮播与滑动 | 5 | slider-default、slider-with-title、slider-table×2、slider-native |
| 下拉刷新 | 4 | pullrefresh、pullrefresh_main/sub、pullrefresh_with_tab |
| 图片图标手势 | 6 | icons×2、imageviewer×2、lazyload-image、locker-dom |
| 网络请求 | 1 | ajax |
| 第三方集成 | 5 | echarts、beecloud、clouddb_wilddog、ad、im-chat |
| 典型页面 | 5 | login、setting、info、feedback、guide |
| 最佳实践 | 2 | best-practices/list-to-detail 的列表页与详情页 |

合计 **94** 个示例页面。

---

## 七、内容校对记录

校对来源：MUI 官网「原生UI」章节 <https://mui.dcloud.net.cn/ui/>，逐条比对每个示例的真实源码与官方类名。

### 7.1 已修正的错误

| 位置 | 原来写错的 | 实际用法（已改） |
| --- | --- | --- |
| 操作菜单 actionsheet | `.mui-actionsheet` | 没有这个类：`.mui-popover` 上叠加 `.mui-popover-bottom` + `.mui-popover-action` |
| 加载中按钮 | 手动禁用 + 插 `.mui-spinner` | `data-loading-text` 等属性 + `mui(btn).button("loading")` / `.button("reset")` |
| 输入框清除按钮 | `.mui-icon-clear` | 给 input 加 `.mui-input-clear` |
| 选择器 picker | `mui.picker([...])` | `new mui.PopPicker()`，`setData()` + `show()` |
| 日期选择器 | `mui.dtPicker()` | `new mui.DtPicker({type:"datetime"})` |
| 轮播自动播放 | `data-interval` 属性 | JS 配置 `slider({interval: 3000})`，传 0 关闭 |
| 排版 | `.mui-text-*` 是颜色类 | 实为对齐类 `.mui-text-left/center/right`；省略用 `.mui-ellipsis` / `.mui-ellipsis-2` |
| 九宫格 | `.mui-grid-9-cell` | 不存在该 cell 类：格子是 `li.mui-table-view-cell` + `.mui-col-xs-4` / `.mui-col-sm-3` |
| 列表右箭头 | `.mui-table-view-chevron` | 用 `<a class="mui-navigate-right">` 包住列表项内容 |
| 底部提示条 | "从底部滑入，几秒后自动消失" | 那是 `mui.toast()`；本页是自定义 `.message.bottom`，关闭加 `.mui-hidden` |
| 进度条 | `.mui-progressbar-in` 当过渡动画 | 它是"已初始化"标记；进度靠 `data-progress` 或 `setProgress()` |

同时补充了这些细节：badge 的 `.mui-badge-inverted`、radio 的列表式单选 `.mui-table-view-radio`、switch 的 `.mui-switch-mini` / `.mui-switch-blue` / `toggle` 事件、numbox 的 `data-numbox-*` 与 `setOption()`、offcanvas 的 `.mui-scalable` / `.mui-slide-in`、dtpicker 的 `month` / `hour` 视图、progressbar 的无限循环与顶部进度条。

### 7.2 本套 examples 缺少的知识点

| 缺失项 | 说明 |
| --- | --- |
| 遮罩蒙版 `.mui-backdrop` | 官网有独立专章，examples 里没有单独示例，只在 offcanvas / popover 内部被间接使用 |
| poppicker 单/多级选择器 | 项目里有 `js/mui.poppicker.js`，但没有对应示例页面 |
| 12 列栅格独立示例 | 官网用 `.mui-row` + `.mui-col-xs-*` 讲响应式栅格；本套只在九宫格、侧边选项卡里用到 |
| 区域滚动 scroll 的独立用法 | `.mui-scroll-wrapper` 的初始化、`scrollTo` / `scrollToBottom`，只能从下拉刷新里反推 |

这些在总览页的「**官方文档覆盖对照**」里用 ✓（有示例）/ ◐（间接覆盖）/ ✕（无示例）标出，每个都能点进去看对应示例。
