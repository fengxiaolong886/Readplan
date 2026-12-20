# 书脉：多书交互阅读原型

[在线展示](https://fengxiaolong886.github.io/Readplan/)

项目根目录：`D:\ProjectCenter\书脉`。2026-10-25 已从 AIGC 项目的临时工作目录整体迁出，后续开发、资源和验收记录均在本目录维护。

这是用于体验的本地网站原型，包含 Three.js 图谱、双书26篇原文精读、全书导航、节点详情、来源、导读、章节搜索与 JSON 导出。没有自动拆书后端，没有上传或发布。

当前为第二版“思路空间”：按用户反馈改为深色科技感界面，以真实深度上的晶体、核心轨道、体积感背景和光点路径呈现结构；支持相机聚焦穿行与自动巡航。深度与位置只作结构示意，不作为论证依据。第一版界面文件保存在 `versions/v1/`。

## 启动

公开仓库用于维护代码。完整本地阅读功能需要从获授权的原项目副本恢复书目、原书、章节包及生成资源，具体路径见 `.gitignore` 中的阅读材料条目。恢复到相同相对路径后即可运行原有启动、构建和测试命令。个人书架状态文件 `data/shelf-state.json` 可按需单独恢复。

在本目录运行 `node server.mjs`，打开 http://127.0.0.1:5187/。静态成品在 `dist/`，已包括 Three.js 和字体，无需网络也无需先安装依赖。双击 `启动原型.cmd` 也可启动本地服务。

## 思想宇宙

从首页或书架打开「思想宇宙」。首版按三个研究问题串联七本书，图中实线表示有书内材料可定位的论述，虚线表示分析推断或待验证关系。详情说明证据范围，可直达导读和资料来源。研究问题及个人观点历史保存在当前浏览器与访问地址下，可用 JSON 导出备份和合并导入。运行 `node tests/universe.test.mjs` 和 `node qa-universe.mjs` 分别检查数据及桌面和手机交互。

### 开源评估

| 候选 | 验证情况与首版取舍 |
| --- | --- |
| [Graphify](https://github.com/Graphify-Labs/graphify) | 安装实测 `graphifyy 0.9.127`（包元数据 Apache-2.0）。CLI 识别出两份合成中文 Markdown，`--code-only` 跳过正文，当前 CLI 的 `--backend none` 返回不支持。中文语义抽取需要另选模型，本轮未验证其抽取质量。借鉴显式关系和推断关系分开标注的做法，保留 JSON 输出。 |
| [LightRAG](https://github.com/HKUDS/LightRAG) | MIT。上游支持图检索、实体关系抽取与引用问答，需要配置生成模型和嵌入，后续适合在选定本地模型后用公开中文语料试验。本轮进行了上游兼容性评估。 |
| [Microsoft GraphRAG](https://github.com/microsoft/graphrag) | MIT。适合作为跨文档社区与全局综合的参考，索引成本和模型配置超过首版需求。本轮进行了上游兼容性评估。 |
| [Three.js](https://github.com/mrdoob/three.js) | MIT。直接复用书脉已内置的 Three.js 和 BookGraph，包括场景、相机控制、节点与连线渲染。 |

首版用带来源的样本关系验证阅读流程，不会自动处理私有书籍。发现引擎、时间轴、盲区探测、待读推荐以及多个作者的专题对照可据此逐步增加。开放问题先以待验证关系呈现。

## 书架

站点首页展示已读、待读、导读和原文精读数量。首页按主要阅读主题整理已读书目，可点主题或搜索书名进入书架。书架也可从精读页左栏进入，地址为 http://127.0.0.1:5187/library.html 。

《中国文化的精神》和《天下格局》的精读入口位于首页和书架。原有带 `book` 或 `view` 的首页链接会转到精读页并保留参数。

在首页「待读清单」或书架点击「增加待读」。书名必填，作者和主题选填。待读书目旁可点「标为已读」，打开书页可以「移回待读」。首页的书目和主题统计会同步更新。

初始书目在 `dist/reading-2026/books.json`。新增书目和阅读状态由本地服务保存到 `data/shelf-state.json`，文件在第一次修改时创建，刷新和重启后继续使用。备份书架改动时可直接复制此文件。

各书的纯文字导读在 `dist/reading-2026/guides/<id>.md`，打开哪本就读取哪本，编辑后刷新即可查看。新书的 ID 在书页地址中，补入对应 ID 的导读或思考文件后，书页自动显示该内容。导读数量按实际文件统计。新导读依据公开资料，版本与覆盖情况见各页。原文精读由原有章节内容构建流程维护。

专项检查使用 `node tests/reading-2026.test.mjs`。启动本地服务后，可以用 `node qa-home.mjs` 和 `node qa-reading-2026.mjs` 检查初始首页与书架。`node qa-shelf-management.mjs` 使用隔离的书架文件验证新增、状态变更和首页同步。

每本书的导读可跳转到「思考与辨析」。模块包含写作选择、解释边界、观点与论据、分歧与适用条件。小说采用作品内的立场或明确标注的不同读法。内容在 `dist/reading-2026/reflections/<id>.json`，只读取当前打开书目的模块。两本原文精读也提供入口。

已有电子版的书可在导读页打开「原书插图」。《中国文化的精神》的 36 张正文插图按原书章节和顺序展示，可点击查看大图。《天下格局》的现有电子版正文无图。插图索引随 `npm run build:content` 生成，回归检查使用 `node qa-illustrations.mjs`。

公开可核验的原书插图、图表和内页书影登记在 `content/public-illustrations.json`，图片保存在 `dist/readings/public-illustrations/`。导读页标明版本和来源，已知页码随图标注，漫画改编注明收录版本。

检查可运行 `node tests/reflections.test.mjs`，并在启动本地服务后运行 `node qa-reflections.mjs`。

## 两本书的切换与维护（2026-10-26）

左侧「选择书籍」可在《中国文化的精神》和《天下格局》之间切换；手机先打开目录，全屏时在右侧「章节目录」切换。URL记录当前书籍，刷新保留所选书。原书目录、图谱、导读、原文、署名、来源和导出同步切换。笔记按章节包ID隔离，只留本浏览器，不随导出。

- 《中国文化的精神》：十章，保持原有第一章默认入口及交互；519个正文块、36张插图。
- 《天下格局：文明转换关口的世界》：2024年版，许倬云著述、冯俊文整理；八讲与序、导言、结语、四附录、后记共16篇，933块分析范围原文。默认进入第一讲。版权、题名、课程名单22块有单独原文入口，封面保留原EPUB。正文无插图，不补造图片。

直接打开新书：http://127.0.0.1:5187/?book=tianxia 。完整交付和质量范围见 [天下格局制作交付记录](docs/content/天下格局制作交付记录.md)。两书均为AI辅助初稿，人审及真实试读pending。全书导航是分析组织，跨篇论证未逐条独立核验。

新增书籍的登记在 `content/books.json`；包在 `content/chapters/<bookId>/`。`npm run content:check`校验两书全部26包、各自原文及全库ID唯一；`npm run build:content`通过后统一生成注册表、双书原文、视图适配器和分析Markdown。脚本需要Python标准库，可设SHUMAI_PYTHON。

`dist/chapter-registry.js`导出libraryBooks/libraryPackages/librarySources供双书使用；chapterPackages/chapterSources兼容导出仍仅指旧书。当前书由src/chapter-content.js动态绑定，不能仅按number或重复的d008跨书取数据。src/library-model.js负责新书目录总览；不使用旧书出版网页作为新书来源。

测试：`node qa-library.mjs`检查新书全部篇目、导读原文、例子、自检、双书切换、全屏切书、导出及手机；`node qa-all-chapters.mjs`继续检查旧十章。新书提取的955块定位已通过 `tools/verify-epub-extraction.py` 独立校验，报告为qa/tianxia-source-verification.json。

## 第一章阅读试点（2026-10-26）

《中国文化的精神》第一章默认进入图文联动阅读：桌面左侧大幅3D与图形路线，右侧解释并就地核对原文；手机先看图，再读解释，可按“回到图谱”返回。四段图形路线为“看天过日子→借景写感受→走进画里看→回看人与自然”，表示分析整理的阅读顺序。默认显示主要内容，“展开全部材料”查看真实材料节点；选中关系同步显示解释和原文。总问题是“为什么讲完农事和节日，作者还要讲诗词与绘画？”。帮助、可选复述、本机疑问和例子细读继续可用。

新版：http://127.0.0.1:5187/?book=china-spirit 。原版对照：http://127.0.0.1:5187/?book=china-spirit&view=classic 。新版使用整个阅读区，旧版保留拖动调高。方向键切段、全屏和切书仍可用，输入框不被方向键导航打断。

仅content/chapters/china-spirit/01.json为契约1.2.0/revision4；其余25包保持原样。learning.studyRoute引用已有guideId、关系索引和checkpointId，新组件在dist/study-reading.js/css；数据仍通过统一构建生成。旧版1.1.0继续支持。不要重跑过程作者脚本覆盖返修。

疑问和回答只在当前浏览器，不随JSON导出；同ID旧第一章r3回答可在r4沿用。没有“掌握率”或自动评分。内容与程序已核对，真实试读仍待用户反馈，不能据此宣布理解效果改善。

专项：node tests/study-route.test.mjs、node qa-study-reading.mjs。旧界面回归脚本显式使用view=classic，新QA单独覆盖默认新版和切书恢复。记录见qa/reading-pilot-content-review.md、qa/reading-pilot-reader-trial.md及qa/独立AI审阅_阅读试点.md。可回退文件在versions/reading-pilot-20261026。

## 阅读操作

- 桌面顶部「收起目录／展开目录」切换左栏，记住本机的收缩偏好；移动端继续使用菜单按钮。
- 图谱下方「全屏」扩大阅读空间，右侧可切换「节点解读／章节目录」。退出时恢复原位置。嵌入式浏览器不允许原生全屏时，使用窗口内全屏。窄屏将右侧面板排到下方。
- `→` 或 `↓` 为导读下一步，`←` 或 `↑` 为上一步；尚未开始时，从当前节点接入对应导读。首尾不循环。输入框、原文对话框及标签页自身的键盘导航保留原用途。
- 第一章导读按内容合并为生活、诗词、绘画和结论四段，相关材料一起讲清，不按节点数强行拆段。篇幅按内容需要安排；可放大阅读或收起文字。导读为分析概括，不是逐字引文。
- 导读默认占更大面积，可拖动顶部「调整高度」横条向上拉大、向下缩小；支持触摸拖动，并记住本浏览器的大小偏好。「默认大小」或双击横条可恢复；横条获得焦点后可用上下键调大小，Home／End 调至最小／最大。导读头部也有全屏入口，大面积阅读时仍可退出全屏。
- `Esc` 优先关闭原文窗口；没有对话框时退出全屏。`/` 打开目录搜索；全屏时会切到右侧目录。

布局与快捷键检查：`node qa-layout.mjs`。新增交互逻辑在 `dist/workspace-layout.js`，样式在 `dist/workspace-layout.css`。

导读从规范化章节包构建生成，每段概括附来源文本块编号；样式在 `dist/tour-reading.css`。`node qa-tour-reading.mjs` 检查所有步骤、展开收起、原文回查、全屏和移动端。

## 十章接入（2026-10-26）

本轮交付清单及质量边界：[十章正文制作交付记录](docs/content/十章正文制作交付记录.md)。

用户本轮授权第二至十章，制作与验收记录见 `docs/superpowers/plans/2026-10-26-all-chapters.md`。目录点击任意章直接进入对应精读；图谱、导读、例子、自检、原文与图片同步切换。第一章快捷入口保留。

十章正文共 519 个文本块、36 张原书插图。前置导读（许纪霖）、解题、前后言不作为许倬云正文混入。所有章节均为 AI 辅助初稿，人工复核及真实试读仍待完成；跨章导航分组仍是分析整理。

章节源 `content/chapters/china-spirit/01.json` 至 `10.json`；`npm run content:check` 当前统一检查两书26包，`npm run build:content` 先校验再构建所有包及原文媒体。构建需要 Python 标准库，默认当前机器的 `C:/Dev/LearningLab/.venv/Scripts/python.exe`，也可设 `SHUMAI_PYTHON` 指定解释器。无需联网。

运行时 `dist/chapter-registry.js` 注册两书所有规范包，`dist/chapter-sources.js` 保存十章原文与图片位置；`src/chapter-content.js` 以动态 ES 模块绑定维护当前包；`src/chapter1.js` 保留兼容文件名，实际适配所有章。不要直接手改生成数据。新增章只新增包不等于完成界面接入。

`node qa-all-chapters.mjs` 检查十章目录切换、每段导读及其原文归属、图片、教学入口、全屏方向键、返回第一章与手机布局；截图和报告位于 `qa/`。来源报告汇总在 `qa/content-all.json`。

## 统一内容生产

完整制作回顾及后续执行入口：[第一章制作总结与后续执行指南](docs/content/第一章制作总结与后续执行指南.md)。后续任务先读这份指南，沿用制作和验收要求，不照搬第一章的段数或例子。

后续制作先读 [内容生产规范](docs/content/内容生产规范.md)，按 [数据契约](content/chapter-package.schema.json) 输出章节包，使用 [制作提示模板](docs/content/生产提示模板.md) 与 [人工复核表](docs/content/人工复核表.md)。项目根目录 AGENTS.md 保证后续协作者沿用这些要求。

第一章编辑来源是 `content/chapters/china-spirit/01.json`。它包含节点、关系、导读、核心理解、概念、转场、三例细读、三处自检和复核状态。运行：

```powershell
npm run content:check
npm run build:content
npm test
```

只有全部章节校验通过才重新生成静态数据；`dist/chapter-registry.js`、`dist/chapter-sources.js`、`dist/chapter-content.js`、`dist/chapter1.js` 和 `dist/chapter1-guides.js` 由构建维护，视图适配器在 `src/`。修改内容后必须构建，单独刷新网页不会把 JSON 自动编译。构建也更新 `data/中国文化的精神/第一章分析.md` 至 `第十章分析.md`，避免手工双重维护。

历史骨架用法示例（第二章已存在，不要重复执行；此工具拒绝覆盖）：

```powershell
npm run content:new -- --id china-spirit-02 --book china-spirit --source "data/中国文化的精神/book.json" --document d009 --number 2
```

空字段会被校验拒绝，必须实际阅读和填写。校验其他章节时，可给 `node tools/validate-content.mjs` 传章节包路径和该书提取 JSON 路径。当前网页构建适配十章，原文阅读与教学组件共用。

第一章现在默认展示「主要内容」，用直接说明内容的句子显示全章看法和生活、诗词、绘画；「展开材料」保留历法、节庆和各个诗画例子。节点或导读中的「深入读例子」支持消寒帖逐层解释、诗句词组拆读与《早春图》观看提示。图像不变，提示为分析叠层。自检笔记只保存在本浏览器，参考理解不自动评分。

内容契约 v1.1.0 要求每章说明拆分或合并的理由（tourRationale），每段标出所含材料（coveredNodes）。导读段数不预设，图谱节点也不等于阅读步骤；教学内容按需要提供，未采用的类别应说明原因。第一章四段只是本章的安排。

程序质量报告按章节和修订保存在 `qa/content/`，`qa/content-quality.json` 为最近一次检查摘要；人工复核和读者试读仍为 pending。没有真实审阅或试读记录时，不升级内容状态。新教学交互检查：`node qa-learning.mjs`。

## 内容边界

- 版本：九州出版社／理想国，2018，ISBN 9787510861017。
- 已核对：十章标题和顺序、出版社公开作者自述中的一条短引文。
- 已接入：十章正文 519 个原文文本块、36 张原书插图；各章有自己的主要内容和导读。默认打开第一章，保留其四段导读与11份材料。
- 待完成：真实人工复核与读者试读、纸书页码定位、全书跨章论证逐条核验。
- 三组脉络和章节问题均是原型重建，界面及导出数据保留标记。
- “公开资料样例”来自公开作者自述和出版方简介，不等同于全书论证；与十章正文精读分开。
- 原文、转述、出版方介绍与分析重建分别标识。

## 来源

- [理想国官方页](https://ilixiangguo.com/book/book/view/id/1405)
- [豆瓣阅读正版目录](https://read.douban.com/ebook/60020008/)
- [对外经济贸易大学图书馆书目](https://opac.uibe.edu.cn/opac/book/d7b8de0a4c6e2e23daf88cecf9aa0951)

## 工程

`dist/book.js` 为与界面解耦的书籍数据；`dist/cosmos-graph.js` 为当前 Three.js 展示，使用 Bloom 后处理和立体路径；`dist/app.js` 为交互逻辑；`dist/style.css` 加 `dist/cosmos.css` 为界面样式。`qa.mjs` 为浏览器交互检查，`qa-space.mjs` 为三维空间专项检查，输出在 `qa/`。

第二版视觉基于 data-terminal（seed 250738500）的深色控制台框架；用户明确要求科技感与深邃空间，因此以午夜底色、光晕、紫色重建路径及空间材质覆盖技能的默认克制规则。实线与虚线、文字与来源状态保留；样本内容及核验状态仍在 book.js，未因视觉改版扩充未经核验的书籍事实。

资源：Three.js r186（MIT）；Public Sans、IBM Plex Sans 与 Noto Serif SC（SIL Open Font License）。保留相关许可文件。

## 本地原书与提取数据

用户提供的原书在 `Book/中国文化的精神.epub`；本地提取结果在 `data/中国文化的精神/`，详见其中的 `提取说明.md`。已提取并核验 XHTML 文本和段落定位，图片内文字尚未识别。原 EPUB 和全书提取正文不在静态服务的 `dist/` 中。十章正文和36张插图已单独接入 `dist/chapter-sources.js` 与 `dist/readings/chapter1/` 至 `chapter10/`，仅由本机回环地址服务。原 EPUB 和前后置正文保持在静态目录外；不要把此本地目录直接部署为公开站点。

各章分析与教学内容在规范化章节包，原文阅读界面在 `dist/chapter1-ui.js`，教学组件在 `dist/learning-ui.js`；全部正文原文与媒体构建工具为 `tools/build-all-sources.py`；`tools/build_chapter1.py` 保留第一章旧入口。`npm test` 校验来源指纹、段落、原句、教学引用和关系证据，并故意破坏数据验证校验器会拒绝错误。全书导读署名为许纪霖，未作为许倬云第一章的论据。

提取工具：`tools/extract_epub.py`，使用 Python 标准库。运行方式见提取说明。


## 跨设备私人书库

GitHub Pages 的「连接 GitHub」使用仅限 Readplan-private 的 GitHub 细粒度个人访问令牌，Contents 需要读写权限。各设备独立授权，默认令牌存在当前标签页的 sessionStorage 中，可在个人设备选择记住令牌，退出连接会清除该设备的本地令牌。已合并的档案与待同步修改保留在浏览器本地缓存中，请在个人设备上使用。原有未登录书架与登录后的缓存分开保存，首次连接时合并该站点当前浏览器的原有资料，再次连接时补交未登录期间的书架操作和观点。localhost 和 GitHub Pages 是不同的浏览器来源，旧思想档案可用页面的 JSON 导出、导入迁移。

私有仓库 mobile/sync.json 保存新增书目、已读状态、星级、导读段落位置、精读章节和研究问题及观点版本。客户端用 GitHub Contents API 读取并按文件 SHA 提交，冲突会重新取回合并。不同字段独立更新，同一字段按设备时间取最新值。观点按问题标题合并、按版本去重。切回页面、恢复网络、在前台每分钟以及保存后都会尝试同步。离开设备前可在同步面板点击立即同步。精读自测草稿和疑问仅在本机保存。

在有完整书脉资料的工作区，运行 node tools/pack-private.mjs 生成相邻 Readplan-private 私有仓库的 mobile/ 资源包。脚本只在首次创建时写入 sync.json。私有包需由私有仓库单独提交。公开构建使用 node demo/build.mjs。node tests/cloud.test.mjs 检查合并逻辑，node qa-cloud.mjs 使用本地私有资源和模拟的 GitHub 接口验证两设备流程。

### 本机与网页同步

电脑端在项目 data 目录创建空文件 github-sync.enabled 后，运行 node server.mjs。仅在已配置对应 GitHub 账号的个人电脑启用。服务通过系统 Git 凭据管理器访问固定的 Readplan-private 私有仓库，使用与网页版相同的 mobile/sync.json。启动和运行中每分钟同步，修改书架后也会触发同步。关闭服务时，下一次启动会继续处理。通过本地页面修改书架可以保留字段时间戳和清除评分记录。私有仓库的 data/shelf-state.json 是旧备份，在线同步以 mobile/sync.json 为准。

公开网页直接加载书目对应的封面缩略图，书内插图和原文精读通过授权读取。未登录时网页上的评分和书架操作暂存在本机，连接 GitHub 后合并。测试双向同步可运行 node tests/local-sync.test.mjs。
