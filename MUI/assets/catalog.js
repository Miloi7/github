/* ==========================================================================
 * MUI 示例浏览器 - 目录数据（人工整理）
 * --------------------------------------------------------------------------
 * 这里的每一条记录对应 examples 目录下的一个真实 .html 文件。
 * mode 取值：
 *   h5    —— 纯 H5 即可完整运行，浏览器里直接预览
 *   mix   —— 主体可预览，部分能力（相册/支付/原生标题栏等）需要 5+ App 环境
 *   plus  —— 依赖 5+ App 运行时（webview 多页模式 / nativeObj 等），网页里只能看代码
 * ========================================================================== */

window.MUI_SHOWCASE = window.MUI_SHOWCASE || {};

/* 分类元信息：顺序即导航栏顺序 ------------------------------------------------ */
window.MUI_SHOWCASE.groups = [
  { id: 'layout',      name: '布局与排版',   icon: '▦', desc: '页面骨架：栅格、字体层级、卡片容器' },
  { id: 'nav',         name: '导航与侧滑',   icon: '☰', desc: '顶部导航栏、透明导航栏、侧滑菜单' },
  { id: 'tab',         name: '选项卡',       icon: '▤', desc: '底部 tabbar、顶部选项卡、webview 多页模式' },
  { id: 'button',      name: '按钮与角标',   icon: '◉', desc: '按钮配色、尺寸、图标、加载态与角标' },
  { id: 'form',        name: '表单控件',     icon: '✎', desc: '输入框、勾选、开关、滑块、步进器' },
  { id: 'list',        name: '列表与卡片',   icon: '≡', desc: '列表、图文列表、折叠、索引列表、分页' },
  { id: 'feedback',    name: '弹窗与提示',   icon: '◍', desc: '消息框、模态窗、操作菜单、进度条' },
  { id: 'picker',      name: '选择器',       icon: '⌄', desc: '滚轮选择器与日期时间选择器' },
  { id: 'slider',      name: '轮播与滑动',   icon: '❖', desc: '图片轮播、图文表格轮播、分页指示器' },
  { id: 'refresh',     name: '下拉刷新',     icon: '↻', desc: '下拉刷新、上拉加载更多（div / 双 webview）' },
  { id: 'media',       name: '图片图标手势', icon: '▣', desc: '图标字体、图片预览、懒加载、手势锁屏' },
  { id: 'net',         name: '网络请求',     icon: '⇅', desc: 'mui.ajax 系列封装' },
  { id: 'integration', name: '第三方集成',   icon: '✦', desc: '图表、云支付、云数据库、广告、聊天' },
  { id: 'page',        name: '典型页面',     icon: '▢', desc: '登录、设置、关于、反馈、引导页' },
  { id: 'practice',    name: '最佳实践',     icon: '★', desc: '列表到详情的完整页面流转范式' }
];

/* 示例条目 ------------------------------------------------------------------ */
/* e(文件, 分类, 标题, 一句话说明, 运行模式, [关键点...]) */
function e(file, group, title, sum, mode, points) {
  return { file: file, id: file.replace(/\.html$/, '').replace(/\//g, '--'), group: group, title: title, sum: sum, mode: mode, points: points || [] };
}

window.MUI_SHOWCASE.examples = [

  /* ---------------- 布局与排版 ---------------- */
  e('typography.html', 'layout', '排版 Typography', '标题与正文的字号层级，以及对齐、省略这类文字工具类。', 'h5', [
    'h1~h6 与 p 直接由 mui.css 定义字号与行高，不需要额外类名。',
    '对齐用 .mui-text-left / center / right；单行省略 .mui-ellipsis，两行省略 .mui-ellipsis-2 —— 后者在图文列表里几乎必用。'
  ]),
  e('grid-default.html', 'layout', '九宫格（默认）', '图标入口的经典布局，同时也是 MUI 12 列栅格最实际的用法。', 'h5', [
    '外层是 .mui-table-view.mui-grid-view.mui-grid-9，格子是 li.mui-table-view-cell.mui-media。',
    '列宽靠栅格类控制：.mui-col-xs-4 让小屏每行 3 个，.mui-col-sm-3 让 ≥400px 时每行 4 个。'
  ]),
  e('grid-pagination.html', 'layout', '九宫格（分页拖动）', '把多组九宫格放进轮播容器，实现左右拖动翻页的图标面板。', 'h5', [
    '九宫格外面套一层 .mui-slider / .mui-slider-group 即可翻页。',
    '分页指示点由 .mui-slider-indicator 提供。'
  ]),
  e('card.html', 'layout', '卡片视图 cardview', '列表 → 卡片的另一种信息容器，适合图文混排的信息流。', 'h5', [
    '.mui-card 为卡片外壳，内部用 .mui-card-header / .mui-card-content / .mui-card-footer 分区。',
    '.mui-card-media 放图片，.mui-card-link 放底部操作。'
  ]),

  /* ---------------- 导航与侧滑 ---------------- */
  e('nav.html', 'nav', '顶部导航栏', '最常见的标题栏：左侧返回、中间标题、右侧操作按钮。', 'h5', [
    '结构固定为 header.mui-bar.mui-bar-nav > h1.mui-title + 两侧按钮。',
    '.mui-pull-left / .mui-pull-right 控制左右按钮，返回图标用 .mui-icon-left-nav。'
  ]),
  e('nav_transparent.html', 'nav', '透明导航栏', '导航栏压在头图上，向下滚动时由透明渐变为不透明，向上滚又变回透明。', 'h5', [
    '在 header 上加 .mui-bar-transparent 即可，不用自己算滚动位置。',
    '用 data-top / data-offset / data-duration 调整触发位置、渐变距离和过渡时长。'
  ]),
  e('nav_transparent_native.html', 'nav', '透明导航栏（原生）', '用 5+ 原生方式实现透明标题栏，滚动更顺滑。', 'mix', [
    '原生实现，WebView 里看不到效果，需真机或 App 内置浏览器。',
    '可对比 nav_transparent.html 理解两种实现的差异。'
  ]),
  e('nav-nativeObj.html', 'nav', '原生标题栏 nativeObj', '用 plus.nativeObj 用原生代码绘制标题栏（文字、图片、线条）。', 'plus', [
    '页面本身只有一段说明文字，标题栏由外部 webview 用 nativeObj 绘制。',
    '这是「原生渲染 vs H5 渲染」的对照示例，需 5+ 环境。'
  ]),
  e('offcanvas-drag-left.html', 'nav', '左滑侧栏（div 模式）', '手指右滑拉出左侧菜单，同一页面内切换面板，不新开窗口。', 'h5', [
    '根节点 .mui-off-canvas-wrap 包住「菜单容器」和「主内容容器」两块。',
    '左菜单 .mui-off-canvas-left、右菜单 .mui-off-canvas-right；根节点再加 .mui-scalable 或 .mui-slide-in 可换动画。',
    'JS：mui(".mui-off-canvas-wrap").offcanvas().show() / .close() / .toggle()，事件 shown / hidden。'
  ]),
  e('offcanvas-drag-right.html', 'nav', '右滑侧栏（div 模式）', '从屏幕右侧滑出的菜单面板，常用于筛选、设置。', 'h5', [
    '与左滑实现完全对称，只把菜单容器换成 .mui-off-canvas-right。',
    '菜单显示时会屏蔽主内容的滚动，注意内部滚动容器写法。'
  ]),
  e('offcanvas-drag-down.html', 'nav', '下拉菜单（div 模式）', '从顶部下拉展开的筛选面板，适合列表页的条件筛选。', 'h5', [
    '用 .mui-off-canvas-wrap 的第三方向变体，配合 .mui-slider 做展开动画。',
    '面板展开时用遮罩层 .mui-backdrop 承接点击关闭。'
  ]),
  e('offcanvas-drag-left-plus-main.html', 'nav', '左滑侧栏（webview·主页面）', '双 webview 方案的主页面，菜单是独立页面，左右联动。', 'plus', [
    '菜单是一个独立 webview，主页面通过 plus.webview 预加载并平移。',
    '这种方案菜单与主页面互不干扰，滚动性能更好，但只能在 App 里跑。'
  ]),
  e('offcanvas-drag-left-plus-menu.html', 'nav', '左滑侧栏（webview·菜单页）', '上一条示例里被滑出的那个菜单页面本体。', 'plus', [
    '用 plus.webview.currentWebview().opener() 拿到主页面并回调。',
    '理解「谁是主、谁是菜单」的关键在 opener()。'
  ]),
  e('offcanvas-drag-right-plus-main.html', 'nav', '右滑侧栏（webview·主页面）', '右侧菜单的双 webview 主页面版本。', 'plus', [
    '与左侧版本结构一致，只是位移方向相反。',
    '同样需要与 offcanvas-drag-right-plus-menu.html 配对使用。'
  ]),
  e('offcanvas-drag-right-plus-menu.html', 'nav', '右滑侧栏（webview·菜单页）', '右侧菜单页本体，与主页面成对出现。', 'plus', [
    '演示子页面如何反向操纵父页面（opener）的动画与状态。'
  ]),

  /* ---------------- 选项卡 ---------------- */
  e('tabbar.html', 'tab', '底部选项卡（div 模式）', '最经典的 App 底部导航，切换时只换内容区、不重新加载页面。', 'h5', [
    '导航条 .mui-bar-tab 固定在底部，每个 .mui-tab-item 对应一个内容面板。',
    '内容面板用 .mui-slider 联动切换，切换状态加 .mui-active。'
  ]),
  e('tabbar-labels-only.html', 'tab', '文字选项卡', '只有文字、没有图标的底部导航，导航项更少时更清爽。', 'h5', [
    '去掉 .mui-icon 即可退化为纯文字 tab，高度会自动收缩。'
  ]),
  e('tabbar-with-submenus.html', 'tab', '底部选项卡 + 二级菜单', '一个 tab 里再嵌一套子导航，常见于「我的」「分类」这类聚合页。', 'h5', [
    '二级导航放在内容面板内部，与一级 tab 各自独立切换。',
    '注意事件绑定要限定在当前面板内，避免互相干扰。'
  ]),
  e('tab-with-segmented-control.html', 'tab', '顶部选项卡（分段控件）', '用 .mui-segmented-control 做 iOS 风格的分段切换。', 'h5', [
    '分段控件是两个以上 .mui-control-item 的横条，选中项加 .mui-active。',
    '要联动内容面板时配合 data-href 或 target 指向面板 id。'
  ]),
  e('tab-with-segmented-control-vertical.html', 'tab', '侧面选项卡（竖向）', '分段控件竖过来放在左侧，右侧是内容区，适合分类导航。', 'h5', [
    '.mui-segmented-control.mui-segmented-control-vertical 让控件竖向排列。',
    '左侧宽度固定，右侧内容区自适应并独立滚动。'
  ]),
  e('tab-vertical-scroll.html', 'tab', '侧面选项卡 + 滚动', '侧边 tab 与右侧长内容各自滚动，互不影响。', 'h5', [
    '两个容器都使用 mui-scroll-wrapper，由 MUI 接管滚动。',
    '典型场景：设置页、分类页。'
  ]),
  e('tab-with-viewpagerindicator.html', 'tab', '顶部选项卡（可拖动）', '顶部 tab 与内容面板双向联动，支持左右滑动切换。', 'h5', [
    '.mui-slider 承载多个 .mui-slider-item 面板，tab 通过 index 与之一一对应。',
    '拖动内容时顶部指示条会自动跟随高亮。'
  ]),
  e('tab-webview-main.html', 'tab', '底部选项卡（webview 主页面）', '每个 tab 是独立 webview，首屏只加载当前页，切换秒开。', 'plus', [
    '用 plus.webview.create 预建子页，plus.webview.show/hide 切换。',
    '子页面对应 tab-webview-subpage-*.html 四个文件，需 5+ 环境。'
  ]),
  e('tab-webview-subpage-about.html', 'tab', 'webview 子页 · 关于', '底部选项卡方案里的「关于」子页面。', 'plus', [
    '子页面通过 plus.webview.currentWebview().parent() 与主页面通信。'
  ]),
  e('tab-webview-subpage-chat.html', 'tab', 'webview 子页 · 消息', '底部选项卡方案里的「消息」子页面。', 'plus', [
    '演示子页面内的列表与输入框布局，注意底部被 tabbar 遮住时的 padding 处理。'
  ]),
  e('tab-webview-subpage-contact.html', 'tab', 'webview 子页 · 通讯录', '底部选项卡方案里的「通讯录」子页面，含索引列表。', 'plus', [
    '索引列表与 webview 子页结合，是通讯录类页面的标准写法。'
  ]),
  e('tab-webview-subpage-setting.html', 'tab', 'webview 子页 · 设置', '底部选项卡方案里的「设置」子页面。', 'plus', [
    '演示子页面向主页面回传数据、以及返回键处理。'
  ]),
  e('tab-top-webview-main.html', 'tab', '顶部选项卡（webview 主页面）', '顶部可拖动选项卡 + 多 webview 内容，适合内容量大的资讯类页面。', 'plus', [
    'tab 与 webview 通过 plus.webview 的显示/隐藏联动。',
    '相当于 tab-with-viewpagerindicator 的原生升级版。'
  ]),
  e('tab-top-subpage-1.html', 'tab', '顶部选项卡子页 1', 'tab-top-webview-main 的第一个内容子页。', 'plus', [
    '五个子页结构几乎一致，对比可看出内容面板如何复用。'
  ]),
  e('tab-top-subpage-2.html', 'tab', '顶部选项卡子页 2', 'tab-top-webview-main 的第二个内容子页。', 'plus', [
    '与其他子页对比时，重点看各自设置的 plus.webview 样式参数。'
  ]),
  e('tab-top-subpage-3.html', 'tab', '顶部选项卡子页 3', 'tab-top-webview-main 的第三个内容子页。', 'plus', []),
  e('tab-top-subpage-4.html', 'tab', '顶部选项卡子页 4', 'tab-top-webview-main 的第四个内容子页。', 'plus', []),
  e('tab-top-subpage-5.html', 'tab', '顶部选项卡子页 5', 'tab-top-webview-main 的第五个内容子页。', 'plus', []),

  /* ---------------- 按钮与角标 ---------------- */
  e('buttons.html', 'button', '普通按钮', '按钮的全部配色与描边样式，是最常用的视觉原件。', 'h5', [
    '基础类 .mui-btn，配色追加 .mui-btn-primary / success / warning / danger / royal。',
    '描边风格加 .mui-btn-outlined，按钮可以是 button、div 或 span。'
  ]),
  e('buttons-with-icons.html', 'button', '带图标按钮', '图标 + 文字的按钮组合，图标用内置图标字体。', 'h5', [
    '图标写成 <span class="mui-icon mui-icon-xxx">，放在文字前面。',
    '注意垂直居中与图标右边距。'
  ]),
  e('buttons-with-badges.html', 'button', '带数字角标的按钮', '按钮右上角挂一个小红点数字，用于未读、待办提示。', 'h5', [
    '.mui-badge 内嵌在按钮里做角标，位置靠父级的相对定位。'
  ]),
  e('buttons-with-block.html', 'button', '块级按钮', '撑满整行的按钮，适合表单提交、登录页主操作。', 'h5', [
    '加 .mui-btn-block 即可，间距由外层 padding 控制。'
  ]),
  e('buttons-with-loading.html', 'button', '按钮加载态', '点击后按钮进入 loading 态并禁止重复点击，请求回来再恢复。', 'h5', [
    'v3.4+ 内置能力，不用手写 spinner：按钮上加 data-loading-text（加载文案）、data-loading-icon、data-loading-icon-position。',
    'JS 切换：mui(btn).button("loading") 进入加载态，mui(btn).button("reset") 恢复原样。'
  ]),
  e('badges.html', 'button', '数字角标 badge', '列表、九宫格、按钮上挂一个小数字，做未读/待办提示。', 'h5', [
    '基础类 .mui-badge，默认实心灰底；配色加 .mui-badge-primary / success / warning / danger / royal。',
    '不要底色时再加 .mui-badge-inverted，变成描边风格。'
  ]),

  /* ---------------- 表单控件 ---------------- */
  e('input.html', 'form', '输入框', '表单行的标准结构，以及 MUI 对输入框的四项增强。', 'h5', [
    '.mui-input-group 包住若干 .mui-input-row，每行 label + input，宽度自动 100%。',
    '加 .mui-input-clear 出现右侧清除按钮；.mui-input-speech 调起语音输入（5+ only）；.mui-input-password 提供密码显隐。'
  ]),
  e('checkbox.html', 'form', '复选框 checkbox', '多选场景的标准写法，勾选图标由字体图标渲染。', 'h5', [
    '结构为 label 包 input[type=checkbox] + .mui-checkbox 图标。',
    '选中状态由 MUI 自动加 class，不要自己写 input:checked 样式。'
  ]),
  e('radio.html', 'form', '单选框 radio', '普通单选框，以及列表形态的单选列表。', 'h5', [
    '普通单选：label 包 input[type=radio] + .mui-radio 图标，同 name 即为一组，加 .mui-left 可放左侧。',
    '列表式单选用 .mui-table-view-radio，选中项加 .mui-selected，切换时触发 selected 事件（e.detail.el）。'
  ]),
  e('switches.html', 'form', '开关 switch', '设置页里最典型的开关控件，点击和滑动都生效。', 'h5', [
    'DOM 为 .mui-switch > .mui-switch-handle + input[type=checkbox]，默认带 ON/OFF 文字。',
    '简洁模式加 .mui-switch-mini，蓝色加 .mui-switch-blue，默认打开加 .mui-active。',
    'JS 用 mui(sw).switch().toggle()；状态变化触发 toggle 事件（e.detail.isActive）。'
  ]),
  e('range.html', 'form', '滑块 range', '用原生 range 输入做取值滑块，适合音量、年龄等区间选择。', 'h5', [
    'input[type=range] 被 mui.css 重绘，拖动时实时读取 value。'
  ]),
  e('numbox.html', 'form', '数字输入框 numbox', '带加减按钮的步进器，用于购买数量这类场景。', 'h5', [
    '.mui-numbox 里是「减号按钮 + input + 加号按钮」，长按可连续加减。',
    '范围与步长用 data-numbox-min / data-numbox-max / data-numbox-step 控制。',
    'API：mui(".mui-numbox").numbox().getValue()，另有 setValue() 与 setOption()。'
  ]),
  e('date.html', 'form', '原生日期选择', '调用系统原生日期选择器，体验最接近原生 App。', 'mix', [
    '依赖 plus.nativeUI.pickDate，浏览器里点击不会有效果。',
    '对比 dtpicker.html（H5 滚轮实现）可以理解两种取舍。'
  ]),
  e('list-with-input.html', 'form', '列表内的输入控件', '把输入框、开关、选择器混排在列表里，是设置页的常见形态。', 'h5', [
    '在 .mui-table-view-cell 内放 input 或 .mui-switch。',
    '注意 label 与输入框的宽度分配，避免窄屏换行。'
  ]),

  /* ---------------- 列表与卡片 ---------------- */
  e('tableviews.html', 'list', '普通列表', 'MUI 最核心的信息组织方式，几乎所有页面都会用到。', 'h5', [
    '.mui-table-view > .mui-table-view-cell 是列表的标准两层结构，点击自带灰色高亮。',
    '右箭头不是单独一个类：用 <a class="mui-navigate-right"> 包住列表项内容即可；分组标题用 .mui-table-view-divider。'
  ]),
  e('tableviews-with-badges.html', 'list', '列表右侧角标', '列表项右侧显示未读数、状态数量。', 'h5', [
    '.mui-badge 放在 cell 内容末尾即可自动靠右。'
  ]),
  e('tableviews-with-collapses.html', 'list', '二级折叠列表', '点击展开子项，适合多级菜单、FAQ。', 'h5', [
    '.mui-collapse 与 .mui-collapse-content 组成可折叠项。',
    '一次只展开一个的场景可以用 .mui-table-view-cell 的 data 属性控制。'
  ]),
  e('tableviews-with-swipe.html', 'list', '左滑列表项菜单', '手指左滑露出「删除」「置顶」等操作按钮。', 'h5', [
    'cell 内部再嵌一层 .mui-slider 与 .mui-slider-handle 实现侧滑。',
    '这是 iOS 列表交互的标配，注意滑动与页面滚动的手势冲突。'
  ]),
  e('media-list.html', 'list', '图文列表 media list', '左图右文的信息流结构，消息、资讯列表的常见布局。', 'h5', [
    '.mui-media > .mui-media-object（图） + .mui-media-body（文）。',
    '配 .mui-ellipsis 做单行省略，.mui-ellipsis-2 做两行省略。'
  ]),
  e('list-triplex-row.html', 'list', '三行列表', '一行里塞下标题、副标题、说明三段文字，信息密度更高。', 'h5', [
    '三段文字靠不同的字号与颜色层级拉开层次，而不是加分割线。'
  ]),
  e('indexed-list.html', 'list', '索引列表', '右侧字母索引快速定位，通讯录、城市选择的经典组件。', 'h5', [
    '依赖 mui.indexedlist.js 插件，数据用 JS 渲染。',
    '右侧索引条 .mui-indexed-list-group 与列表联动。'
  ]),
  e('indexed-list-select.html', 'list', '索引列表 + 选择', '在索引列表上做单选，比如机场、城市的选取。', 'h5', [
    '在索引列表基础上加了选中态与确定按钮。',
    '是「分类 + 检索 + 选择」三件事合一的完整示例。'
  ]),
  e('accordion.html', 'list', '折叠面板 accordion', '手风琴式的内容折叠，适合长文档、条款说明。', 'h5', [
    '本质仍是 .mui-collapse，只是每项带标题与箭头旋转效果。'
  ]),
  e('pagination.html', 'list', '分页 pagination', '页码列表控件，移动端多用于列表翻页或文档分页。', 'h5', [
    '当前页加 .mui-active，禁用项加 .mui-disabled。'
  ]),

  /* ---------------- 弹窗与提示 ---------------- */
  e('dialog.html', 'feedback', '消息框 dialog', 'alert / confirm / prompt / toast 四种提示，一行代码调起。', 'h5', [
    'mui.alert(msg, title, btn, cb)、mui.confirm、mui.prompt，回调返回被点的按钮索引。',
    'mui.toast("文字") 是不打断操作的轻提示；在 App 内默认弹原生框，传 type 参数可强制 h5 绘制。'
  ]),
  e('modals.html', 'feedback', '模态窗 modal', '自定义内容的全屏/半屏弹出层，比 dialog 更灵活。', 'h5', [
    '.mui-modal + .mui-modal-inner 组成弹出层，用 show/hide 类切换显示。',
    '背景遮罩与点击外部关闭都要自己接管。'
  ]),
  e('actionsheet.html', 'feedback', '操作菜单（H5 模式）', '从底部升起的一组操作按钮，如「拍照 / 相册 / 取消」。', 'h5', [
    'MUI 没有独立的 actionsheet 类 —— 它就是一个固定贴底的 popover：.mui-popover 上再叠加 .mui-popover-bottom 和 .mui-popover-action。',
    '和 popover 一样用锚点方式打开，JS 里用 mui("#id").popover("toggle")。'
  ]),
  e('actionsheet-plus.html', 'feedback', '操作菜单（原生模式）', '同一个交互改用 5+ 原生 actionSheet，跟手更顺。', 'plus', [
    '调用 plus.nativeUI.actionSheet，需在 App 里运行。',
    '与 actionsheet.html 对照，是「原生 vs H5」的又一个例子。'
  ]),
  e('popovers.html', 'feedback', '弹出菜单 popover', '点击后在按钮附近浮出一组菜单项。', 'h5', [
    '.mui-popover 支持锚点定位，箭头指向触发元素。',
    '适合列表项上的「更多操作」，比 actionSheet 更轻量。'
  ]),
  e('message-bottom.html', 'feedback', '底部提醒条', '固定在底部的提醒条：图标 + 一句说明 + 两个操作按钮。', 'h5', [
    '这不是 mui.toast —— 它是自己写的 .message.bottom 固定定位容器，内部可以自由排版。',
    '关闭就是加 .mui-hidden；需要「两秒后自动消失」的轻提示，请用 dialog 示例里的 mui.toast()。'
  ]),
  e('progressbar.html', 'feedback', '进度条 progressbar', '三种形态：确定进度、无限循环、页面顶部进度条。', 'h5', [
    'DOM 用 .mui-progressbar（确定值，配 data-progress）或 .mui-progressbar-infinite（无限循环），.mui-progressbar-in 表示已初始化。',
    'API：mui(el).progressbar().setProgress(n) 更新、.hide() 关闭；创建时也可传 {progress: 20}。',
    '页面顶部进度条无需写 DOM，直接 mui("body").progressbar()。'
  ]),

  /* ---------------- 选择器 ---------------- */
  e('picker.html', 'picker', '选择器 picker', 'iOS 风格滚轮选择器，单列与多列都有。', 'h5', [
    '依赖 mui.picker.js + mui.picker.css；用 new mui.PopPicker() 创建。',
    'setData() 填数据（多列传多组），show() 弹出；setSelectedIndex / setSelectedValue 设默认值，用完 dispose() 释放。'
  ]),
  e('dtpicker.html', 'picker', '日期时间选择器', '年/月/日/时/分的滚轮组合，各平台表现统一。', 'h5', [
    '依赖 mui.dtpicker.js + mui.dtpicker.css；用 new mui.DtPicker({type: "datetime"}) 打开。',
    'type 还可取 date / time / month / hour；beginDate、endDate 限制可选范围。'
  ]),

  /* ---------------- 轮播与滑动 ---------------- */
  e('slider-default.html', 'slider', '图片轮播', '首页 banner 的基础轮播：自动播放、分页圆点、无缝循环。', 'h5', [
    '结构是 .mui-slider > .mui-slider-group > .mui-slider-item，圆点由 .mui-slider-indicator 自动生成。',
    '自动播放靠 JS 配置：mui(".mui-slider").slider({interval: 3000})，interval 传 0 即关闭自动播放。',
    '要无缝循环，需在 .mui-slider-group 上加 .mui-slider-loop，并首尾各重复一张图。'
  ]),
  e('slider-with-title.html', 'slider', '轮播 + 悬浮标题', '图片上叠一行说明文字，图文类 banner 的常见做法。', 'h5', [
    '标题绝对定位在图片底部，加半透明渐变保证可读性。'
  ]),
  e('slider-table-default.html', 'slider', '图文表格轮播', '表格形状的图文组合，适合商品位、专题位。', 'h5', [
    '把 .mui-table-view 放进 slider-item，一次轮播多行数据。'
  ]),
  e('slider-table-pagination.html', 'slider', '轮播 + 自定义分页', '用页码/索引代替圆点，轮播与分页条双向联动。', 'h5', [
    '分页指示器与 slider 通过 index 互相同步，需要监听 slide 事件。'
  ]),
  e('slider-native.html', 'slider', '原生轮播', '用 5+ 原生控件实现轮播，图和文字由原生层绘制。', 'plus', [
    '依赖 plus 原生能力，浏览器内无法预览。'
  ]),

  /* ---------------- 下拉刷新 ---------------- */
  e('pullrefresh.html', 'refresh', '下拉刷新 + 上拉加载', '单页面内实现下拉刷新与触底加载更多，最常用的写法。', 'h5', [
    'mui.init 里配置 pullRefresh.down / .up 两个回调。',
    '滚动容器必须是 .mui-scroll-wrapper + .mui-scroll 两层结构。'
  ]),
  e('pullrefresh_main.html', 'refresh', '下拉刷新（双 webview·主页面）', '主页面只负责外层，内容交给子 webview，滚动性能更好。', 'plus', [
    '主页面用 plus.webview 创建内容页，并接管下拉刷新的手势通知。',
    '与 pullrefresh.html 的单页方案对比，是性能与复杂度的取舍。'
  ]),
  e('pullrefresh_sub.html', 'refresh', '下拉刷新（双 webview·子页面）', '上一条示例里真正承载列表内容的子页面。', 'plus', [
    '子页面负责渲染列表，把滚动到底的事件通知主页面。'
  ]),
  e('pullrefresh_with_tab.html', 'refresh', '选项卡 + 下拉刷新', '多个 tab 各自拥有一份下拉刷新列表，切换时保留各自状态。', 'h5', [
    '每个 tab 面板都是独立的 mui-scroll-wrapper，各自 init 一次。',
    '注意切换 tab 时不要重复初始化，否则会重复插入刷新提示元素。'
  ]),

  /* ---------------- 图片 图标 手势 ---------------- */
  e('icons.html', 'media', '内置图标 icon', 'MUI 自带的图标字体全集，页面里直接按类名使用。', 'h5', [
    '用法 <span class="mui-icon mui-icon-xxx">，图标即文字，可用 font-size 缩放。'
  ]),
  e('icons-extra.html', 'media', '扩展图标 icons-extra', '在主图标集之外补充的一套图标，需要额外引入样式。', 'h5', [
    '依赖 css/icons-extra.css，类名为 .mui-icon-extra-*。',
    '图标数量多时注意首屏体积。'
  ]),
  e('imageviewer.html', 'media', '图片预览 imageViewer', '点击缩略图全屏放大、双指缩放、左右滑动切换。', 'h5', [
    '依赖 mui.imageViewer.js 插件。',
    '插件会把页面里一组 img 变成可缩放、可左右切换的相册，索引与关闭交互动画都由插件管理。'
  ]),
  e('imageviewer-native.html', 'media', '图片预览（原生）', '用 5+ 原生图片查看器，支持更顺滑的缩放旋转。', 'plus', [
    '依赖 plus.nativeUI.previewImage，需 App 环境。'
  ]),
  e('lazyload-image.html', 'media', '图片延迟加载', '滚动到视口才加载图片，长列表的必备优化。', 'h5', [
    '依赖 mui.lazyload.js（或 mui.lazyload.img.js）。',
    '真实地址写在 data-lazyload 上，占位图写在 src。'
  ]),
  e('locker-dom.html', 'media', '手势图案锁屏', '九宫格连线解锁，可用于 App 隐私保护。', 'h5', [
    '依赖 mui.locker.js，在 canvas/容器上监听触摸轨迹。',
    '可作为「H5 手势交互」的学习样本。'
  ]),

  /* ---------------- 网络请求 ---------------- */
  e('ajax.html', 'net', 'Ajax 网络请求', 'mui.ajax 的完整用法：GET / POST、超时、成功失败回调。', 'mix', [
    'mui.ajax 与 jQuery 的 $.ajax 用法基本一致，便于迁移。',
    '还有 mui.get / mui.post / mui.getJSON 等简写形式。'
  ]),

  /* ---------------- 第三方集成 ---------------- */
  e('echarts.html', 'integration', 'ECharts 图表', '在 MUI 页面里嵌入 ECharts 折线/柱状图。', 'mix', [
    '引入 js/echarts.js 后，给一个定高容器即可初始化图表。',
    '注意容器必须在可见状态下初始化，否则尺寸为 0。'
  ]),
  e('beecloud.html', 'integration', '云支付 BeeCloud', '接入第三方聚合支付，演示下单与支付流程。', 'plus', [
    '依赖 js/beecloud.js 与服务端签名，需真实商户配置才能跑通。',
    '适合作为「第三方 SDK 如何嵌进 MUI」的参考。'
  ]),
  e('clouddb_wilddog.html', 'integration', '云数据库 Wilddog', '用野狗实时数据库做数据读写与实时同步。', 'mix', [
    '演示第三方实时数据库的接入方式与回调结构。',
    '需要 Wilddog 项目配置，无法直接点击运行。'
  ]),
  e('ad.html', 'integration', '广告位 ad', '页面底部的 banner 广告位与点击跳转。', 'mix', [
    '广告图 + 关闭按钮的固定底部布局。',
    '跳转在 App 内用 plus.runtime.openURL，浏览器内用 location。'
  ]),
  e('im-chat.html', 'integration', '聊天窗口', '消息气泡、输入区、滚动到底部的完整聊天页。', 'mix', [
    '气泡左右对齐与箭头用 CSS 伪元素绘制。',
    '输入框聚焦时要把内容区滚动到底、并处理键盘弹出留白（需 App）。'
  ]),

  /* ---------------- 典型页面 ---------------- */
  e('login.html', 'page', '登录页', '账号密码登录的完整页面：表单、按钮、第三方登录。', 'mix', [
    '表单校验 + 提交态按钮 + 错误提示，是一套完整交互闭环。',
    '底部第三方登录图标区可作为接入入口。'
  ]),
  e('setting.html', 'page', '设置页', '多个设置板块 + 分组列表，最贴近真实 App 的页面。', 'mix', [
    '用 .mui-table-view 分组、.mui-table-view-divider 做组标题。',
    '包含开关、右箭头、副标题等设置页常见元素。'
  ]),
  e('info.html', 'page', '关于页', 'App 信息、二维码、检查更新、创建桌面快捷方式。', 'mix', [
    '综合使用了弹窗、下载、保存图片等能力。',
    'App 专属能力（快捷方式、相册）在浏览器中不可用。'
  ]),
  e('feedback.html', 'page', '问题反馈页', '意见反馈表单：文字、常用问题、联系方式。', 'h5', [
    '依赖 css/feedback.css 与 js/feedback.js 两个页面级资源。',
    '是「页面级自定义样式 + 组件样式共存」的示范。'
  ]),
  e('guide.html', 'page', '启动引导页', '首次进入 App 的功能介绍轮播，最后一屏关闭引导。', 'mix', [
    '整页一个 slider，每屏一张图 + 一段文案。',
    '关闭引导调用原生能力，需 App 环境。'
  ]),

  /* ---------------- 最佳实践 ---------------- */
  e('best-practices/list-to-detail/listview.html', 'practice', '列表 → 详情（列表页）', '官方推荐的多页面流转范式：列表页预加载详情页再点击打开。', 'plus', [
    '用 mui.preload 预加载详情页，点击时直接 show，做到秒开。',
    '这是 MUI 多 webview 架构的核心用法，需 5+ 环境。'
  ]),
  e('best-practices/list-to-detail/detail.html', 'practice', '列表 → 详情（详情页）', '详情页如何接收参数、如何自定义返回逻辑。', 'plus', [
    '通过 webview 自定义参数或 localStorage 传递列表项数据。',
    '复写 mui.back 可以在返回前做二次确认。'
  ])
];

/* ---------------- 框架结构说明（用于「框架总览」页） ---------------- */
window.MUI_SHOWCASE.architecture = {
  intro: 'MUI（DCloud 出品）是一套面向移动端的 HTML5 前端框架：CSS 层提供与原生的 iOS/Android 一致的界面组件，JS 层提供 mui.init、插件与手势能力，并与 5+ App 运行时配合，让同一套页面既能跑在浏览器里，也能跑在 App 的原生 webview 里。',
  layers: [
    {
      name: '基础样式层',
      role: '重置、变量、栅格、图标字体',
      files: ['css/mui.css', 'css/mui.min.css'],
      points: ['盒子模型与移动端默认样式重置', '字体图标 .mui-icon 字体文件', '栅格 .mui-grid-view / 文字层级 h1~h6 / 通用工具类']
    },
    {
      name: '组件样式层',
      role: '导航栏、列表、按钮、表单、弹窗……',
      files: ['css/mui.css'],
      points: ['.mui-bar-nav 顶部导航栏 / .mui-bar-tab 底部选项卡', '.mui-content 内容区 / .mui-table-view 列表', '.mui-btn 按钮 / .mui-input-group 表单 / .mui-card 卡片', '.mui-popover .mui-modal .mui-actionsheet 弹出层', '.mui-slider 轮播 / .mui-progressbar 进度条 / .mui-badge 角标']
    },
    {
      name: '扩展样式（插件）',
      role: '按需引入，不打包进主样式',
      files: ['css/mui.picker.css', 'css/mui.dtpicker.css', 'css/mui.poppicker.css', 'css/mui.listpicker.css', 'css/mui.indexedlist.css', 'css/mui.imageviewer.css', 'css/icons-extra.css'],
      points: ['每个插件都是一对 css + js 文件', '用到哪个引哪个，避免主包过大']
    },
    {
      name: '核心 JS 层',
      role: '初始化、手势、DOM 操作、网络',
      files: ['js/mui.js', 'js/mui.min.js'],
      points: ['mui.init 配置路由/手势/下拉刷新等全局行为', 'mui.os 环境判断、mui.plusReady 等待原生就绪', 'mui.each / mui.extend / mui.ajax / mui.get / mui.post', 'mui.openWindow / mui.preload / mui.back 页面管理', 'mui-scroll-wrapper 自研滚动，替代原生滚动']
    },
    {
      name: '插件 JS 层',
      role: '组件行为扩展',
      files: ['js/mui.picker.js', 'js/mui.dtpicker.js', 'js/mui.poppicker.js', 'js/mui.listpicker.js', 'js/mui.indexedlist.js', 'js/mui.imageViewer.js', 'js/mui.lazyload.js', 'js/mui.locker.js', 'js/mui.pullToRefresh.js', 'js/mui.view.js', 'js/webviewGroup.js'],
      points: ['mui.picker 滚轮选择器 / mui.dtPicker 日期时间', 'mui.indexedlist 索引列表', 'mui.lazyload 图片懒加载', 'mui.locker 手势锁屏']
    },
    {
      name: '5+ 原生能力',
      role: 'App 独有的能力，浏览器里不可用',
      files: ['manifest.json'],
      points: ['plus.webview 多窗口：预加载、显示隐藏、页面间通信', 'plus.nativeObj 原生绘制 / plus.nativeUI 原生界面', 'plus.runtime 打开外部链接、检查更新、创建快捷方式', 'plus.gallery 相册、plus.nativeUI.pickDate 原生日期']
    },
    {
      name: '第三方依赖',
      role: '示例中用到的外部库',
      files: ['js/jquery.min.js', 'js/echarts.js', 'js/city.data.js', 'js/beecloud.js', 'js/artTmpl.js'],
      points: ['ECharts 图表、jQuery、城市数据', 'BeeCloud 支付、Wilddog 云数据库']
    }
  ],
  structure: [
    { path: 'index.html', desc: '应用入口页（骨架，plusready 后调用原生 API）' },
    { path: 'manifest.json', desc: '5+ App 打包配置：图标、权限、启动页' },
    { path: 'css/', desc: 'MUI 全部样式与插件样式' },
    { path: 'js/', desc: 'MUI 核心脚本、插件脚本与第三方库' },
    { path: 'my_img/', desc: '各类示例与页面用到的图片资源' },
    { path: 'examples/', desc: '全部示例页面（本浏览器的数据来源）' },
    { path: 'examples/showcase/', desc: '本示例浏览器（新增）' }
  ],
  quickstart: [
    '<!DOCTYPE html>',
    '<html>',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">',
    '  <link rel="stylesheet" href="css/mui.min.css">',
    '</head>',
    '<body>',
    '  <header class="mui-bar mui-bar-nav">',
    '    <a class="mui-action-back mui-icon mui-icon-left-nav mui-pull-left"></a>',
    '    <h1 class="mui-title">页面标题</h1>',
    '  </header>',
    '  <div class="mui-content">',
    '    <ul class="mui-table-view">',
    '      <li class="mui-table-view-cell">列表项</li>',
    '    </ul>',
    '  </div>',
    '  <script src="js/mui.min.js"></script>',
    '  <script>',
    '    mui.init();',
    '  </script>',
    '</body>',
    '</html>'
  ],
  modes: [
    { key: 'h5',   name: 'H5 可直接预览', desc: '纯 CSS / 核心 JS 组件，浏览器里效果与 App 内一致。' },
    { key: 'mix',  name: '部分需 App',    desc: '界面可预览，但相册、支付、原生选择器等能力需要 5+ 运行时。' },
    { key: 'plus', name: '仅 5+ App',     desc: '依赖多 webview、nativeObj 等原生架构，网页里只能阅读源码。' }
  ],

  /* 按 mui 官网「原生UI」章节逐条核对的结果（2026-12 核对） */
  official: {
    source: 'https://mui.dcloud.net.cn/ui/',
    note: '以官网「原生UI」章节的组件清单为准，逐条对照 examples 目录里有没有对应示例。',
    items: [
      { name: 'accordion 折叠面板', ids: ['accordion', 'tableviews-with-collapses'], state: 'ok' },
      { name: 'actionsheet 操作表', ids: ['actionsheet', 'actionsheet-plus'], state: 'ok' },
      { name: 'badge 数字角标', ids: ['badges', 'buttons-with-badges', 'tableviews-with-badges'], state: 'ok' },
      { name: 'button 按钮（含加载中）', ids: ['buttons', 'buttons-with-icons', 'buttons-with-block', 'buttons-with-loading'], state: 'ok' },
      { name: 'cardview 卡片视图', ids: ['card'], state: 'ok' },
      { name: 'checkbox 复选框', ids: ['checkbox'], state: 'ok' },
      { name: 'dialog 对话框（含 toast）', ids: ['dialog'], state: 'ok' },
      { name: '图片轮播', ids: ['slider-default', 'slider-with-title'], state: 'ok' },
      { name: 'grid 12 列栅格', ids: ['grid-default', 'tab-vertical-scroll'], state: 'partial' },
      { name: 'icon 图标', ids: ['icons', 'icons-extra'], state: 'ok' },
      { name: 'input 表单输入', ids: ['input'], state: 'ok' },
      { name: 'list 列表（含图文列表）', ids: ['tableviews', 'media-list', 'list-triplex-row'], state: 'ok' },
      { name: 'numbox 数字输入框', ids: ['numbox'], state: 'ok' },
      { name: '侧滑导航 offcanvas', ids: ['offcanvas-drag-left', 'offcanvas-drag-right', 'offcanvas-drag-down'], state: 'ok' },
      { name: 'popover 弹出菜单', ids: ['popovers'], state: 'ok' },
      { name: 'picker 选择器', ids: ['picker', 'dtpicker'], state: 'ok' },
      { name: 'progressbar 进度条', ids: ['progressbar'], state: 'ok' },
      { name: 'transparentBar 透明标题栏', ids: ['nav_transparent', 'nav_transparent_native'], state: 'ok' },
      { name: 'radio 单选框（含列表式）', ids: ['radio'], state: 'ok' },
      { name: 'range 滑块', ids: ['range'], state: 'ok' },
      { name: 'scroll 区域滚动', ids: ['pullrefresh', 'tab-vertical-scroll'], state: 'partial' },
      { name: 'slide 轮播组件', ids: ['slider-table-default', 'tab-with-viewpagerindicator', 'grid-pagination'], state: 'ok' },
      { name: 'switch 开关', ids: ['switches'], state: 'ok' },
      { name: '遮罩蒙版 mask', ids: [], state: 'missing' },
      { name: 'poppicker 单/多级选择器', ids: [], state: 'missing' }
    ],
    gaps: [
      { name: '遮罩蒙版 .mui-backdrop', note: '官网有独立专章；本套 examples 没有单独示例，只在 offcanvas / popover 内部被间接使用。' },
      { name: '区域滚动 scroll 的独立用法', note: '.mui-scroll-wrapper + .mui-scroll 的初始化、scrollTo / scrollToBottom，没有专门示例，只能从下拉刷新和竖向选项卡里反推。' },
      { name: '12 列栅格的独立示例', note: '官网用「.mui-row + .mui-col-xs-*」讲响应式栅格；本套只在九宫格、侧边选项卡里用了栅格类，没有对照示例。' },
      { name: 'poppicker 单/多级选择器', note: '项目里有 js/mui.poppicker.js，但没有对应示例页面；picker 只演示了 PopPicker 的基础用法。' }
    ]
  }
};

/* --------------------------------------------------------------------------
 * Hello MUI 官方示例目录（原版首页 hellomui/list.html 的「Hello mui」列表）
 * 分组名、子项名都照搬原版；原版没有的新增示例，归到「更多」或在对应组里补一项。
 * 每个 id 对应 catalog 里的一条示例，全部 94 条恰好出现一次。
 * ------------------------------------------------------------------------ */
window.MUI_SHOWCASE.helloIndex = {
  source: 'https://www.dcloud.net.cn/hellomui/list.html',
  groups: [
    { key: 'accordion', en: 'accordion', zh: '折叠面板', items: [['accordion', '折叠面板']] },
    { key: 'actionsheet', en: 'actionsheet', zh: '操作表', items: [['actionsheet', 'H5模式actionsheet'], ['actionsheet-plus', '原生模式actionsheet']] },
    { key: 'ajax', en: 'ajax', zh: '网络请求', items: [['ajax', '网络请求']] },
    { key: 'badge', en: 'badge', zh: '数字角标', items: [['badges', '数字角标']] },
    { key: 'button', en: 'button', zh: '按钮', items: [
      ['buttons', '普通按钮'], ['buttons-with-icons', '带图标的按钮'], ['buttons-with-badges', '带数字的按钮'], ['buttons-with-block', '块级按钮'], ['buttons-with-loading', '加载中按钮']
    ] },
    { key: 'cardview', en: 'cardview', zh: '卡片视图', items: [['card', '卡片视图']] },
    { key: 'checkbox', en: 'checkbox', zh: '复选框', items: [['checkbox', '复选框']] },
    { key: 'datetime', en: 'date time', zh: '日期时间', items: [['dtpicker', 'H5模式'], ['date', 'native模式']] },
    { key: 'dialog', en: 'dialog', zh: '消息框', items: [['dialog', '消息框']] },
    { key: 'gallery-slider', en: 'gallery slider', zh: '图片轮播', items: [['slider-default', '默认样式'], ['slider-with-title', '下方悬浮标题'], ['slider-native', '原生模式']] },
    { key: 'gallery-table', en: 'gallery table', zh: '图文表格', items: [['slider-table-default', '默认样式'], ['slider-table-pagination', '左右滑动分页样式']] },
    { key: 'grid', en: 'grid', zh: '9宫格', items: [['grid-default', '默认样式'], ['grid-pagination', '可左右滑动的9宫导航']] },
    { key: 'icon', en: 'icon', zh: '图标', items: [['icons', '内置图标'], ['icons-extra', '扩展图标']] },
    { key: 'input', en: 'input', zh: '输入框', items: [['input', '输入框']] },
    { key: 'list', en: 'list', zh: '列表', items: [
      ['tableviews', '普通列表'], ['tableviews-with-badges', '右侧带数字角标'], ['list-with-input', '列表带input类控件'], ['list-triplex-row', '三行列表'], ['tableviews-with-collapses', '二级列表'], ['tableviews-with-swipe', '滑动触发列表项菜单']
    ] },
    { key: 'media-list', en: 'media list', zh: '图文列表', items: [['media-list', '图文列表']] },
    { key: 'nav', en: 'nav bar', zh: '导航栏', items: [['nav', '默认实现'], ['nav_transparent', '透明渐变'], ['nav_transparent_native', '透明渐变（原生）'], ['nav-nativeObj', '原生标题栏 nativeObj']] },
    { key: 'numbox', en: 'number box', zh: '数字输入框', items: [['numbox', '数字输入框']] },
    { key: 'offcanvas', en: 'off canvas', zh: '侧滑导航', items: [
      ['offcanvas-drag-right-plus-main', 'webview模式右滑菜单'], ['offcanvas-drag-right-plus-menu', '配套：右滑菜单页'],
      ['offcanvas-drag-left-plus-main', 'webview模式左滑菜单'], ['offcanvas-drag-left-plus-menu', '配套：左滑菜单页'],
      ['offcanvas-drag-right', 'div模式右滑菜单'], ['offcanvas-drag-left', 'div模式左滑菜单'], ['offcanvas-drag-down', 'div模式下拉菜单']
    ] },
    { key: 'pagination', en: 'pagination', zh: '分页', items: [['pagination', '分页']] },
    { key: 'picker', en: 'picker', zh: '选择器', items: [['picker', '选择器']] },
    { key: 'popover', en: 'popover', zh: '弹出菜单', items: [['popovers', '弹出菜单']] },
    { key: 'progressbar', en: 'progress bar', zh: '进度条', items: [['progressbar', '进度条']] },
    { key: 'pullrefresh', en: 'pull to refresh', zh: '下拉刷新和上拉加载更多', items: [
      ['pullrefresh', '默认实现'], ['pullrefresh_with_tab', '选项卡切换+下拉刷新'], ['pullrefresh_main', '双 webview 主页面'], ['pullrefresh_sub', '双 webview 子页面']
    ] },
    { key: 'radio', en: 'radio', zh: '单选框', items: [['radio', '单选框']] },
    { key: 'range', en: 'range', zh: '滑块', items: [['range', '滑块']] },
    { key: 'switch', en: 'switch', zh: '开关', items: [['switches', '开关']] },
    { key: 'tabbar', en: 'tab bar', zh: '选项卡', items: [
      ['tabbar', '底部选项卡-div模式'], ['tabbar-labels-only', '底部选项卡-文字模式'], ['tabbar-with-submenus', '底部选项卡-二级菜单(div)'],
      ['tab-webview-main', '底部选项卡-webview模式'],
      ['tab-webview-subpage-about', '配套：webview 子页·关于'], ['tab-webview-subpage-chat', '配套：webview 子页·消息'], ['tab-webview-subpage-contact', '配套：webview 子页·通讯录'], ['tab-webview-subpage-setting', '配套：webview 子页·设置'],
      ['tab-with-segmented-control', '顶部选项卡-div模式'], ['tab-with-viewpagerindicator', '顶部选项卡-可左右拖动(div)'],
      ['tab-top-webview-main', '顶部选项卡-webview模式'],
      ['tab-top-subpage-1', '配套：顶部 webview 子页 1'], ['tab-top-subpage-2', '配套：顶部 webview 子页 2'], ['tab-top-subpage-3', '配套：顶部 webview 子页 3'], ['tab-top-subpage-4', '配套：顶部 webview 子页 4'], ['tab-top-subpage-5', '配套：顶部 webview 子页 5'],
      ['tab-with-segmented-control-vertical', '左侧选项卡-div模式'], ['tab-vertical-scroll', '左侧选项卡-div模式-滚动监听']
    ] },
    { key: 'typography', en: 'typography', zh: '文字', items: [['typography', '文字排版']] },
    { key: 'templates', en: '', zh: '模板', items: [
      ['ad', 'advertisement（广告模板）'], ['echarts', 'chart（EChart 图表）'], ['im-chat', 'chat（聊天窗口）'], ['clouddb_wilddog', 'cloud DB（云端数据库）'], ['beecloud', 'cloud Pay（云端支付）'],
      ['feedback', 'feedback（问题反馈）'], ['imageviewer', 'image viewer（图片预览）'], ['imageviewer-native', 'image viewer·原生模式'],
      ['indexed-list', 'indexed list·展示模式'], ['indexed-list-select', 'indexed list·选择模式'], ['lazyload-image', 'lazyload（懒加载）'], ['locker-dom', 'locker（手势图案锁屏）'],
      ['login', 'login（登录）'], ['setting', 'setting（设置）- div窗体切换示例'],
      ['best-practices--list-to-detail--listview', '最佳实践·列表 → 详情（列表页）'], ['best-practices--list-to-detail--detail', '最佳实践·列表 → 详情（详情页）']
    ] },
    { key: 'more', en: '', zh: '更多', items: [['modals', 'modal（弹出窗口）'], ['message-bottom', 'message bottom（底部提醒条）'], ['info', 'info（关于）'], ['guide', 'guide（引导页）']] }
  ]
};
