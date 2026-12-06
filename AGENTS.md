# 书脉项目协作规则

先读 README.md。内容任务必须再读 `docs/content/第一章制作总结与后续执行指南.md`、`docs/content/内容生产规范.md`、`content/chapter-package.schema.json` 和指定章节包；制作提示及复核模板在 `docs/content/`。

## 内容来源与产物

- 用户的原书在 Book/，提取正文在 data/。不得为修正解读而改写原文、原图、位置或文件指纹。
- 章节分析和导读只编辑 `content/chapters/` 的规范化章节 JSON；用 `npm run build:content` 生成全部章节网页数据。不要直接编辑生成的 `dist/chapter-registry.js`、`dist/chapter-sources.js`、`dist/chapter-content.js`、`dist/chapter1.js`、`dist/chapter1-guides.js`。
- `src/chapter1.js` 保留兼容名称，已是动态多章视图适配器；`src/chapter-content.js` 维护当前章节的动态绑定。`tools/initialize-chapter1.mjs` 只是旧迁移记录，不是日常制作入口。新章节使用 `npm run content:new` 创建空模板，再通读填写；空模板不是合格内容。
- 保持原文、作者的解释、分析者概括及外部补充的区分。不得虚构引文、纸书页码、已核验事实或完整的作者意图。
- 每章交付核心理解、结构与材料角色、具体导读、必要概念与转场、关键例子的深读、可选理解自检、来源与疑点及质量状态。按体裁适配，不为凑模板强加论证。
- 用直接说明内容的句子作标题，先说明意思再保留术语。按实际内容拆分或合并导读，写清 tourRationale 和 coveredNodes；不要预设阶段、节点、例子或自检数量，也不要把一个材料节点自动当成一个导读步骤。

## 校验与质量状态

- 内容修改后执行 `npm run content:check`、`npm run build:content`、`npm test`。界面修改另跑相关 qa-*.mjs 并查看截图。
- 来源检查只证明可定位与逐字引用等机械条件，不能证明概括完全忠实、不能证明人已经读懂。
- AI 自检和独立 AI 审阅都不能记为人工审定。没有真实审阅人与记录，保留 humanReview.pending；没有实际读者反馈，保留 readerTrial.pending。
- 对独立审阅发现的问题先对照原文处理，再更新报告。不得用测试数、字数、节点数替代理解效果。
- 全篇核心的 evidence 必须选择实际支撑概括的句子，不能只挂题名、问候或开场介绍；逐字存在只是必要条件，不是语义支持的证明。
- 脚注未署名就保留未署名；访谈按原文显式说话人及连续发言分开，题前摘句和“对话实录”等结构提示不能冒充发言。

## 多书规则（2026-10-26）

- 用户已明确授权完成《天下格局》全书，含序、导言、八讲、结语、四附录与后记16篇；制作记录见 `docs/content/天下格局制作交付记录.md`。
- `content/books.json` 统一登记 bookId、提取源、包目录、篇目标签及默认入口。中国文化的精神为 `china-spirit`，天下格局为 `tianxia`。
- 两书内部会有同名 d008 和相同 number；查包、原文和状态必须同时以 bookId 隔离。node.id 与 package.id 全库唯一；不把新书第一讲硬套成第3章，界面名称以 units.label 为准。
- `src/chapter-content.js`、`src/chapter1.js` 保留兼容文件名，实际支持双书；`dist/library-sources.js`、`dist/chapter-registry.js` 等均为生成物。旧书兼容导出 chapterPackages/chapterSources 仅指旧书；双书使用 libraryPackages/librarySources/libraryBooks。
- `npm run content:check` 与 `npm run build:content` 已检查／构建两书26包，按各自 sourcePath 选原文；不要调用旧初始化脚本或临时作者脚本覆盖经过复核的包。

2026-10-26 用户明确授权继续完成后续所有章节（第二至十章正文）。进度与集成规则见 `docs/superpowers/plans/2026-10-26-all-chapters.md`。第一章总结是方法及历史快照，多章构建与接入的最新说明以 README 和本文件为准。不得因历史文档中的“后续章节未授权”停止本轮明确任务。

当前只授权本地原型工作；发布、上传原书、外发笔记和启动后续章节制作，均应依据用户对应任务开展，不从旧计划自行推定授权。

## 第一章阅读试点（2026-10-26）

用户已授权试做新阅读方式。当前第一章01.json为schema1.2.0/revision4，learning.studyRoute连接具体问题、既有guides、真实原文、关系和帮助；其余25包保持1.1.0。校验器必须兼容两种版本，不批量迁移旧包。

默认第一章进入新视图，?view=classic保留原版对照；其他章节仍走原界面。dist/study-reading.js/css负责新阅读；BookGraph.setReadingFocus高亮当前真实关系，换场景/换章/切书清除。不要把空间距离当作论证强度。

用户随后明确否定“隐藏图谱、以文字为主”的试点。当前返修必须默认展示3D和图形阅读路线；桌面图文并排，手机图形在前并可返回图谱。展开全部材料是切换图谱细节，不能再次默认隐藏图谱。路线箭头仅为分析整理的阅读顺序。内容包仍r4、26包均未因本次界面返修改写；真实理解验收仍pending。界面前版快照为versions/reading-pilot-visual-20261026。

变更与返修见docs/superpowers/plans/2026-10-26-reading-practicality-pilot.md及执行台账。旧QA的classic入口和新qa-study-reading.mjs都要保留。独立AI审阅不替代真实试读：qa/reading-pilot-reader-trial.md仍pending，不能自动启动天下格局试点或全书推广。
