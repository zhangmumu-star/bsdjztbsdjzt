# 波士顿矩阵图 - AI 数据可视化分析工具

## 背景

构建一个 AI 驱动的对话式数据可视化分析工具。用户上传 CSV 数据后，通过自然语言与 AI 对话，AI 理解意图并自动完成"选图-映射参数-渲染"的全过程。

## 项目信息

- 项目类型：开发类
- 技术栈：纯原生 HTML + JS + CSS + ECharts 5.x + Papa Parse + AI API（DeepSeek/Siliconflow）
- 数据格式：CSV，固定 4 列（数据库、使用量占比、使用量增速、平均成本），GBK/UTF-8 编码
- 数据量：≤10 万行
- AI 服务配置：通过页面设置弹窗配置，保存到浏览器 localStorage；支持 DeepSeek 官方 API 和 SiliconFlow 代理
- 部署方式：纯前端静态页面，支持本地直接打开、本地 HTTP 服务器、Vercel 静态部署三种方式

---

## 约定（必须严格遵守）

### 1. 文件保护约定（白名单模式）

- **允许修改的文件模式**：
  - `index.html`
  - `css/style.css`
  - `js/app.js`
  - `js/csv-parser.js`
  - `js/prompt-builder.js`
  - `js/field-matcher.js`
  - `js/chart-renderer.js`
  - `js/chat-history.js`
  - `api/chat.js`
  - `vercel.json`
  - `package.json`
- **允许新增的文件模式**：
  - `css/**`
  - `js/**`
  - `api/**`
  - `vercel.json`
  - `package.json`
- **允许删除的文件模式**：
  - 无（默认不允许删除任何文件）
- **禁止操作**：不在白名单内的操作一律禁止
- **AGENTS.md 自身保护**：仅允许修改任务状态字段（`- **状态**：` 行），其他内容不可修改
- **超出白名单的操作**：必须先与用户交互确认，获得明确同意后方可执行

### 2. 操作权限分层

#### 角色定义

| 角色 | 允许操作 | 禁止操作 |
|------|---------|---------|
| **方案/设计 Agent** | 创建/修改 AGENTS.md 的状态字段；读取所有代码；写入文档目录 | 修改代码文件；修改配置文件；修改 AGENTS.md 非状态字段 |
| **任务执行 Agent** | 修改白名单内的代码文件；写入指定的输出文件 | 修改 AGENTS.md；超出白名单的操作 |

#### 权限规则

- 子 agent 继承对应角色的权限限制
- 跨权限操作必须与用户交互确认
- 任何角色都**不能修改 AGENTS.md 的非状态字段**

### 3. 任务执行约定

- **任务产出**：每个任务只能产出对应输出文件中指定的内容，写入指定目录
- **任务顺序**：任务按编号顺序执行（严格顺序——任务有明确依赖关系）
- **跳序执行**：用户明确要求时，先确认依赖是否满足，确认后方可执行
- **进度确认**：每个任务开始前，先读取 AGENTS.md 确认当前所有任务的状态进度
- **状态流转规则**：
  - `pending` → `in_progress`（开始执行时更新）
  - `in_progress` → `completed`（任务完成时更新）
  - `in_progress` → `blocked`（遇到阻塞时更新，须说明原因）
  - `blocked` → `in_progress`（阻塞解除后恢复）
  - 任何状态 → `cancelled`（仅用户明确要求时，须确认）
- **任务完成标志**：
  1. 将对应 Task 状态更新为 `completed`
  2. 提交 git

### 4. Git 管理约定

- **专用分支**：`agent/dev`，用于管理任务进度
- **仅限本地**：该分支严禁推送到远程仓库
- **首次设置**：
  ```bash
  git init
  git add .
  git commit -m "init: 项目初始化"
  git checkout -b agent/dev
  ```
- **提交时机**：每个任务完成或中断时，必须提交 git（提交内容仅限任务产出和 AGENTS.md 状态变更）
- **提交信息格式**：`feat: Task x.x - 描述`
- **分支清理**：全部任务完成后，**等待用户发出指令后再删除** `agent/dev` 分支
- **AGENTS.md 清理**：全部任务完成后，**等待用户发出指令后再删除** AGENTS.md
- **未完成时删除指令**：如果用户在任务未全部完成时发出删除分支/AGENTS.md 的指令，**必须先与用户交互确认**，提醒尚有未完成的任务
- **产出物保留**：任务产出的 `css/`、`js/`、`api/` 目录及所有文件永久保留
- **归档流程**（全部任务完成后，**等待用户发出指令后再执行**）：
  ```bash
  # 1. 确保 agent/dev 分支上所有任务已完成并已提交
  # 2. 切换到主分支
  git checkout main
  # 3. 仅拷贝产出物目录（不带入提交历史和 AGENTS.md）
  git checkout agent/dev -- css/ js/ api/ vercel.json package.json index.html
  # 4. 在主分支上提交
  git commit -m "feat: 归档产出物"
  # 5. 删除专用分支
  git branch -D agent/dev
  # 6. 删除 AGENTS.md
  git rm AGENTS.md
  git commit -m "chore: 删除 AGENTS.md"
  ```

### 5. 安全护栏

以下操作**必须**与用户交互确认后方可执行：
- 超出白名单范围的文件操作
- 修改 AGENTS.md 的非状态字段
- 任务未完成时删除分支或 AGENTS.md
- 取消任务（状态变更为 `cancelled`）

#### 安全红线（绝对禁止，不可通过确认绕过）

- **禁止硬编码 API Key**：代码中不得出现硬编码的 API Key
- **AI 只输出配置 JSON**：AI 负责生成 configJSON，ECharts 负责渲染，两者解耦
- **前端画图逻辑必须写通用 renderChart 函数**：不针对特定图表写死
- **全局数据只读**：`window.csvData` 为只读，任何模块不得修改其原始内容

---

## 任务列表

### 第一轮：项目骨架与数据基础

#### Task 1.1 - 项目初始化

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`index.html`、`css/style.css`、`js/app.js`、`api/chat.js`（空壳）
- **内容要求**：
  1. 创建项目目录结构：`css/`、`js/`、`api/`
  2. HTML 骨架：三栏布局（CSV 上传区、对话区、图表渲染区）
  3. CDN 引入 ECharts 5.x、Papa Parse
  4. CSS 基础样式（响应式布局、区域划分）
  5. `api/chat.js` 空壳占位

#### Task 1.2 - CSV 解析与数据预处理

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`js/csv-parser.js`
- **内容要求**：
  1. 接入 Papa Parse，支持文件上传和拖拽上传
  2. GBK 编码检测与转换（使用浏览器原生 TextDecoder）
  3. 提取 CSV 表头字段名，展示在 UI 中供用户参考
  4. 数据预清洗：`/` 或空值→null、百分比字符串→数值、数字中的逗号→数值
  5. 解析完成后保留全局数据对象 `window.csvData`，供后续模块使用

---

### 第二轮：Serverless 代理与 AI 通信

#### Task 2.0 - Vercel 项目初始化与部署配置

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`vercel.json`、`package.json`
- **内容要求**：
  1. 创建 `vercel.json`，配置路由重写
  2. 创建 `package.json`（本地 vercel dev 调试用）
  3. 确认 `api/` 目录被 Vercel 识别为 Serverless Functions 根目录

#### Task 2.1 - Vercel Serverless Function

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`api/chat.js`
- **内容要求**：
  1. 读取环境变量 `AI_API_KEY` / `AI_BASE_URL` / `AI_MODEL`
  2. 接收前端 POST 请求（用户输入 + 字段信息）
  3. 构建 AI API 请求体，转发请求
  4. 返回 AI 响应给前端
  5. 错误处理：API Key 缺失、网络超时、AI 返回错误

#### Task 2.2 - 前端对话与通信模块

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`js/app.js`（增量修改）
- **内容要求**：
  1. 对话输入框 UI（文本输入 + 发送按钮 + 回车发送）
  2. 消息展示区（用户消息 + AI 消息，区分样式）
  3. fetch 封装：POST `/api/chat`（用户输入 + CSV 表头字段）→ 接收响应
  4. JSON 容错解析：try-catch 直接 JSON.parse → 失败时正则提取 JSON 块 → 仍失败则提示用户
  5. 加载状态（发送后显示"思考中..."）

---

### 第三轮：Prompt 工程与字段映射

#### Task 3.1 - System Prompt 设计

- **状态**：`completed`
- **优先级**：`critical`
- **类型**：`feature`
- **输出文件**：`js/prompt-builder.js`
- **内容要求**：
  1. AI 角色定义：数据可视化专家
  2. 动态注入 CSV 表头字段列表
  3. JSON Schema 约束输出格式（chartType/title/xField/yField/labelField/sizeField/splitLine/explanation）
  4. 图表类型选择规则：散点图（关系分析）、柱状图（对比）、折线图（趋势）、饼图（占比）
  5. 约束条款：只输出 JSON，不输出其他内容
  6. Prompt 调试：5 条测试输入各测 3 次，确认 JSON 合法率 ≥ 90%

#### Task 3.2 - 字段模糊匹配

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`js/field-matcher.js`
- **内容要求**：
  1. 精确匹配：AI 返回字段名 === CSV 表头字段名
  2. 去空格匹配：去除两端空格后比较
  3. 模糊匹配：包含关系或相似度匹配（如"占比"匹配"使用量占比"）
  4. 匹配失败处理：前端提示用户"AI 返回了无法识别的字段名，请重新描述需求"
  5. 匹配成功后返回标准化字段名（使用 CSV 原始表头）

---

### 第四轮：图表渲染闭环

#### Task 4.1 - 通用渲染引擎

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`js/chart-renderer.js`
- **内容要求**：
  1. `renderChart(configJSON, rawData)` 函数，配置驱动，不针对特定图表写死
  2. 支持 4 种图表类型：scatter（散点图）、bar（柱状图）、line（折线图）、pie（饼图）
  3. 根据 `chartType` 分发到对应的 option 构建逻辑
  4. 数据映射：从 `rawData` 中按匹配后的字段名提取数据
  5. 调用 `echarts.init` + `setOption` 渲染

#### Task 4.2 - 端到端联调

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`js/app.js`（增量修改）
- **内容要求**：
  1. 串联所有模块：CSV 上传 → 字段提取 → 用户输入 → Prompt 构建 → AI 请求 → JSON 解析 → 字段匹配 → 图表渲染
  2. 用原始 CSV 数据完整走一遍流程
  3. 验证关键路径：占比和增速关系→散点图、成本对比→柱状图、占比分布→饼图

#### Task 4.3 - 交互体验优化与错误恢复

- **状态**：`completed`
- **优先级**：`medium`
- **类型**：`feature`
- **输出文件**：`js/app.js`、`css/style.css`（增量修改）
- **内容要求**：
  1. Tooltip 完善：显示维度名称 + 数值
  2. 图表自适应窗口大小（window.resize 监听）
  3. 加载状态优化（骨架屏或加载动画）
  4. 错误提示 UI（toast 形式，不打断操作）
  5. 空数据状态（未上传 CSV 时引导用户上传）
  6. 网络错误自动重试：超时或网络异常时自动重试 1 次，失败则 toast 提示
  7. 对话状态恢复：解析失败时保留用户当前输入，提供"重新发送"按钮

---

### 第五轮：多轮对话

#### Task 5.1 - 聊天历史管理

- **状态**：`completed`
- **优先级**：`medium`
- **类型**：`feature`
- **输出文件**：`js/chat-history.js`
- **内容要求**：
  1. 维护消息数组：`[{ role: "user" | "assistant", content: "..." }]`
  2. 历史消息渲染到对话区（用户和 AI 消息区分样式）
  3. 上下文窗口控制：保留最近 N 轮对话（建议 N=10）
  4. 发送请求时携带历史消息，让 AI 理解上下文

#### Task 5.2 - 图表动态更新

- **状态**：`completed`
- **优先级**：`medium`
- **类型**：`feature`
- **输出文件**：`js/app.js`（增量修改）
- **内容要求**：
  1. 多轮对话中 AI 根据历史生成新 JSON
  2. 前端接收新 JSON 后更新当前图表（不是新增图表）
  3. 图表切换动画（ECharts 自带过渡动画）
  4. 保持 CSV 数据不变，只更换图表配置

#### Task 5.3 - 整体打磨与验收

- **状态**：`completed`
- **优先级**：`low`
- **类型**：`feature`
- **输出文件**：无新文件，修改现有文件
- **内容要求**：
  1. 全链路回归测试：空 CSV、只有表头无数据、特殊字符、极端数值
  2. 代码清理：移除 console.log、统一注释风格、检查变量命名
  3. 最终验收：用原始 CSV 数据完整走完所有功能

---

### 第六轮：自动化测试与验证

#### Task 6.1 - 字段匹配与 JSON 解析单元测试

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`test`
- **输出文件**：`js/test-field-matcher.js`、`js/test-json-parser.js`
- **内容要求**：
  1. 测试 FieldMatcher：精确匹配、去空格匹配、包含匹配、不匹配时失败
  2. 测试 JSON 容错解析：纯 JSON、```json 包裹、夹带文字、完全非法
  3. 所有测试用例通过后标记完成

#### Task 6.2 - CSV 解析测试

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`test`
- **输出文件**：`js/test-csv-parser.js`
- **内容要求**：
  1. 测试百分比清洗：`14.51%` → `14.51`
  2. 测试空值清洗：`/` → `null`、空字符串 → `null`
  3. 测试逗号数字：`1,234` → `1234`
  4. 测试负数：`-49.69%` → `-49.69`
  5. 用原始 GBK CSV 文件测试完整解析流程

#### Task 6.3 - API 链路测试

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`test`
- **输出文件**：`js/test-api.js`
- **内容要求**：
  1. 启动 `vercel dev`，通过 curl 测试无 Key 时返回正确错误
  2. 配置 `.env` 后，发送真实请求验证 AI 返回合法 JSON
  3. 验证 `chartType` 为 scatter/bar/line/pie 之一

#### Task 6.4 - 手动测试清单执行

- **状态**：`completed`
- **优先级**：`medium`
- **类型**：`test`
- **输出文件**：无新文件，由用户在浏览器中执行
- **内容要求**：
  1. 用户逐项验证并反馈结果
  2. 根据反馈修复问题
- **手动测试清单**：

| 编号 | 测试项 | 操作步骤 | 预期结果 | 实际结果 |
|------|--------|---------|---------|---------|
| M1 | 页面三栏布局 | 浏览器打开 `localhost:3000` | 左侧上传区、中间对话区、右侧图表区正常显示 | 通过 |
| M2 | 点击上传 CSV | 点击"选择文件"→ 选择 CSV 文件 | 文件名、行数、字段列表正确显示 | 通过 |
| M3 | 拖拽上传 CSV | 拖拽 CSV 文件到上传区 | 同 M2 | 通过 |
| M4 | GBK 中文不乱码 | 上传原始 GBK 编码的 CSV | 字段名和数据中中文正常显示 | 通过 |
| M5 | 发送对话消息 | 上传 CSV 后输入"分析占比和增速的关系" → 回车 | 用户消息显示在对话区，出现"思考中..." | 通过 |
| M6 | 散点图渲染 | M5 基础上等待 AI 回复 | 右侧图表区显示散点图，AI 回复解释文本 | 通过 |
| M7 | 柱状图渲染 | 输入"各数据库的成本对比" | 图表区更新为柱状图 | 通过 |
| M8 | 饼图渲染 | 输入"占比的分布情况" | 图表区更新为饼图 | 通过 |
| M9 | 多轮对话切换 | 散点图 → 输入"换成柱状图" | 图表更新为柱状图，不新增图表 | 通过 |
| M10 | 未上传发送 | 不上传 CSV 直接发送消息 | 顶部红色 toast 提示"请先上传 CSV 数据" | 通过 |
| M11 | 错误恢复 | 断开网络后发送消息 | 显示错误信息 + "重新发送"按钮 | 通过 |
| M12 | 重新发送 | 点击"重新发送"按钮 | 恢复网络后重新发送请求 | 通过 |
| M13 | 窗口缩放自适应 | 拖拽浏览器窗口边框改变大小 | 图表自动适应新尺寸 | 通过 |
| M14 | 响应式布局 | 缩小浏览器到手机宽度 | 三栏变为纵向单栏排列 | 通过 |
| M15 | Tooltip 信息 | 鼠标悬停在图表数据点上 | 显示完整信息（名称+数值） | 通过 |
| M16 | 空 CSV 处理 | 上传只有表头无数据的 CSV | 提示"CSV 文件没有数据行" | 通过 |

---

### 第七轮：架构重构 - 前端直调 AI API

> **背景**：项目初版采用 Vercel Serverless 代理方案，将 API Key 存放在服务端环境变量中，避免前端暴露 Key。这是因为在技术选型阶段无法确认 AI API 提供方是否允许浏览器跨域调用（CORS）。实际部署时用户在 Vercel Dashboard 中找不到环境变量配置入口，部署受阻。
>
> 经验证，SiliconFlow 代理（`api.siliconflow.cn`）返回 `access-control-allow-origin: *`，允许浏览器直接调用。本工具为个人自用场景，不存在多用户 Key 盗用风险。因此决定将架构从"Serverless 代理"改为"前端直调 AI API"，同时提供页面设置弹窗让用户自行配置 API Key，保存到浏览器 localStorage。
>
> **保留 Serverless 代理**：`api/chat.js` 保留不动，作为备选方案。如果将来切换到不允许跨域的 API 提供方，仍可通过 Serverless 代理。

#### Task 7.1 - 页面设置弹窗与 localStorage 配置

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`index.html`、`css/style.css`、`js/app.js`（增量修改）
- **内容要求**：
  1. 在上传区顶部添加"设置"按钮（齿轮图标）
  2. 点击弹出设置弹窗，包含三个输入框：API Key、API Base URL、Model 名称
  3. 弹窗打开时从 localStorage 读取已保存的配置并填充到输入框
  4. 点击"保存"按钮将配置写入 localStorage，点击"取消"关闭弹窗不保存
  5. 提供"恢复默认"按钮，将 Base URL 和 Model 恢复为默认值（DeepSeek 官方）
  6. 弹窗样式：居中遮罩层，与整体 UI 风格一致

#### Task 7.2 - 前端直调 AI API

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`feature`
- **输出文件**：`js/app.js`（增量修改）
- **内容要求**：
  1. 新增 `requestAIDirect()` 函数：从 localStorage 读取配置，直接调用 AI API（不经过 Serverless 代理）
  2. 请求地址：`{localStorage.baseURL}/chat/completions`
  3. 请求头：`Authorization: Bearer {localStorage.apiKey}`
  4. 发送请求时在浏览器端构建完整的 System Prompt（调用 `PromptBuilder.build()`）
  5. 携带聊天历史（调用 `ChatHistory.getRecent()`）
  6. 响应解析逻辑复用现有的 `parseAIResponse()`
  7. 错误处理：Key 未配置时弹窗提示、API 返回错误时 toast 提示、网络超时自动重试
  8. `sendMessage()` 优先使用前端直调，如果 localStorage 中没有配置则回退到 Serverless 代理

#### Task 7.3 - 部署方式与文档更新

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`docs`
- **输出文件**：`波士顿矩阵图项目——需求、技术选型与执行方案.md`（增量修改）
- **内容要求**：
  1. 更新技术架构图（去掉 Serverless 必选，改为前端直调为主、Serverless 备选）
  2. 更新安全约束说明（API Key 存 localStorage 的理由和适用场景）
  3. 新增部署指南章节，包含三种方式：
     - 本地直接打开：双击 `index.html` 即可使用（无需任何服务器）
     - 本地 HTTP 服务器：`npx serve .` 或 `python -m http.server`
     - Vercel 静态部署：`vercel --prod`（仅部署静态文件，不需要配置环境变量）
  4. 记录架构选型变更的完整决策过程

#### Task 7.4 - 第七轮测试

- **状态**：`completed`
- **优先级**：`high`
- **类型**：`test`
- **输出文件**：无新文件
- **内容要求**：
  1. 验证设置弹窗：打开→输入配置→保存→刷新页面→重新打开确认配置仍在
  2. 验证前端直调：配置 SiliconFlow Key → 发送消息 → 收到 AI 响应 → 图表正常渲染
  3. 验证回退逻辑：清空 localStorage 配置 → 发送消息 → 走 Serverless 代理
  4. 验证本地直接打开：双击 `index.html` → 配置 Key → 上传 CSV → 完整流程可用
  5. 验证 Key 未配置提示：清空配置 → 发送消息 → 弹窗提示配置 Key
- **手动测试清单**：

| 编号 | 测试项 | 操作步骤 | 预期结果 | 实际结果 |
|------|--------|---------|---------|---------|
| R1 | 设置按钮显示 | 浏览器打开 `index.html` | 左侧上传区面板标题栏右侧显示齿轮图标按钮 | 通过 |
| R2 | 设置弹窗打开 | 点击齿轮图标 | 弹出居中弹窗，包含 API Key（密码框）、API Base URL、Model 名称三个输入框，底部有"恢复默认""取消""保存"三个按钮 | 通过 |
| R3 | 弹窗关闭-点击取消 | 修改任意输入框内容 → 点击"取消" | 弹窗关闭，重新打开后输入框显示修改前的值 | 通过 |
| R4 | 弹窗关闭-点击右上角× | 点击弹窗右上角 × 按钮 | 弹窗关闭，不保存修改 | 通过 |
| R5 | 弹窗关闭-点击遮罩层 | 点击弹窗外部灰色遮罩区域 | 弹窗关闭，不保存修改 | 通过 |
| R6 | 弹窗关闭-按 ESC 键 | 弹窗打开状态按 ESC 键 | 弹窗关闭，不保存修改 | 通过 |
| R7 | 恢复默认 | 弹窗中点击"恢复默认"按钮 | Base URL 变为 `https://api.deepseek.com`，Model 变为 `deepseek-chat`（API Key 不变） | 通过 |
| R8 | 配置保存与持久化 | 填入 API Key / Base URL / Model → 点击"保存" → 刷新页面 → 重新打开弹窗 | 三个输入框显示刚才保存的值，页面顶部出现绿色 toast"设置已保存" | 通过 |
| R9 | 保存后 toast 提示 | 点击"保存"按钮 | 页面顶部出现绿色 toast 提示"设置已保存"，3 秒后自动消失 | 通过 |
| R10 | Key 未配置-发送消息 | 清空 localStorage（DevTools → Application → Local Storage → 删除 `ai_viz_settings`）→ 上传 CSV → 输入消息 → 点击发送 | 页面顶部出现红色 toast"请先在设置中配置 API Key"，同时自动弹出设置弹窗 | 通过 |
| R11 | 前端直调-散点图 | 弹窗配置 SiliconFlow Key → 上传 CSV → 输入"分析占比和增速的关系" → 等待 AI 回复 | 对话区出现"思考中..."，随后右侧渲染散点图，对话区显示 AI 解释文本 | 通过 |
| R12 | 前端直调-柱状图 | 继续输入"各数据库的成本对比" | 图表区更新为柱状图 | 通过 |
| R13 | 前端直调-饼图 | 继续输入"占比的分布情况" | 图表区更新为饼图 | 通过 |
| R14 | 多轮对话图表切换 | 散点图 → 输入"换成柱状图" | 图表更新为柱状图，不新增图表 | 通过 |
| R15 | 错误 Key 处理 | 弹窗中填入错误 Key（如 `sk-wrong`）→ 保存 → 发送消息 | toast 或对话区显示 API 错误信息 | 通过 |
| R16 | 重新发送按钮 | 断开网络 → 发送消息 → 恢复网络 → 点击"重新发送"按钮 | 重新发送请求，成功后图表正常渲染 | 通过 |
| R17 | 本地直接打开完整流程 | 双击 `index.html` → 配置 Key → 上传 CSV → 发送消息 | 完整流程可用（前端直调模式） | 通过 |

---

## 执行说明

1. 按任务编号顺序执行（Task 1.1 → ... → 6.4 → 7.1 → 7.2 → 7.3 → 7.4）
2. 每个任务执行前，先读取 AGENTS.md 确认当前所有任务的状态进度，确保不遗漏、不重复
3. 每完成一个任务：
   a. 将对应 Task 的状态更新为 `completed`（仅修改状态字段，不修改 AGENTS.md 其他内容）
   b. 提交 git 到 `agent/dev` 分支
4. 遇到阻塞时更新状态为 `blocked` 并说明阻塞原因
5. 所有任务完成后等待用户指令执行归档流程
