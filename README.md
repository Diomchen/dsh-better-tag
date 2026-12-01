<p align="center">
  <img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/banner.png" alt="dsh-better-tag：给会话贴扁平标签，落一枚持久的完成章，并按项目看清节奏与花费" width="100%">
</p>

<h1 align="center">dsh-better-tag</h1>

<p align="center">给 <b>DeepSeek Harness</b> 的会话贴扁平标签、落一枚持久的「完成」章，并在总览里看清节奏与花费。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-better-tag"><img alt="npm" src="https://img.shields.io/npm/v/dsh-better-tag?color=7c9cff"></a>
  <a href="https://www.npmjs.com/package/dsh-better-tag"><img alt="npm downloads" src="https://img.shields.io/npm/dw/dsh-better-tag?color=67c98a"></a>
  <a href="https://github.com/Diomchen/dsh-better-tag/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Diomchen/dsh-better-tag/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/github/license/Diomchen/dsh-better-tag?color=f0a35e"></a>
  <img alt="DSH 0.2.x" src="https://img.shields.io/badge/DSH-0.2.x-1b1d24">
</p>

---

DSH 原生的状态点回答的是「AI 交回了没有」：待你、交回未读、进行中、空闲。它不回答**这件事做完了没有**——因为只有你知道。

`dsh-better-tag` 补上这一层：标签说明这件事**属于什么**，「完成」章说明它**已经收尾**。两者都跟着会话走，重启后还在，发新消息时完成章自动解除。

## 一眼看懂

| 位置 | 你会看到 |
| --- | --- |
| 侧栏行尾 | 最多 2 枚标签 + `+N`，排在时间之前；只读，不抢原生按钮 |
| 行悬停 | 原生 hover 卡片里显示该会话的全部标签与完成章 |
| 行悬停 / `…` 菜单 | ✓ 落章、取消章；「标签…」打开选择器（触屏兜底） |
| 会话标题旁 | 最多 3 枚标签 + `+N`；点芯片或「+ 标签」直接增删 |
| 侧栏「会话总览」 | 跨全部 workspace：**按项目分组**（组头带计数、可折叠）、**标签多选 + 搜索**、全部包含/任一、归档开关、平铺/分组切换、点行进入会话 |
| 总览「活动」页 | **节律**（热力图两种视角：周×小时 / 近一年日历，另有每日活跃曲线）、**投入**（项目表、成本结构、会话花费分布）、**健康**（该回头看的会话、当前状态）；默认近 7 天，可切 30/90/全部 |
| 标签选择器 | 搜索/新建合一、勾选/取消、每行色点就地改色、管理标签、**临时标签**（不入标签库，随会话持久化） |
| 管理标签 | 标签多时搜索、改名、色点改色、删除（级联移除所有引用） |
| 标签包 | 导出 JSON 分享；导入按名字合并，冲突保留本地并报告 |

**不做**：AI 打标、存量批量回填、维度/单选规则、自动归档、多窗口实时推送。

## 截图

> 标「实机」的图来自真实 DSH 窗口；其余为**示例数据**渲染，使用与插件相同的样式和组件结构，方便一次看全功能。

### 侧栏与标题旁（实机）

**侧栏行尾**：标签排在时间之前，最多 2 枚，多出来的收成 `+N`。

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/row-order.png" alt="侧栏行尾：产品、DSH 两枚标签 +1，排在时间之前" width="720">

**标题旁**：打开会话后，标签在标题右侧；点芯片或「+ 标签」即可增删。

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/header-tags.png" alt="会话标题旁的三枚标签与 + 标签按钮" width="1000">

### 悬停、完成章与行菜单（示例数据）

行悬停时显示全部标签（含临时标签）与完成章；行尾 ✓ 落章/取消，「…」菜单里还有「标签…」「取消完成章」「清除临时标签」。

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/sidebar-hover.png" alt="侧栏行悬停：全部标签、完成章与落章操作" width="860">

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/row-menu.png" alt="会话行 … 菜单：标签、取消完成章、清除临时标签" width="560">

### 会话总览（示例数据）

跨全部 workspace，**默认按项目分组**：每个项目一条可折叠的组头（项目色色条 + 会话数 + 待你/已完成计数），**滚动时吸顶**，长列表不会丢掉「现在看的是哪个项目」；组间按「有活要你处理」优先排序，组内仍按状态排。会话行缩进一级、字号与颜色都低一档，跟组头拉出明确层级。项目对不上任何 workspace 的会话收进「未挂靠」组，并显示目录末段，不会被丢掉。worktree 与子目录算进它所属的项目。

筛选只做标签，而且是**多选 + 搜索**：点搜索框弹出全部标签（气泡平铺，一屏看得到十几个），输入即筛，回车切换选中；选中项排成彩色芯片，各自带一个 ×。选两个以上时出现「全部包含 / 任一」切换。顶部计数、组头计数、组内条数都跟着筛选重算；筛空时给的是出口而不是白板。偏好「平铺」时改回单行清单，每行显示项目色点 + 名字；分组/平铺的选择会记住。

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/overview.png" alt="会话总览：按项目分组的清单，组头带计数，未挂靠组显示目录末段" width="1000">

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/overview-picker.png" alt="会话总览：点开搜索框后的标签气泡墙与键盘提示" width="1000">

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/overview-filter.png" alt="会话总览：两个标签选中后的筛选条、全部包含/任一 切换与筛出的会话" width="1000">

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/overview-flat.png" alt="会话总览的平铺模式：每行显示项目色点与名字" width="1000">

### 活动（示例数据）

总览里的第二个标签页，回答三个问题：**什么时候在干、钱和活落在哪个项目、什么在拖**。

- **节律**：热力图两种视角——「周 × 小时」（附每周合计）与「日历」（近一年，每天一格）；每日活跃双面板（轮次实线、工具调用虚线）。图表按容器宽度自适应，宽屏不会被挤在中间。
- **都能读数值**：热力图每格可悬停或键盘聚焦，读数显示在卡片底部；曲线可悬停取点，或用方向键逐日走查；直方图与状态环形悬停即高亮并给出对应数值。
- **投入**：项目表（会话数、轮次、占比、花费、闲置），右侧成本结构（缓存命中率）与会话花费分布（长尾）。
- **健康**：按「花费 × 闲置天数」排的烂尾会话，以及当前状态环形。

数据两层来源：会话投影缓存出成本（毫秒级、准确），会话日志出节律（首次约 5–8 秒，之后按增量只读新增事件；缓存写在 `~/.dsh/storages/better-tag/activity.json`）。打开页面时先出成本与分布，节律显示进度条，算完自动填充。默认窗口**近 7 天**。

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/activity.png" alt="活动页：节律热力图、每日双面板、项目投入表、成本结构、花费分布与健康列表" width="1000">

日历视角（近一年，每格一天，悬停或键盘读取单日）：

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/activity-calendar.png" alt="日历热力图：近一年每天的活跃度，按周分列，含月份标签与数值图例" width="1000">

### 标签选择器与临时标签（示例数据）

顶部只有一个输入框：输入即筛，没有同名标签时出现「新建『x』」；勾选/取消，每行右侧色点就地展开 12 色板 +「随机」，不用离开当前会话。新建标签默认挑当前用得最少的颜色，不会都挤在第一格蓝。**临时标签**只挂当前会话，可「固定」进标签库或移除；底部入口进入管理标签。

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/picker.png" alt="标签选择器：搜索/新建合一的输入框、库标签勾选、每行色点改色、临时标签和管理入口" width="820">

### 管理标签（示例数据）

标签到 8 个以上才出现搜索，从选择器点进来会带上刚才的查询；搜索词表、改名、用色点浮层改色、删除；删除会级联移除所有会话上的引用。

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/manage.png" alt="管理标签：标签多时的搜索、色点改色与删除" width="820">

### 标签包（示例数据）

粘贴 JSON 或选择文件导入；导入按名字合并，并报告新增 / 跳过 / 冲突。导出是总览右上角的「导出标签包」，直接下载 JSON。

<img src="https://raw.githubusercontent.com/Diomchen/dsh-better-tag/main/docs/screenshots/pack.png" alt="导入标签包：JSON 文本、选择文件和导入结果报告" width="820">

## 安装

**DSH Desktop**：打开 **Settings → Plugins**，搜索 `dsh-better-tag` 安装，然后刷新页面。

**`dsh web` / 其他 profile**：

```sh
dsh plugin --profile web add dsh-better-tag
# 装完重启 dsh web
```

**直接从 GitHub 安装**（还没发版时）：

```sh
dsh plugin --profile web add github:Diomchen/dsh-better-tag
```

把 `web` 换成你实际的 profile 名。安装后不需要构建：包内是纯 ESM，零运行时依赖。

## 用法

1. **贴标签**：悬停会话行，点「…」→「标签…」；或打开会话，点标题旁的「+ 标签」。顶部输入框既能搜索也能新建；每行色点直接改色，新建标签会自动分到一个不挤的颜色。
2. **落完成章**：悬停会话行点 ✓，或「…」菜单里选「落完成章」。它会一直留着，直到你发下一条消息或手动取消。
3. **找回来**：点侧栏的「会话总览」，按项目分组看「我这个项目还有多少活」；组头与顶部计数给「待你 / AI 已交回 / 进行中 / 已完成」，在标签框里多选收窄，勾「显示归档」把归档会话也拉出来。
4. **分享一套标签**：总览 →「导出标签包」；别人「导入标签包」后按名字合并，同名不同色会保留本地颜色并报告冲突。
5. **随手记**：选择器里可以打**临时标签**——不入标签库、跟着这条会话存；常用的话点「固定」收进标签库。
6. **看节奏与花费**：总览切到「活动」，先看「什么时候在干」（热力图切「日历」看近一年），再看「钱落在哪个项目」，最后看「哪些会话花了钱又很久没动」。

## 它怎么工作

- **Host 半边**把标签与会话记录写成 `~/.dsh/storages/better-tag/state.json`（尊重 `DSH_HOME`），原子写、串行化，不写会话日志、不注册模型工具。
- **活动统计**另存 `~/.dsh/storages/better-tag/activity.json`：按会话、按天、按周×小时的聚合，400 天上限。首次打开活动页会读一遍历史会话日志（约 5–8 秒，带进度条），之后只读新增事件；日志由 Host 自己的 `sessionPersistence` 解码，插件不解析日志容器格式、也没有 zstd 依赖。
- **Client 半边**通过同源回环接口 `/dsh-better-tag/v1/*` 读写；写入走乐观状态替换，窗口重新可见时重拉。
- **完成章**监听 `api-session/activity`：会话出现新用户消息时自动解除。
- **fork**：子会话继承父会话的标签（含临时标签），不继承完成章。优先包 `sessionController.fork`，并以 `session/created` 事件兜底。

## 数据与隐私

- 数据只在本机：`~/.dsh/storages/better-tag/state.json`（标签与完成章）与 `activity.json`（活动聚合，可随时删除，下次打开重建）（都在 `$DSH_HOME/storages/better-tag/` 下）。
- 回环接口只接受本机请求；所有写请求必须带自定义请求头 `x-better-tag: 1`，跨站页面无法在不触发预检的情况下伪造。
- 不发网络请求、不调用模型、不改会话日志。
- 活动统计只从会话日志里取**事件类型与时间戳**（`turn/start`、`tool/call`）来数轮次和工具调用，不读正文、不存正文；花费来自 DSH 已有的会话投影缓存。
- 删掉插件不会自动删数据；要清空就删上面那个目录。

## 兼容性

- DSH Web / Desktop **0.2.x**；在 **0.2.2-rc.3**（desktop profile）上开发和验证。
- Node.js **>= 22**；零运行时依赖、无构建步骤。
- 支持中英文界面（跟随 DSH 语言设置）。

## 开发

```sh
npm test        # 17 个宿主测试（store / HTTP / activation）
npm run check   # node --check 全部源文件
npm pack --dry-run   # 看会发出去的包内容
```

发布走 tag：`v*` tag 会触发 GitHub Actions —— 跑测试、建 GitHub Release（附 tarball）、`npm publish`。流程和 Trusted Publishing 迁移见 [docs/RELEASING.md](docs/RELEASING.md)。

## 已知边界

- 侧栏行尾是原生的「悬停即隐藏」装饰位：鼠标停在行上时，标签会让位给操作按钮，这是原生行为。
- 标题旁插槽在窄窗口会被裁切，3 + `+N` 的上限可能需要按你的窗口宽度微调。
- 多窗口不做实时同步，靠窗口重新聚焦时重拉。
- 数据只在本机，不含跨设备 / 多人同步。

## English

**dsh-better-tag** puts flat tags on DeepSeek Harness sessions and adds a persistent *done* stamp that only you can set.

- Tags in the sidebar row (before the timestamp), in the native hover card, and beside the session title.
- A done stamp that survives restarts and clears itself when you send the next message.
- An **activity** tab in the overview: weekday × hour heatmap, daily turns vs tool calls, a per-project spend table, cost structure with cache hit rate, a session spend histogram, and the sessions worth a second look. Seven-day window by default.
- A cross-workspace **session overview** grouped by project: collapsible project headers with status tallies, a **multi-select tag filter with search** (pick several tags, switch between all-of and any-of), an archive toggle, and a flat view with a project dot per row. Sessions in a worktree or subdirectory count towards the project that contains them; sessions outside every workspace collect in an *Unassigned* group. Your grouped/flat choice and collapsed groups are remembered.
- Temporary per-session tags, named tag packs (JSON export/import), and tag management with cascade delete.

Install with `dsh plugin --profile web add dsh-better-tag` (or from **Settings → Plugins** in DSH Desktop), then restart `dsh web`. Data stays on this machine in `~/.dsh/storages/better-tag/state.json`; the plugin makes no network requests and never writes session logs. Tested on DSH 0.2.2-rc.3, Node.js >= 22, MIT licensed.

## License

[MIT](LICENSE) © 2026 Diomchen
