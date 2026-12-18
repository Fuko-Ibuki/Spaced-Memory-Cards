# Spaced Memory Cards

一个无需构建、可离线运行的中文学习应用：导入题库与结构化笔记，在闪卡、学习、测试和浏览整卷之间切换，并将学习进度保存在浏览器本地。

## 功能概览

- **三种学习模式**：闪卡（Again / Hard / Good / Easy 间隔重复）、学习（即时反馈与错题重排）、测试（完成后统一判分）。
- **题库能力**：支持填空、单选、阅读、多选、判断、简答和综合分析；兼容 v2 内容块、旧版字段与阅读文章分组；可按章节、题型、错题本、复习本与数量抽题。
- **笔记能力**：导入 HTML / HTM 笔记或本应用导出的笔记 ZIP；提供目录、搜索、高亮、收藏、图片放大、日历与章节测试入口；目录展开/收起会保持正文当前阅读位置。
- **多笔记管理**：同一学科的笔记合并显示；没有学科字段时按无后缀文件名区分；菜单可切换全部或单个来源，正文与目录同步筛选。
- **关联学习**：笔记可通过题目 ID、笔记 ID 或标题关联题库；章节可携带测试配置并直接开始测试。
- **数据与界面**：本地保存设置、进度、题库库、笔记、注释和高亮；支持深浅主题、桌面端与移动端、键盘操作。

## 快速开始

本项目是静态网页。建议从项目根目录启动本地服务器：

```bash
python3 -m http.server 8000
```

访问 <http://localhost:8000>，然后：

1. 在学习页导入 `.json`、兼容 `.js`、题库 ZIP、HTML 笔记或笔记 ZIP。
2. 选择题库、学习模式和题目范围。
3. 在“笔记”页导入、搜索、切换或导出笔记。

直接打开 `index.html` 也可运行；使用本地服务器更适合加载同目录资源和相对路径媒体。

## 项目结构

```text
.
├── index.html              # 静态入口
├── app.js                  # 应用状态、导入、学习、笔记与存储逻辑
├── style.css               # 深浅主题、桌面端与移动端样式
├── MEDIA_V2_SAMPLE.json    # 富媒体 v2 题库示例（媒体已内嵌）
├── MEDIA_V2_SAMPLE.html    # 与题库关联的结构化笔记示例（图片已内嵌）
├── fonts/                  # 浏览器使用的字体资源
└── vendor/katex/           # 离线公式渲染资源（发布时需保留）
```

## 题库格式

新题库建议使用 JSON v2 格式。`deck.id` 应稳定且唯一；题目 `id` 在同一题库中也应唯一。

```json
{
  "deck": {
    "id": "math-basics",
    "title": "数学基础",
    "subject": "数学",
    "version": "1.0.0"
  },
  "questions": [
    {
      "id": "math-001",
      "type": "single_choice",
      "chapter": "第一章",
      "content": [{"type": "text", "text": "1 + 1 = ?"}],
      "options": [
        {"key": "A", "text": "1"},
        {"key": "B", "text": "2"},
        {"key": "C", "text": "3"},
        {"key": "D", "text": "4"}
      ],
      "answer": {"keys": ["B"]},
      "explanation": "1 + 1 = 2"
    }
  ]
}
```

### 支持的题型

| `type` | 说明 |
| --- | --- |
| `fill_blank` | 并列填空题；题干使用 `___`，答案使用 `answers` 或 v2 `blanks[].answers`，多个可接受答案保持为数组。 |
| `single_choice` | 单选题。 |
| `reading` | 阅读题；与单选题相同，并支持 `article` / `passage` 与 `articleId`。 |
| `multiple_choice` | 多选题。 |
| `true_false` | 判断题。 |
| `short_answer` | 简答题。 |
| `essay` | 综合分析题。 |

题目可使用 `content`、`options[].content` 与 `explanation` 内容块。`explanation` 为可选字段：写入后会在答题反馈、测试结果或闪卡翻面中显示；主观题会同时显示参考答案与解析。旧版题库也可使用 `question`、字符串选项和字母答案。支持 `text`、`math`、`image`、`audio`、`blank` 和 `lineBreak`；公式 LaTeX 在 JSON 内需转义反斜杠，例如 `"\\frac{a}{b}"`。完整题库示例见 [`MEDIA_V2_SAMPLE.json`](MEDIA_V2_SAMPLE.json)，关联笔记示例见 [`MEDIA_V2_SAMPLE.html`](MEDIA_V2_SAMPLE.html)。

### 兼容输入

- 推荐新建、分享和维护使用 `.json`。
- 仍兼容历史 `.js` / CommonJS / UMD 题库以及旧字段格式；`.js` 会在浏览器中执行，只导入可信来源。
- 题库 ZIP 为本应用导出的未压缩 ZIP，可恢复其中的 JSON / JS 来源文件。

## 笔记格式与题库关联

笔记支持 `.html`、`.htm`，也支持本应用导出的笔记 ZIP。导入器只读取约定正文结构，过滤脚本、样式、表单、内联事件和不安全链接。

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="subject" content="数学">
  <title>函数笔记</title>
</head>
<body>
  <main data-subject="数学" data-deck-id="math-basics">
    <h1>函数笔记</h1>
    <section class="chap">
      <h2>第一章</h2>
      <section class="sec" data-deck-id="math-basics">
        <h3>函数概念</h3>
        <article class="kp" data-id="math-function" data-question-id="math-001"
          data-type="concept" data-test-config='{"questionLimit":10}'>
          <h4>函数的定义</h4>
          <div class="md"><p>笔记正文。</p></div>
          <div class="src">来源（可选）</div>
        </article>
      </section>
    </section>
  </main>
</body>
</html>
```

### 结构与字段

- 使用 `main[data-subject][data-deck-id] > section.chap > section.sec > article.kp` 组织内容；每个 `article.kp` 必须包含 `.md` 正文。
- 标题使用 `h1`、`h2`、`h3`、`h4`；小节说明使用 `.desc`，来源使用 `.src`。
- 建议填写 1～4 个汉字的学科：`main[data-subject]` 或 `<meta name="subject">`，并与题库 `deck.subject` 保持一致。
- `data-deck-id` 可写在 `main` 或 `section.sec`，用于选择关联题库。
- 一个笔记只需要一个日期时，在 `main` 上添加时间戳即可：

  ```html
  <main
    data-subject="英语"
    data-date="2026-10-25T13:29:09+08:00">
  ```

  也可以使用 UTC：

  ```html
  data-date="2026-10-25T05:29:09.000Z"
  ```

  如果不同章节需要在日历中分别定位，则给每个 `section.sec` 单独添加 `data-date`。
- `data-question-id` 优先关联 `questions[].id`；随后依次尝试笔记 `data-id` 和笔记标题与题干的完全匹配。
- `data-type` 推荐使用 `concept`、`rule`、`method`、`contrast`、`pitfall`、`example`、`memo` 七类。
- `data-test-config` 可包含 `questionLimit`、`timeLimitEnabled`、`timeLimitMinutes`、`shuffleQuestions`、`shuffleOptions`、`includeTypes`、`chapterFilter`。
- 正文支持 `$...$`、`$$...$$`、`\(...\)`、`\[...\]` LaTeX；公式由本地 KaTeX 渲染。

### 多笔记合并、筛选与导出

- 多文件导入按照串行队列合并，避免同时选择多份笔记时互相覆盖。
- 内容相同的知识点会跳过；每个小节保留自己的关联题库 ID。
- 相同学科字段的笔记归为同一来源项；未填写学科时使用不带 `.html` / `.htm` 的文件名。
- “更多”菜单：单份笔记只显示当前名称；多份笔记显示“显示全部”和各来源名称。切换后正文、目录与章节测试入口同步更新。
- “导出笔记”生成一个 ZIP，包含全部原始笔记 HTML 与 `manifest.json`；在笔记页导入 ZIP 可恢复其中全部笔记。

## 笔记媒体与排版

- 图片建议使用 `<p><img src="…" alt="…"></p>`，后接一个 `<p>` 作为说明文字。导入器会过滤不在白名单中的标签、脚本、样式和内联事件；SVG 也会递归按白名单保留。
- 图片、链接应使用相对路径或 HTTPS 地址；图片提供准确 `alt`。
- SVG 的文字可显式指定 `font-size`；需要随主题变化的黑白文字使用 `currentColor`，彩色图形使用固定颜色。
- 导入笔记不执行自带脚本。交互需求请使用本应用提供的目录、搜索、收藏、高亮、图片缩放和测试入口。

## 数据、导入与隐私

- 应用使用浏览器本地存储保存设置、学习进度、题库来源、笔记、收藏、高亮、图片缩放和注释。
- 设置页可导出题库 ZIP；笔记页可导出笔记 ZIP；数据导出功能用于备份应用学习数据。
- “清空缓存”会删除当前题库、笔记和未完成会话等缓存内容，不会删除学习记录、错题本和复习本。
- 数据不依赖服务端上传；清除浏览器站点数据会移除本地保存内容，请在操作前导出备份。

## 键盘操作

- `Space`：在闪卡模式翻面或继续。
- `1`～`4`：选择或评分（依当前题型 / 模式显示）。
- `Enter`：提交当前答案或继续。
- `Esc`：关闭弹窗。

## 开发与验证

无需依赖安装或构建。修改 JavaScript 后可运行：

```bash
node --check app.js
git diff --check -- app.js style.css README.md
```

修改界面后，请通过 `index.html` 的实际运行入口验证桌面端、移动端、深浅主题以及涉及的导入流程。

## 许可证

[MIT](LICENSE)

---

# 附录：题库与笔记编写规范

> 以下内容整合自项目原有的微分方程生成提示词、笔记撰写说明与题库/笔记撰写说明。规则冲突时，按「前端重构与设计规范」第 7.4 节裁决。


---

## 原文整合：微分方程笔记与题库生成提示词

# 微分方程笔记与题库生成提示词

> 用法：把下面「提示词正文」整段发给生成模型即可（正文已内嵌导入规范的关键规则，可单独使用）。如果模型支持附件，再附上《题库与笔记撰写说明.md》，可进一步降低格式出错概率。
> 开头的「可调参数」按需修改。

---

## 提示词正文

# 角色

你是四川省统招专升本《高等数学》（理工农医类）的资深命题教师和教材编写者，同时熟悉 Spaced Memory Cards 项目的题库 JSON v2 与笔记 HTML 导入格式。

# 任务

为「微分方程」这一章，生成**一份笔记 HTML 文件**和**一份题库 JSON 文件**。两者必须能直接导入应用，且笔记知识点与题库题目一一关联，可启动章节测试。

# 可调参数（我可能改动，以此处为准）

- 题库 ID：`scb-advmath-ode`
- 题库标题：`高等数学·微分方程`
- 学科：`高等数学`
- 题库版本：`1.0.0`
- 笔记日期：`2026-12-17T20:00:00+08:00`
- 题量目标：约 70 题（上下浮动 10% 以内）
- 教材：同济《高等数学》第七版，第七章（出处只写节号，不得编造页码）

# 一、考试边界（硬约束，超出即视为错误）

依据四川省教育厅《考试要求·高等数学》，范围取交集，难度取上限。

**必须覆盖：**

1. 微分方程的基本概念：阶、解、通解、特解、初始条件。
2. 一阶方程：可分离变量（掌握）、齐次方程 y′=φ(y/x)（了解）、一阶线性 y′+P(x)y=Q(x)（掌握）。
3. 二阶常系数齐次线性方程：特征方程与三种根的情形（掌握）。
4. 线性方程解的结构：齐次解的叠加、非齐次通解 = 齐次通解 + 一个特解（理解）。
5. 二阶常系数非齐次线性方程：自由项限定为 Pₙ(x)e^{λx}（λ 为实常数），**只要求会设特解形式**，不要求求出待定系数。

**禁止出现（不教、不考，题干、选项、解析里也不要出现）：** 伯努利方程、可降阶方程（y″=f(x,y′) 等）、欧拉方程、自由项含 sin/cos 的非齐次方程、常数变易法求二阶非齐次通解、微分方程组、复数 λ 的自由项。

**难度上限：** 考研数学二的微分方程前部题，降级后使用。「较难」题不超过总量的 10%。不使用考研压轴题和技巧题。

**原创要求：** 取题型和思路，自行编写，数值简化到可手算。不得抄录任何真题、教材例题或习题原文，不得编造"某年某省真题"的出处。

# 二、知识点清单（以下编号是我对微分方程部分的拆分，视为已确定）

| ID | 知识点 | 层级 | 主要题型 |
| --- | --- | --- | --- |
| ODE-01 | 基本概念：阶、解、通解、特解；验证函数是否为解 | 了解／理解 | 选、判、填 |
| ODE-02 | 可分离变量方程：分离变量、两边积分、通解（含 C 的处理、遗漏的特解 y=常数） | 掌握 | 填、算 |
| ODE-03 | 齐次方程：令 u=y/x 化为可分离变量 | 了解 | 选、算 |
| ODE-04 | 一阶线性方程：通解公式 y=e^{−∫P dx}(∫Q e^{∫P dx}dx+C) | 掌握 | 填、算 |
| ODE-05 | 二阶常系数齐次线性方程：特征方程；两相异实根、重根、共轭复根三种通解 | 掌握 | 选、填、算 |
| ODE-06 | 线性方程解的结构：叠加原理、线性无关、非齐次通解结构 | 理解 | 选、判 |
| ODE-07 | 二阶常系数非齐次：自由项 Pₙ(x)e^{λx} 时设特解形式 y*=x^k Qₙ(x)e^{λx}，k=0、1、2 由 λ 是否为特征根决定 | 会 | 选、填 |
| ODE-08† | 初值问题：由初始条件确定任意常数，求特解 | 会 | 填、算 |
| ODE-09† | 由已知解（或通解形式）反求微分方程、判断方程类型与阶数 | 会 | 选、填 |

带†的是为完成题型拆出的派生技能。每个知识点在笔记中至少有一个 `article.kp`，题库中至少有 4 道题。

# 三、笔记生成要求（HTML）

## 结构（严格按此层级，导入器只认这些结构）

```
main[data-subject][data-deck-id][data-date]
  h1
  section.chap > h2                       ← "第七章 微分方程"
    section.sec[id][data-deck-id] > h3    ← 小节标题（与题库 chapter 名称完全一致）
      p.desc
      article.kp[data-id][data-question-id][data-type][data-num]
        h4
        div.md                            ← 正文
        div.src                           ← 来源
```

- 使用 `<!doctype html>`、`<html lang="zh-CN">`、`<meta charset="utf-8">`、`<meta name="subject" content="高等数学">`。
- 全文只写三个 `section.sec`，标题同时就是题库里的 `chapter` 值（必须逐字相同）：
  1. `7.1 微分方程的基本概念`（ODE-01、ODE-09）
  2. `7.2 一阶微分方程`（ODE-02、ODE-03、ODE-04、ODE-08 的一阶部分）
  3. `7.3 二阶常系数线性微分方程`（ODE-05、ODE-06、ODE-07）
- `article.kp` 必须是 `section.sec` 的**直接子元素**；每个都必须有 `div.md`；不要使用脚本、样式、表单、iframe。
- `data-id` 稳定且唯一，格式 `ode-01-concept`（知识点序号＋类型）。
- `data-question-id` 必须是题库中真实存在的题目 `id`（取该知识点下最能代表它的一道题）。
- `data-type` 只用：`concept`、`rule`、`method`、`contrast`、`pitfall`、`example`、`memo`。
- `data-num` 用 `7.1.1` 这类编号；`.src` 只写"同济《高等数学》第七版 第七章 7.x 节"，不写页码。
- `main`、各 `section.sec` 都写 `data-deck-id`，值等于题库 ID；`main` 写 `data-subject` 和 `data-date`。

## 内容要求

- 每个知识点按"定义／结论 → 步骤 → 例子 → 易错"组织，面向基础薄弱的专升本考生，语言简练，不堆砌。
- 每个知识点的类型要匹配内容，整份笔记须同时出现 `concept`、`rule`、`method`、`contrast`、`pitfall`、`example`、`memo` 七类，至少各一个。必须包含的内容：
  - **contrast**：可分离变量 vs 齐次 vs 一阶线性的识别与区分；三种特征根情形的通解对比。
  - **pitfall**：分离变量时丢失 y=常数 的解；∫P dx 不要多加常数；线性公式里 ln|x| 的绝对值处理；λ 是特征根时忘记乘 x^k；重根通解写成 (C₁+C₂x)e^{rx} 而不是 C₁e^{rx}+C₂e^{rx}。
  - **memo**：特设解口诀（λ 不是根取 0、单根乘 x、重根乘 x²）。
  - **example**：每个计算类知识点（ODE-02/03/04/05/08）至少一道完整例题，写到最终答案，并给出回代检验。
- 公式用 LaTeX：行内 `$...$`，独立 `$$...$$`。HTML 里直接写单个反斜杠（如 `\frac{a}{b}`、`\int`），不要写成双反斜杠。
- 每个 `article.kp` 的 `.md` 内只使用这些标签：`p, br, strong, em, ul, ol, li, table, thead, tbody, tr, th, td, code, sup, sub, blockquote, h5, h6, div, span`。
- 在每个 `section.sec` 的最后一个 `article.kp` 上加 `data-test-config`（单引号包裹，内部合法 JSON）：
  `{"questionLimit":10,"timeLimitEnabled":true,"timeLimitMinutes":15,"shuffleQuestions":true,"shuffleOptions":true,"chapterFilter":"<该 sec 的标题>"}`
  `chapterFilter` 必须与该小节标题、该小节题目的 `chapter` 完全一致。其他知识点不加此属性。
- 笔记总量参考：约 14–18 个知识点。

# 四、题库生成要求（JSON v2）

## 文件结构

```json
{
  "schemaVersion": "2",
  "deck": { "id": "...", "title": "...", "subject": "...", "description": "...", "version": "..." },
  "assets": {},
  "questions": [ ... ]
}
```

- 合法 JSON：无注释、无尾随逗号、UTF-8。JSON 字符串里的 LaTeX 反斜杠必须转义，如 `"\\frac{dy}{dx}"`。
- 每道题 `id` 格式 `ODE-xx-nnn`（知识点编号＋三位序号，如 `ODE-04-003`），全库唯一。
- 每道题 `chapter` 取上面三个小节标题之一，逐字一致。
- 不要使用 `reading` 题型，不要写 `points`、`difficulty` 等规范外字段。
- 题型值只用：`single_choice`、`multiple_choice`、`true_false`、`fill_blank`、`short_answer`、`essay`。

## 各题型写法

- **单选**：4 个选项，key 为 A–D；`"answer": { "keys": ["B"] }`；只有一个正确项；正确答案在 A/B/C/D 中分布均匀。
- **多选**：4–5 个选项；`"answer": { "keys": ["A","C"] }`，正确项至少 2 个且列全（应用要求完全匹配，少选多选都判错），题干注明"多选"。
- **判断**：`"answer": { "value": true }`，必须是布尔值；一题只判断一个命题；真假比例约 1:1。
- **填空**：题干用 `{ "type": "blank" }` 内容块；`blanks` 里每个空对应 `{ "answers": ["标准答案"] }`，每个空**只给一个标准答案**。因为判分只忽略空白和大小写，不识别等价表达式，所以填空只用于答案写法唯一的内容：阶数、特征根、数值、常数、选项编号式结论、固定短语。通解、特解形式这类表达式答案一律改用单选题。
- **简答**：用于计算类题（解一阶方程、解二阶齐次方程、初值问题）。`referenceAnswer` 写出完整步骤：①判断类型 ②关键变形 ③积分／求根 ④通解 ⑤（如有初值）定常数 ⑥回代检验。
- **综合分析**：共 3–4 题，`referenceAnswer` 用"一、二、三……"分点并给出得分要点，涉及多步骤综合（如一阶线性＋初值＋简单性质判断，或二阶齐次＋已知解反求系数）。

## 数学内容的写法（兼顾导入稳定性）

- 题干 `content`：文字用 `text` 块，公式用 `math` 块，如 `{ "type": "math", "latex": "y'+2y=e^{-x}", "display": false }`；较长的独立公式用 `"display": true`。
- 选项 `text`、`explanation`、`referenceAnswer` 是纯文本字段：公式写成可读的纯文本，如 `y = C e^(2x)`、`y' + 2y = e^(-x)`、`y* = x(Ax+B)e^(2x)`、`r₁=1, r₂=−2`。不要在这些字段里放 `$...$` 或 LaTeX 命令。
- 约定统一：任意常数一律用 C、C₁、C₂；自然对数写 ln；指数写 e^(…)；y 对 x 的导数写 y′。
- 计算题题干要写清要求，如"求通解""求满足 y(0)=1 的特解"。

## 题量与结构（按 70 题折算，总数变化时按比例）

| 题型 | 题量 | 说明 |
| --- | --- | --- |
| 单选 | 约 22 | 含特解形式、通解形式辨识、方程类型判断 |
| 多选 | 约 8 | 如"下列哪些是该方程的解""哪些属于可分离变量方程" |
| 判断 | 约 10 | 概念辨析与易错点 |
| 填空 | 约 12 | 阶、特征根、数值、k 的取值等 |
| 简答（计算） | 约 14 | 每个计算类知识点 2–3 题 |
| 综合分析 | 3–4 | 综合多步骤 |

- 难度分布（我的推断，可调整）：容易约 20%、较易约 35%、中等约 35%、较难不超过 10%。
- 每个 ODE 知识点至少 4 题；ODE-07 的特解形式要覆盖：λ 不是特征根（k=0）、单根（k=1）、重根（k=2）、自由项为纯多项式（λ=0）、自由项为 Pₙ(x)e^{λx} 且 Pₙ 为一次或二次多项式。
- 每道题的 `explanation`（简答和综合分析可省略，改写进 `referenceAnswer`）以"【难度：容易／较易／中等／较难｜来源：自编】"开头，随后说明正确原因；单选和多选还要点出最典型的错误选项错在哪里。
- 干扰项要有迷惑性且无争议，语法结构和长度接近；不要出现"以上都对"。

# 五、数学正确性（最重要）

- 每道题写完后，在内部独立再算一遍：计算题把通解代回原方程，齐次通解代回特征方程，特解形式对照 k 的规则。任何一道题答案与推导不一致，必须在输出前修正。
- 特解形式的 k 值、重根与复根的通解形式、一阶线性公式中的积分因子，是最容易出错的三处，逐题复核。
- 通解中任意常数的个数必须等于方程阶数。
- 自检时发现某题无法保证正确，直接删掉重写，不要保留存疑的题。

# 六、输出格式

按以下顺序输出，不要在文件内容里夹杂解释：

1. **知识点—题目对照表**（Markdown 表格）：列出每个笔记 `data-id`、其 `data-question-id`、所属小节、该知识点下的题目 ID 列表与题型数量。用于我核对关联。
2. **文件一：`ode-notes.html`**，完整 HTML，放在一个 ```html 代码块里。
3. **文件二：`ode-deck.json`**，完整 JSON，放在一个 ```json 代码块里。
4. **自检清单**：逐项回答是/否，并说明处理——
   - JSON 是否合法（无尾随逗号、反斜杠已转义）
   - 题目 ID 是否全库唯一
   - 所有 `data-question-id` 是否都存在于题库
   - `chapterFilter`、小节标题、题目 `chapter` 是否逐字一致
   - 单选答案是否唯一、多选是否列全、判断题是否为布尔值
   - 填空题的空位数是否等于 `blanks` 数量
   - 是否出现了第一部分"禁止"清单里的内容
   - 题型、题量、难度分布与要求的偏差

如果一次输出放不下：先完整输出对照表和笔记，再把题库按 `questions` 数组拆成多段输出，**每一段都带完整的外层结构和同一个 `deck.id`**，题目 ID 不重复，并在每段开头标明"第 n/m 段"。应用会按题库 ID 合并，导入时我依次导入各段即可。

# 七、开始前

不要向我提问，直接按上述约定执行。如果发现要求之间有矛盾，选择最保守的做法（以第一部分的考试边界和第四部分的导入规则为准），并在自检清单里说明。


---

## 原文整合：笔记撰写说明

# 笔记撰写说明

> 适用：Spaced Memory Cards 的笔记 HTML（《高数笔记.html》这一类文件）。
> 依据：①《高数笔记.html》的实际写法（72 个知识点、21 个小节）；②《题库与笔记撰写说明》中的导入规则。两者有出入的地方，**以《高数笔记.html》的实际写法为准**，并在第 11 节列出。
> 用途：新增或修改笔记（如微分方程一章）时，按本说明写，保证导入、目录、章节测试和题库关联都正常。

## 1. 先看清这份笔记是什么样的

- 一份笔记对应一个学科：`main[data-subject="高等数学"][data-deck-id="gaoshu-zhuanshengben"]`，所有章节写在同一个 `main` 里。
- 三层结构：`section.chap`（大类，如"基础恢复""考纲公式速查"）→ `section.sec`（一个单元的一个主题，目录里的小节）→ `article.kp`（一个知识点）。
- 每个 `section.sec` 对应一次章节测试。它的标题就是测试的筛选名，所以**小节标题、题库 `chapter`、`chapterFilter` 三者必须逐字相同**（现有例子：`指数与对数`、`两个重要极限`、`无穷小与等价替换`）。
- 笔记只负责讲解；题目在题库 JSON 里，通过 `data-question-id` 连接。

## 2. 文件骨架

```html
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="subject" content="高等数学">
<title>高等数学笔记（专升本）</title>
</head>
<body>
<main data-subject="高等数学" data-deck-id="gaoshu-zhuanshengben">
<h1>高等数学笔记（专升本）</h1>

<section class="chap" data-date="2026-12-17">
<h2>微分方程</h2>

<section class="sec" data-deck-id="gaoshu-zhuanshengben" data-date="2026-12-17">
<h3>一阶微分方程</h3>
<article class="kp" data-id="..." data-type="..." data-question-id="...">
<h4>知识点标题</h4>
<div class="md">
<p>正文</p>
</div>
<div class="src">单元XX，整理于 2026年12月17日</div>
</article>
</section>

</section>
</main>
</body>
</html>
```

要点：

- 层级固定：`h1`（笔记）、`h2`（chap）、`h3`（sec）、`h4`（kp）。示例文件不使用 `.desc`、`data-num`、`data-path`，可以省略。
- `article.kp` 必须是 `section.sec` 的直接子元素，正文必须放在 `div.md` 里。
- `data-deck-id` 写在 `main` 和每个 `section.sec` 上，值统一为 `gaoshu-zhuanshengben`（与题库 `deck.id` 一致）。
- 新写的章节追加到现有 `main` 里，不要另起一份笔记文件，否则同一学科会被拆成多个来源。

## 3. 命名约定

| 对象 | 约定 | 例子 |
| --- | --- | --- |
| `data-id`（知识点） | `math-<主题缩写>-<角色>`，全小写，稳定且全文唯一 | `math-lim-conv`、`math-inf-pitfall` |
| 速查类 `data-id` | `ref-<主题>` | `ref-limits`、`ref-ode` |
| `data-question-id` | 题库中真实存在的题目 `id`；新题用考纲知识点编号 | `LIM-08-005`、`DER-04-012` |
| `section.sec` 的 `<h3>` | 短名词短语，同时是 `chapter` 和 `chapterFilter` | `极限四则运算` |
| `.src` | `单元N，整理于 YYYY年M月D日` | `单元15，整理于 2026年11月9日` |
| 日期 `data-date` | `chap` 与 `sec` 上写 `YYYY-MM-DD`，与 `.src` 的日期一致 | `2026-11-09` |

- 同一个主题下的知识点共用同一个缩写前缀，角色后缀用：`conv`（约定）、`pitfall`（易错）、`method`、`rule`、`why`、`concept` 等。微分方程章节建议前缀 `math-ode-`，如 `math-ode-sep`、`math-ode-lin`、`math-ode-pitfall`。
- 示例文件里较早的题目编号（`exp-001`、`rad-001`、`trig-007`）是历史写法。**新增内容统一用 `知识点编号-三位序号`**（`ODE-04-001`），不要再造新的前缀。
- 同一个 `data-question-id` 可以被两个知识点引用（示例中有先例），但尽量一个知识点对应一道最有代表性的题。
- 修改旧知识点时保持 `data-id` 不变；正文改了而 `data-id` 没变，导入器会按（关联 ID＋标题＋正文）判断是否为重复项，改动较大时会被当成新知识点。

## 4. 单元（`section.sec`）的标准编排

示例文件里较完整的单元（单元 9 之后）都是这个节奏，新写的单元照此处理：

1. **第一个知识点：本单元的约定**（`memo`）。写符号读法、术语含义、本单元默认规定。例：`$\alpha\sim\beta$ 读作"α 等价于 β"`。它同时承载 `data-test-config`。
2. **中间 2–4 个知识点：核心内容**。用 `concept`（概念）、`rule`（规则／公式）、`method`（步骤）。需要对比时加一个 `contrast`。
3. **最后一个知识点：本单元的易错点**（`pitfall`），4 条左右的短清单，每条是"错在哪＋怎么避免"。

每个单元共 3–6 个知识点。示例文件中 `memo` 4 个、`contrast` 2 个、`pitfall` 10 个；**`example` 类型一次没有用过**——例题都写在 `rule`／`method` 知识点里，用"例："引出。新内容照此，只有当例题很长、值得单独出现在目录里时才用 `example`。

类型选择：

| `data-type` | 用在 | 本文件里的典型标题 |
| --- | --- | --- |
| `concept` | 定义、术语、"为什么这样规定" | 极限与函数值是两回事 |
| `rule` | 公式、结论、判定规则 | 左极限与右极限 |
| `method` | 步骤、固定动作 | 求反函数的四步 |
| `contrast` | 两个易混概念并排 | 数列与级数的区别 |
| `pitfall` | 易错点清单 | 本单元的易错点 |
| `memo` | 约定、口诀、速记 | 本单元的约定 |

## 5. 知识点（`article.kp`）怎么写

**一个知识点只讲一件事。** 读者要能在一两分钟内读完，并能马上对应到一道题。

正文写法（以示例文件为准）：

- 先给结论或规则，再给**一个带数字的例子**，最后给**验证**或**反例**。
  - 例：`例：解 $\log_2(x+3)=4$。$2^4=x+3$，$x=13$。验证：$13+3=16=2^4$。`
  - 例：`反例：$\log_2(4+4)=3$，而 $\log_24+\log_24=4$。`
- 判断条件要写全，如 `$a>0$ 且 $a\ne1$`、`$M,N>0$`。
- 规则的适用范围和限制写在同一个知识点里，如"只能替换乘除因子，加减里不能随便替换"。
- 步骤类用 `<ol>`，并列类用 `<ul>`，不要在一条里塞多件事。
- 语言简练、口语化、克制：不写"众所周知""显然"，不写鸡汤。
- 每个例子的数值要能手算，并确实验算过。微分方程的通解要**代回原方程**检验。
- 易错点写"错误 → 原因 → 改法"，如：`$16-3$ 写成 15：最后一步心算 → 代回原式检查`。

超出考纲的内容不写。微分方程一章的边界见《课程培训设计方案》1.2 与 1.3：不出现伯努利方程、可降阶方程、欧拉方程、含 sin／cos 的自由项；非齐次方程只要求设特解形式。

## 6. 公式与 HTML 转义

示例文件的写法已经印证：

- 行内公式 `$...$`；独立公式写在 `<div>$$...$$</div>` 里。
- **LaTeX 用单个反斜杠**：`\dfrac{a}{b}`、`\int`、`\lim_{x\to0}`。笔记是 HTML，不要像 JSON 题库那样写成双反斜杠（规范文件里 HTML 示例的双反斜杠写法不要照抄）。
- **HTML 特殊字符必须转义**，包括公式里面：

  | 要写 | 必须写成 | 例 |
  | --- | --- | --- |
  | `<` | `&lt;` | `$0&lt;a&lt;1$` |
  | `>` | `&gt;` | `$a&gt;0$` |
  | `&` | `&amp;` | `\begin{cases}...,&amp;r_1\ne r_2\end{cases}` |

  特别注意分段公式（`cases`）和矩阵里的对齐符 `&`，漏转义会截断正文。撇号 `'` 可以直接写（`$y'+P(x)y=Q(x)$`），示例文件里的 `&#x27;` 是应用导出时自动生成的，不需要手写。
- 示例文件里常用的写法可以直接沿用：`\overset{\text{洛}}{=}`、`\square`（通式占位）、`\dfrac`、`\left(...\right)`。
- 公式里的中文放进 `\text{...}`。
- 不要依赖需要额外宏包的命令；用 KaTeX 支持的常见命令。

## 7. 表格、图片与 SVG

- 表格用 `table > thead/tbody > tr > th/td`，可用 `colspan`；单元格里可以放行内公式。表格只在对比维度明确时使用（如"指数 vs 对数"的必过点、渐近线、增减性）。
- 示例文件没有使用 `<img>`，图形全部是内联 SVG。SVG 放在 `<p>` 里，写 `width="100%"`、`viewBox`、`role="img"`、`aria-label`。
- `aria-label` 里**不要放上标、希腊字母、度数符号**。示例文件里已经出现这类字符被丢掉的情况（如"y=2x 与 y=2x"，"圆心角 120 的扇形"），改用文字，如"y 等于 2 的 x 次方"。
- 示例文件里的 SVG 是 matplotlib 导出的，含逐点路径，体积很大，还有 `<animate>` 动画。**微分方程一章尽量不用图**；确实需要（如斜率场、积分曲线族）时，手写少量 `line`／`path`／`circle`，控制体积，并在导入后确认能正常显示。
- 不要依赖笔记自带的 `script`、`style`、表单、iframe；导入时会被删除。

## 8. 章节测试配置（`data-test-config`）

- **放在每个 `section.sec` 的第一个 `article.kp` 上**，每个小节只放一次；其他知识点不放。示例文件里凡是有测试的小节都是这样做的。
- 单引号包裹，里面是合法 JSON：

```html
data-test-config='{"chapterFilter": "两个重要极限", "questionLimit": 13, "shuffleQuestions": true, "timeLimitEnabled": true, "timeLimitMinutes": 18}'
```

- `chapterFilter` 等于该小节标题；`questionLimit` 不超过题库里该 `chapter` 的实际题数。
- 题数与限时的参照（取自示例文件）：

  | 题数 | 3 | 4 | 5 | 7 | 10–11 | 12 | 13–14 |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | 限时（分钟） | 6 | 8 | 10 | 12 | 12–14 | 15–18 | 18 |

  题少时每题约 2 分钟，题多时每题约 1.3 分钟。计算题多的单元取上限。
- 这个知识点的 `data-question-id` 必须在题库里存在，否则测试入口无法启动。
- 只有一个知识点、没有对应题目的小节（如"错误与检查""训练流程"）不加测试配置。

## 9. 与题库对齐

写完笔记后，逐项核对：

1. `main`、每个 `section.sec` 的 `data-deck-id` ＝ 题库 `deck.id`（`gaoshu-zhuanshengben`）。
2. 每个小节标题 ＝ 题库里该部分题目的 `chapter`，一个字不差，包括空格和标点。
3. 每个 `data-question-id` 在题库里存在。
4. 小节的 `data-test-config.questionLimit` ≤ 该 `chapter` 的题数。
5. 一个学科只有一个 `deck.id`。题库和笔记不要各自另取 ID。

## 10. 完整示例：微分方程·一阶微分方程（节选）

示例中的数学内容已验算：$y=Ce^{x^2}$ 代回得 $y'=2xy$；$y=e^{-x}+Ce^{-2x}$ 代回得 $y'+2y=e^{-x}$。

```html
<section class="sec" data-deck-id="gaoshu-zhuanshengben" data-date="2026-12-17">
<h3>一阶微分方程</h3>
<article class="kp" data-id="math-ode-conv" data-type="memo" data-question-id="ODE-02-001" data-test-config='{"chapterFilter": "一阶微分方程", "questionLimit": 12, "shuffleQuestions": true, "timeLimitEnabled": true, "timeLimitMinutes": 15}'>
<h4>本单元的约定</h4>
<div class="md">
<ul><li>$y'$ 就是 $\dfrac{dy}{dx}$。</li><li>一阶方程的通解里只有一个任意常数 $C$；代入初始条件后得到特解。</li><li>验证一个解：求导，代回方程，两边相等。</li></ul>
</div>
<div class="src">单元XX，整理于 2026年12月17日</div>
</article>
<article class="kp" data-id="math-ode-sep" data-type="method" data-question-id="ODE-02-002">
<h4>可分离变量方程</h4>
<div class="md">
<p>形如 $\dfrac{dy}{dx}=f(x)g(y)$ 的方程。步骤：分离变量，两边积分，写出通解。</p>
<ol><li>分离：$\dfrac{dy}{g(y)}=f(x)\,dx$。</li><li>积分：$\displaystyle\int\dfrac{dy}{g(y)}=\int f(x)\,dx$。</li><li>整理，写出含 $C$ 的通解。</li></ol>
<p>例：$\dfrac{dy}{dx}=2xy$。$\dfrac{dy}{y}=2x\,dx$，$\ln|y|=x^2+C_1$，$y=Ce^{x^2}$（$C=\pm e^{C_1}$；$C=0$ 对应 $y=0$）。验证：$y'=2xCe^{x^2}=2xy$。</p>
</div>
<div class="src">单元XX，整理于 2026年12月17日</div>
</article>
<article class="kp" data-id="math-ode-lin" data-type="rule" data-question-id="ODE-04-001">
<h4>一阶线性方程的通解公式</h4>
<div class="md">
<p>$y'+P(x)y=Q(x)$ 的通解：</p>
<div>$$y=e^{-\int P\,dx}\left(\int Q\,e^{\int P\,dx}\,dx+C\right)$$</div>
<p>例：$y'+2y=e^{-x}$。$P=2$，$\displaystyle\int P\,dx=2x$。$y=e^{-2x}\left(\displaystyle\int e^{-x}e^{2x}dx+C\right)=e^{-2x}(e^{x}+C)=e^{-x}+Ce^{-2x}$。验证：$y'+2y=-e^{-x}-2Ce^{-2x}+2e^{-x}+2Ce^{-2x}=e^{-x}$。</p>
</div>
<div class="src">单元XX，整理于 2026年12月17日</div>
</article>
<article class="kp" data-id="math-ode-pitfall" data-type="pitfall" data-question-id="ODE-04-005">
<h4>本单元的易错点</h4>
<div class="md">
<ul><li>分离变量前要问 $g(y)=0$ 有没有解：$y=0$ 是 $y'=2xy$ 的解，要看它是否已包含在通解里。</li><li>公式里的 $\int P\,dx$ 只取一个原函数，不额外加常数；常数 $C$ 只在外层括号里出现一次。</li><li>$\int\dfrac1x\,dx=\ln|x|$，绝对值不能丢。</li><li>$C$ 要放在括号里，再整体乘 $e^{-\int P\,dx}$。</li></ul>
</div>
<div class="src">单元XX，整理于 2026年12月17日</div>
</article>
</section>
```

> 示例中的单元编号用 `XX` 占位，写入时换成课程方案里该单元的真实编号（U09–U47）。

## 11. 与《题库与笔记撰写说明》的差异（以实际写法为准）

| 项目 | 规范文件里的写法 | 《高数笔记.html》实际写法 |
| --- | --- | --- |
| LaTeX 反斜杠 | HTML 示例写双反斜杠 | 单反斜杠 |
| 日期 | 推荐带时区的 ISO 8601 | `YYYY-MM-DD`，写在 `chap` 与 `sec` 上 |
| `data-test-config` 位置 | "放在需要显示入口的知识点上" | 每个小节的第一个知识点 |
| `.src` | "来源：教材名称，第 N 章" | `单元N，整理于 YYYY年M月D日` |
| `data-num`、`.desc` | 推荐 | 不使用 |
| `example` 类型 | 推荐 | 不使用，例题写在正文里 |
| `section.chap` 层级 | 可选，通常有 | 实际使用，且带 `data-date` |
| 题目编号 | 自由 | 历史上有 `exp-001`，新增用 `知识点编号-序号` |

## 12. 交付前检查清单

- [ ] 在现有 `main` 内追加，没有另起一个 `main` 或新文件。
- [ ] 每个 `section.sec` 有 `data-deck-id` 和 `data-date`，标题与题库 `chapter` 逐字一致。
- [ ] 每个小节：第一个知识点是约定（`memo`）并带 `data-test-config`；最后一个是易错点（`pitfall`）。
- [ ] 每个 `article.kp` 有 `data-id`（唯一）、`data-type`、`h4`、`div.md`、`div.src`。
- [ ] 每个 `data-question-id` 都存在于题库；`questionLimit` 不超过题库该章题数。
- [ ] `<`、`>`、`&` 在公式和正文里都已转义；`cases` 里的 `&` 写成 `&amp;`。
- [ ] 公式用单反斜杠，行内 `$...$`，独立公式放在 `<div>$$...$$</div>`。
- [ ] 每个例子都验算过；微分方程的解已代回原方程。
- [ ] 没有超出考纲的内容（伯努利、可降阶、欧拉、含 sin／cos 自由项）。
- [ ] 没有 `script`、`style`、表单；SVG 的 `aria-label` 不含特殊符号。
- [ ] 导入后检查：目录、搜索、公式显示、图形显示、章节测试入口能否启动。


---

## 原文整合：题库与笔记撰写说明

# 题库与笔记撰写说明

> 本说明面向 **Spaced Memory Cards** 项目，依据项目的 `README.md` 与当前 `app.js` 的实际数据解析、判题和笔记导入逻辑整理。推荐新建题库使用 **JSON v2**，笔记使用结构化 **HTML**。

## 1. 编写原则

1. **题库与笔记分开维护**：题库负责题干、选项、标准答案和解析；笔记负责知识点讲解、图文资料、来源和章节组织。
2. **使用稳定 ID**：`deck.id` 应长期稳定且唯一；同一题库内每道题的 `id` 应唯一。笔记知识点的 `data-id` 也应稳定，便于题库关联、去重和后续更新。
3. **章节命名统一**：题库 `chapter`、笔记小节标题和笔记 `data-test-config.chapterFilter` 尽量使用相同名称，避免筛选或章节测试选不到题目。
4. **答案必须明确**：客观题只设置确定的正确答案；主观题提供可用于评分的参考答案、关键要点或评分标准。
5. **一题只考一个主要目标**：避免题干过长、多个考点混杂或依赖未提供的背景信息。
6. **先保证结构正确，再添加富媒体**：先用纯文本完成导入验证，再逐步增加公式、图片、音频和 SVG。

## 2. 题库文件格式

### 2.1 文件与顶层结构

- 推荐文件扩展名：`.json`，编码使用 UTF-8。
- 文件内容必须是合法 JSON 对象，不能包含注释、尾随逗号、变量声明或 JavaScript 表达式。
- 推荐使用 v2 结构：顶层包含 `schemaVersion`、`deck`、`questions`；需要媒体资源时增加 `assets`。
- 一个题库可以只包含实际需要的题型，不要求七种题型全部出现。
- 题库可以通过学习页导入；项目也支持导入应用导出的题库 ZIP。

**兼容性注意：** README 介绍了历史 `.js` / CommonJS / UMD 兼容，但当前 `app.js` 的 `parseDeckFile()` 对文件文本执行 `JSON.parse()`，并要求内容以 `{` 或 `[` 开始。因此，普通 JavaScript 源码、`module.exports = ...`、`export default ...` 并不能按当前解析逻辑直接导入。即使文件扩展名为 `.js`，内容仍必须是 JSON 文本才可能通过解析。新建和分享题库请使用 `.json`。

### 2.2 推荐的 JSON v2 基本结构

```json
{
  "schemaVersion": "2",
  "deck": {
    "id": "digital-printing-basics",
    "title": "数字印刷基础",
    "subject": "数字印刷",
    "description": "数字印刷基础知识题库",
    "version": "1.0.0"
  },
  "assets": {},
  "questions": [
    {
      "id": "DP-001",
      "type": "single_choice",
      "chapter": "第一章 基础概念",
      "content": [
        { "type": "text", "text": "下列哪项最符合数字印刷的特点？" }
      ],
      "options": [
        { "key": "A", "text": "必须制作传统印版" },
        { "key": "B", "text": "数字文件可直接驱动印刷设备" },
        { "key": "C", "text": "只能使用单一纸张规格" },
        { "key": "D", "text": "不能进行可变数据印刷" }
      ],
      "answer": { "keys": ["B"] },
      "explanation": "数字印刷通常由数字文件直接驱动设备，不需要传统制版流程。"
    }
  ]
}
```

### 2.3 顶层字段说明

| 字段 | 必需性 | 写法与用途 |
| --- | --- | --- |
| `schemaVersion` | v2 推荐 | 写 `"2"`，表示 v2 数据结构。未写时当前适配逻辑也按主版本 2 处理。 |
| `deck` | 推荐 | 题库元数据对象。 |
| `deck.id` | 强烈建议 | 稳定且唯一的题库 ID。笔记通过它定位关联题库。 |
| `deck.title` | 推荐 | 题库显示名称。 |
| `deck.subject` | 推荐 | 学科或课程名称，建议与笔记 `data-subject` 一致。 |
| `deck.version` | 推荐 | 题库版本号；内容有较大调整时递增。 |
| `deck.description` | 可选 | 题库用途、范围或版本说明。 |
| `questions` | 必需 | 题目对象数组；至少包含一道有效题。 |
| `assets` | 可选 | 图片、音频等媒体资源字典，供内容块通过 `asset` 引用。 |

每道题推荐包含 `id`、`type`、`chapter`、`content` 和对应答案字段。`chapter` 可省略，但建议填写，方便按章节筛选和整卷预览。

## 3. 题型与答案字段

项目支持七种题型。v2 使用下表中的 `type`；旧版题库则使用内部字段名作为题型数组名。

| 题型 | v2 `type` | 旧版数组名 | 必需的答案/内容字段 | 默认分值 |
| --- | --- | --- | --- | ---: |
| 填空题 | `fill_blank` | `fillInTheBlank` | `blanks`（v2）或 `answers`（旧版）；题干用 `___` 或 `blank` 内容块表示空位 | 2 |
| 单选题 | `single_choice` | `singleChoice` | `options`、`answer` | 2 |
| 阅读题 | `reading` | `reading` | 阅读材料、`options`、`answer`；可加 `articleId` | 2 |
| 多选题 | `multiple_choice` | `multipleChoice` | `options`、多个正确答案 | 3 |
| 判断题 | `true_false` | `trueFalse` | 布尔型 `answer` | 1 |
| 简答题 | `short_answer` | `shortAnswer` | 参考答案 `referenceAnswer`（v2）或 `answer`（旧版） | 5 |
| 综合分析题 | `essay` | `essay` | 参考答案 `referenceAnswer`（v2）或 `answer`（旧版） | 10 |

默认分值来自应用设置，用户可以在应用中调整各题型分值；不要把表中的默认分值当作不可修改的题目字段。当前数据解析并不读取每道题独立的 `points` 字段。

### 3.1 填空题

- 题干空位建议写成三个下划线：`___`。v2 内容块也支持 `{ "type": "blank" }`。
- 旧版字段使用 `answers` 数组；v2 使用 `blanks` 数组，每个空对应一个对象，答案写在该对象的 `answers` 数组中。
- 多个空按题干空位顺序填写，答案项顺序应与空位对应。
- 判题时会去除首尾空格、忽略空白字符差异并统一大小写；但不要依赖标点、同义词或语义相似度自动判分。
- 当前 v2 转换和标准化路径会将每个空的答案项转成字符串。建议每个空提供一个明确标准答案；同一空提供多个同义答案时，导入后务必实际测试，不能假设同义答案数组一定会按多答案集合处理。

旧版示例：

```json
{
  "id": "F-001",
  "question": "光的三原色是 ___、___ 和 ___。",
  "answers": ["红", "绿", "蓝"]
}
```

v2 示例：

```json
{
  "id": "F-002",
  "type": "fill_blank",
  "content": [
    { "type": "text", "text": "光的三原色是 " },
    { "type": "blank" },
    { "type": "text", "text": "、" },
    { "type": "blank" },
    { "type": "text", "text": " 和 " },
    { "type": "blank" },
    { "type": "text", "text": "。" }
  ],
  "blanks": [
    { "answers": ["红"] },
    { "answers": ["绿"] },
    { "answers": ["蓝"] }
  ]
}
```

### 3.2 单选题

- `options` 至少包含两个选项，建议四个选项且使用稳定键 `A`、`B`、`C`、`D`。
- v2 的正确答案写成 `answer: { "keys": ["B"] }`。
- 旧版 `answer` 可以写选项字母、选项文本或从 0 开始的数字索引；为了可读性和抗选项乱序，优先使用字母或 v2 的 `keys`。
- 只允许一个正确选项；如果有多个正确项，应使用多选题。

### 3.3 阅读题

- 阅读题的答题结构与单选题相同，必须提供 `options` 和一个正确答案。
- 阅读材料写在 v2 的 `article` 字段；旧版可使用 `article`、`passage`、`reading` 或 `text`。
- 多道题共用同一篇材料时，设置相同的 `articleId`，并保持材料内容一致。这样应用可以识别这些题属于同一阅读材料。
- `content` 写具体问题，不要把整篇材料重复塞进每道题的题干。

### 3.4 多选题

- `options` 至少包含两个选项。
- v2 使用 `answer: { "keys": ["A", "C"] }`；旧版使用 `answer: ["A", "C"]`。
- 正确答案必须列全，不能只列部分答案。
- 当前多选判分要求所选集合与正确选项集合完全一致；少选、多选都会判错，不按选中数量给部分分。

### 3.5 判断题

- 旧版 `answer` 必须是 JSON 布尔值：`true` 或 `false`，不能写成字符串 `"true"`、`"对"` 或 `1`。
- v2 写作 `answer: { "value": true }` 或 `false`。
- 题干应明确表达一个可判断的命题，避免同时包含多个判断点。

### 3.6 简答题与综合分析题

- v2 使用 `referenceAnswer`；旧版使用 `answer`。
- 参考答案建议包含定义、关键步骤、要点和必要的结论。综合分析题应尽量给出分点结构或评分要点，而不只是写一个结论。
- 这两类题属于主观题，应用不会可靠地自动理解任意自然语言答案；用户查看参考答案后需要自行估分。
- 测试模式的自评档位为：错误 0%、部分正确约 1/3、基本正确约 2/3、完全正确 100%。

## 4. 富文本、公式与媒体

题干、选项和解析可以使用 `content` 内容块。每个内容块是一个对象，按数组顺序显示。

| `type` | 常用字段 | 用途 |
| --- | --- | --- |
| `text` | `text` | 普通文字。 |
| `math` | `latex`、`display` | LaTeX 公式；`display: true` 表示独立公式。 |
| `blank` | 无 | 填空位置，显示为下划线输入位置。 |
| `lineBreak` | 无 | 换行。 |
| `image` | `src`、`asset`、`alt`、`caption` | 图片；可直接写路径，也可引用 `assets`。 |
| `audio` | `src`、`asset`、`transcript` | 音频及可选文本转录。 |
| `svg` / `inlineSvg` | `svg`、`markup` 或 `content` | 内联 SVG 图形。 |

示例：

```json
{
  "content": [
    { "type": "text", "text": "圆面积公式为：" },
    { "type": "math", "latex": "S=\\pi r^2", "display": true },
    { "type": "text", "text": "其中 r 为半径。" },
    { "type": "image", "src": "./images/circle.png", "alt": "圆的半径示意图", "caption": "圆及其半径" }
  ]
}
```

使用 `assets` 集中管理资源时：

```json
{
  "assets": {
    "machine-diagram": {
      "type": "image",
      "src": "./images/machine.png",
      "alt": "设备结构图",
      "caption": "设备主要部件"
    }
  },
  "questions": [
    {
      "id": "IMG-001",
      "type": "single_choice",
      "content": [
        { "type": "text", "text": "观察设备图，指出进纸单元的位置。" },
        { "type": "image", "asset": "machine-diagram" }
      ],
      "options": [
        { "key": "A", "text": "左侧" },
        { "key": "B", "text": "右侧" }
      ],
      "answer": { "keys": ["A"] }
    }
  ]
}
```

编写媒体内容时注意：

- 图片提供准确的 `alt`；必要时添加 `caption`。
- `src` 使用 HTTPS 地址或相对路径，例如 `./images/example.png`。相对路径在通过本地服务器运行时更可靠。
- 音频可添加 `transcript`，便于没有声音或不方便播放时复习。
- 公式使用 LaTeX；JSON 字符串中的反斜杠必须转义，例如 `"\\frac{a}{b}"`。
- 项目使用本地 KaTeX 渲染公式；发布项目时应保留 `vendor/katex/` 资源。
- 媒体路径应在目标设备上实际验证，避免只在作者电脑上可见。

## 5. 题目质量与评分设计

### 5.1 题干

- 写清楚问题对象、条件、范围和作答要求。
- 避免“上述”“如下图”等脱离原文后无法理解的指代；图表或材料应随题提供。
- 否定问法要突出“**不正确**”“**不属于**”等关键词。
- 计算题应给出必要条件、单位、精度要求和答案格式。
- 阅读题应确保材料足以支持答案，避免考生必须依赖题外资料。

### 5.2 选项

- 同一题的选项保持同一语法结构和相近粒度。
- 干扰项应有迷惑性但不能存在争议；不要使用明显荒谬或长度异常的选项。
- 不要让正确答案总落在同一个字母位置。
- 选项乱序由应用处理；正确答案应绑定到选项 key，而不是依赖显示顺序。

### 5.3 解析

- 建议客观题均填写 `explanation`，说明正确原因，必要时解释典型错误。
- 计算题解析应保留公式、过程、单位和最终结果。
- 简答题、综合分析题的参考答案应突出得分要点；必要时说明允许的等价表述。

### 5.4 判分规则与默认分值

- 客观题：单选、阅读、多选、判断按标准答案自动比对；填空题可按空格逐项计算正确比例。
- 多选题必须完全匹配正确选项集合。
- 主观题：简答与综合分析由用户在查看参考答案后自评。
- 每种题型的默认分值：填空 2、单选 2、阅读 2、多选 3、判断 1、简答 5、综合分析 10。应用设置可以修改这些分值。
- 闪卡模式的 Again / Hard / Good / Easy 是记忆程度评分；测试模式的主观题自评档位对应 0%、1/3、2/3、100%。不要将两套评分含义混为一谈。

## 6. 笔记文件格式

### 6.1 文件要求与核心结构

- 笔记使用 `.html` 或 `.htm`；也可以导入本应用导出的笔记 ZIP。
- 推荐 UTF-8 编码，并声明 `<html lang="zh-CN">`。
- 使用 `main` 表示一份笔记，`h1` 表示笔记标题；使用 `section.sec` 表示可定位的小节；使用 `article.kp` 表示单个知识点。
- 每个 `article.kp` 必须有正文容器，推荐使用 `<div class="md">`。
- 笔记导入器会读取约定结构并清理内容，不会执行笔记文件自带的脚本或样式。

推荐 HTML 模板：

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="subject" content="数字印刷">
  <title>数字印刷基础笔记</title>
</head>
<body>
  <main data-subject="数字印刷" data-deck-id="digital-printing-basics">
    <h1>数字印刷基础笔记</h1>

    <section class="chap">
      <h2>第一章 基础概念</h2>
      <section class="sec" id="sec-01" data-deck-id="digital-printing-basics">
        <h3>数字印刷概述</h3>
        <p class="desc">本节介绍数字印刷的基本定义和特点。</p>

        <article class="kp"
          data-id="digital-printing-definition"
          data-question-id="DP-001"
          data-type="concept"
          data-num="1.1">
          <h4>数字印刷的定义</h4>
          <div class="md">
            <p><strong>数字印刷</strong>是以数字化信息为基础，将数字文件直接用于印刷生产的技术方式。</p>
            <ul>
              <li>知识要点一：按原理说明核心流程。</li>
              <li>知识要点二：说明与传统制版流程的区别。</li>
            </ul>
            <p>公式示例：$S=\\pi r^2$</p>
          </div>
          <div class="src">来源：教材名称，第 1 章。</div>
        </article>
      </section>
    </section>
  </main>
</body>
</html>
```

### 6.2 笔记结构字段

| 元素/属性 | 必需性 | 说明 |
| --- | --- | --- |
| `main` | 推荐 | 笔记根节点。 |
| `main[data-subject]` | 推荐 | 学科名称；也可使用 `<meta name="subject" content="...">`。多份相同学科笔记会合并到同一来源项。 |
| `main[data-deck-id]` | 推荐 | 关联题库 ID；也可在具体 `section.sec` 上单独指定。 |
| `h1` | 推荐 | 笔记标题。 |
| `section.chap` | 可选 | 章节外层容器，通常用直接子级 `h2` 表示章节标题。 |
| `section.sec` | 推荐 | 目录中的小节节点；可设置 `id`、`data-path`、`data-date`、`data-deck-id`。 |
| 小节标题 `h2` / `h3` | 推荐 | 作为小节标题。 |
| `.desc` | 可选 | 小节说明。 |
| `article.kp` | 必需 | 单个知识点；应作为 `section.sec` 的直接子元素。 |
| `article[data-id]` | 强烈建议 | 笔记知识点 ID，保持稳定且唯一。 |
| `article[data-question-id]` | 关联时推荐 | 对应题库题目的 `id`。也可使用 `data-uid` 或 `data-raw-id`。 |
| `article[data-type]` | 推荐 | 知识点类型标签。 |
| `article[data-num]` | 可选 | 知识点编号。 |
| `article[data-path]` | 可选 | 知识点路径或层级标识。 |
| `.md` | 必需 | 知识点正文；当前解析器也接受 `.note-body` 或 `[data-note-body]`。 |
| `.src` | 可选 | 来源、教材页码、链接或资料出处。 |

### 6.3 知识点类型

推荐使用以下 `data-type` 值：

| `data-type` | 显示含义 | 适合内容 |
| --- | --- | --- |
| `concept` | 概念 | 定义、术语、原理。 |
| `rule` | 规则 | 标准、条件、公式规则。 |
| `method` | 方法 | 操作步骤、解题流程、检查方法。 |
| `contrast` | 辨析 | 易混概念、工艺或方法对比。 |
| `pitfall` | 易错 | 常见错误、误区和纠正方式。 |
| `example` | 例题 | 典型示例、计算过程和应用案例。 |
| `memo` | 记忆项 | 口诀、缩写、记忆提示。 |

代码还定义了 `warning`、`vocabulary` 等标签；为保持目录和标识一致，建议优先采用上表七类。

### 6.4 日期与日历定位

需要在笔记日历中定位时，可设置：

- 整份笔记统一日期：`main` 的 `data-date`。
- 每个小节单独日期：`section.sec` 的 `data-date`。
- 日期建议采用带时区的 ISO 8601 时间，例如 `2026-10-25T13:29:09+08:00`；也可使用 UTC，例如 `2026-10-25T05:29:09.000Z`。
- 解析器也会读取知识点上的 `data-date`、`data-source-time`、`datetime`，以及 `time[datetime]` 或 `time[data-epoch-ms]`。

## 7. 笔记与题库关联、章节测试

### 7.1 关联规则

1. 在 `main` 或 `section.sec` 上填写 `data-deck-id`，其值应等于题库的 `deck.id`。
2. 在知识点 `article.kp` 上填写 `data-question-id`，其值优先匹配题库题目的 `id`。
3. 若没有 `data-question-id`，应用还会尝试用笔记 `data-id` 匹配题目 ID，最后尝试笔记标题与题干完全匹配。
4. 导入笔记不会自动导入或切换题库；开始关联测试时，应用会按关联 ID 查找题库。找不到题目或题库时，测试入口无法启动。
5. 一篇笔记可以在小节级别填写不同的 `data-deck-id`，以便不同章节关联不同题库。

### 7.2 章节测试配置

可在 `article.kp` 上使用 `data-test-config`，其值必须是合法 JSON 字符串。例如：

```html
<article class="kp"
  data-id="digital-printing-definition"
  data-question-id="DP-001"
  data-test-config='{"questionLimit":10,"timeLimitEnabled":true,"timeLimitMinutes":15,"shuffleQuestions":true,"shuffleOptions":true,"includeTypes":["singleChoice","multipleChoice"],"chapterFilter":"第一章 基础概念"}'>
```

支持的配置字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `questionLimit` | 数字或 `"all"` | 抽取题数；数字会限制在当前题库可用范围内。 |
| `timeLimitEnabled` | 布尔值 | 是否启用限时。 |
| `timeLimitMinutes` | 数字 | 限时分钟数，应用限制在 1–240 分钟。 |
| `shuffleQuestions` | 布尔值 | 是否打乱题目顺序。 |
| `shuffleOptions` | 布尔值 | 是否打乱选项顺序。 |
| `includeTypes` | 字符串数组 | 允许的内部题型名，如 `singleChoice`、`reading`、`essay`。 |
| `chapterFilter` | 字符串 | 章节筛选名称，应与题库 `chapter` 完全一致。 |

`data-test-config` 只应放在需要显示测试入口、并且能够关联到题目的知识点上。配置无效或字段缺失时，应用会使用默认测试设置。

## 8. 笔记正文排版与安全限制

### 8.1 建议使用的 HTML

正文可使用段落、标题、列表、引用、表格、代码、上下标、图片和 SVG。常用标签包括：

- 文本：`p`、`br`、`strong`、`b`、`em`、`i`、`u`、`s`、`mark`。
- 结构：`h5`、`h6`、`div`、`span`、`hr`、`blockquote`。
- 列表：`ul`、`ol`、`li`、`dl`、`dt`、`dd`。
- 表格：`table`、`thead`、`tbody`、`tfoot`、`tr`、`th`、`td`。
- 代码与公式：`code`、`pre`、`sup`、`sub`。
- 媒体：`a`、`img`，以及受限 SVG 标签。

### 8.2 公式

笔记正文支持以下 LaTeX 定界符：

- 行内公式：`$...$` 或 `\\(...\\)`。
- 独立公式：`$$...$$` 或 `\\[...\\]`。

示例：

```html
<p>行内公式：$E=mc^2$。</p>
<p>独立公式：</p>
$$
\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}
$$
```

### 8.3 图片、链接与 SVG

- 图片建议单独放在段落中，并填写准确的 `alt`：`<p><img src="./images/example.png" alt="结构示意图"></p>`。
- 图片说明可另起一个段落；图片地址使用相对路径或 HTTPS。
- 链接建议使用 HTTPS、`mailto:`、站内相对路径或页内锚点。
- SVG 会递归按标签和属性白名单清理；黑白文字若需要随主题变化，可使用 `currentColor`。
- 导入器会删除脚本、样式、表单控件、iframe、object、embed 等内容；也会移除内联事件和不安全链接。不要依赖笔记自带的 JavaScript、CSS 或表单实现交互。
- 项目已有目录、搜索、收藏、高亮、图片放大、日历和章节测试入口；交互应优先使用这些应用功能。

## 9. 导入、合并与导出

### 9.1 题库

- 单文件推荐 `.json`。
- 题库 ZIP 应使用本应用导出的 ZIP 格式；当前读取逻辑面向应用导出的未压缩 ZIP。
- 导入后检查题库名称、题目总数、章节、选项和答案；若存在无题干、缺选项、答案无法匹配或答案类型错误的题目，应用会跳过这些题。
- 项目会保留题库来源，并按题库 ID 合并或管理数据；不同内容不要复用同一 `deck.id`。

### 9.2 笔记

- 支持单个 HTML/HTM 文件和本应用导出的笔记 ZIP。
- 一次选择多个 HTML 文件时，应用按队列逐份导入并合并。
- 相同学科的笔记归入同一来源项；没有学科字段时按文件名区分。
- 导入时会跳过重复知识点。当前重复识别组合使用关联题目 ID（或笔记 ID）、标题和正文。
- 导出笔记会生成 ZIP，包含原始 HTML 文件与 `manifest.json`；重新导入可恢复其中的多份笔记。

### 9.3 数据备份

应用的设置、学习进度、题库库、笔记、收藏、高亮和注释保存在浏览器本地存储。清除浏览器站点数据可能导致本地内容丢失；迁移设备或清理浏览器前，应先使用应用的导出功能备份题库、笔记和学习数据。

## 10. 常见问题与排查

| 现象 | 常见原因 | 处理方式 |
| --- | --- | --- |
| 题库文件无法解析 | 文件不是合法 JSON，或使用了 JavaScript 语法 | 转换为标准 JSON，去掉注释、变量声明和尾随逗号，保存为 `.json`。 |
| 题库导入后没有有效题目 | 顶层没有有效题型数组，或题目缺少题干/答案/选项 | 检查题型名称和必需字段；确认答案能匹配选项。 |
| 单选题被跳过 | 没有选项，或 `answer` 无法对应任何选项 | v2 检查 `options[].key` 与 `answer.keys` 是否一致。 |
| 多选题总是判错 | 答案 key 写错，或答案集合不完整 | 核对所有正确项；注意少选、多选都会判错。 |
| 判断题被跳过 | `answer` 不是布尔值 | 使用 `true` / `false`；v2 使用 `answer.value` 布尔值。 |
| 填空题判分异常 | 空位数与答案项数不一致，或同义答案写法未被当前解析流程正确处理 | 保持空位与答案一一对应，每空先使用一个明确答案，导入后逐题测试。 |
| 主观题没有自动判分 | 简答和综合分析采用人工自评 | 提供完整参考答案和要点，答题后按自评档位评分。 |
| 笔记无法导入 | 没有 `article.kp`，或知识点正文没有 `.md` 等正文容器 | 检查 `main > section.sec > article.kp > .md` 结构。 |
| 笔记有标题但正文不显示 | `.md` 不在 `article.kp` 内，或正文只使用未支持的标签/属性 | 将正文放入 `.md`；使用允许的 HTML 元素。 |
| 笔记不能启动章节测试 | 题库未导入、`data-deck-id` 不匹配或关联题目 ID 不存在 | 核对 `deck.id`、`data-question-id` 与题目 `id`。 |
| 图片不显示 | 相对路径错误、资源未随文件提供或链接不可访问 | 使用正确的相对路径/HTTPS，并在实际运行环境测试。 |
| 公式显示为原始文本 | LaTeX 定界符、反斜杠转义或公式语法错误 | 题库 JSON 中转义反斜杠；笔记使用支持的数学定界符。 |

## 11. 发布前检查清单

### 题库检查

- [ ] 文件是 UTF-8 编码、可被标准 JSON 解析的 `.json`。
- [ ] `deck.id` 稳定且唯一，`title`、`subject`、`version` 已填写。
- [ ] 每道题有唯一 `id`、明确题型和完整题干。
- [ ] `chapter` 命名统一，便于筛选。
- [ ] 单选/阅读答案只对应一个选项；多选答案列出全部正确项。
- [ ] 判断题答案是布尔值；填空空位与答案项数量匹配。
- [ ] 简答/综合分析提供可操作的参考答案或评分要点。
- [ ] 公式、图片、音频和相对路径已在目标环境验证。
- [ ] 实际导入应用，抽查每种题型的显示和判分。

### 笔记检查

- [ ] 文件为 HTML/HTM，编码为 UTF-8。
- [ ] `main`、`h1`、`section.sec`、`article.kp` 结构完整。
- [ ] 每个 `article.kp` 都包含 `.md` 正文。
- [ ] 每个知识点有稳定 `data-id` 和明确标题。
- [ ] 学科字段与题库 `deck.subject` 保持一致。
- [ ] 需要关联的知识点填写正确的 `data-question-id`。
- [ ] `data-deck-id` 与实际题库 ID 一致。
- [ ] 章节测试配置是合法 JSON，题型名和章节名准确。
- [ ] 图片、链接、SVG 和公式在应用内正常显示。
- [ ] 导入后检查目录、搜索、收藏、日期和章节测试入口。

---

## 附录 A：七种题型的 v2 写法速查

以下片段展示各题型核心字段；实际使用时应放入同一个题库的 `questions` 数组，并补齐题干、章节和选项内容。

```json
[
  {
    "id": "Q-SC-001",
    "type": "single_choice",
    "content": [{ "type": "text", "text": "单选题题干" }],
    "options": [
      { "key": "A", "text": "选项 A" },
      { "key": "B", "text": "选项 B" }
    ],
    "answer": { "keys": ["B"] },
    "explanation": "答案解析。"
  },
  {
    "id": "Q-RD-001",
    "type": "reading",
    "articleId": "PASSAGE-001",
    "article": "阅读材料正文。",
    "content": [{ "type": "text", "text": "根据材料回答问题。" }],
    "options": [
      { "key": "A", "text": "选项 A" },
      { "key": "B", "text": "选项 B" }
    ],
    "answer": { "keys": ["A"] }
  },
  {
    "id": "Q-MC-001",
    "type": "multiple_choice",
    "content": [{ "type": "text", "text": "多选题题干" }],
    "options": [
      { "key": "A", "text": "选项 A" },
      { "key": "B", "text": "选项 B" },
      { "key": "C", "text": "选项 C" }
    ],
    "answer": { "keys": ["A", "C"] }
  },
  {
    "id": "Q-TF-001",
    "type": "true_false",
    "content": [{ "type": "text", "text": "这是一个正确的命题。" }],
    "answer": { "value": true }
  },
  {
    "id": "Q-FB-001",
    "type": "fill_blank",
    "content": [
      { "type": "text", "text": "地球绕太阳公转一周约为 " },
      { "type": "blank" },
      { "type": "text", "text": " 天。" }
    ],
    "blanks": [{ "answers": ["365"] }]
  },
  {
    "id": "Q-SA-001",
    "type": "short_answer",
    "content": [{ "type": "text", "text": "简述本章核心概念。" }],
    "referenceAnswer": "参考答案应写出核心定义、主要特征和必要说明。"
  },
  {
    "id": "Q-ES-001",
    "type": "essay",
    "content": [{ "type": "text", "text": "结合案例分析该方法的适用条件、优点与局限。" }],
    "referenceAnswer": "一、适用条件……\n二、主要优点……\n三、局限与改进……"
  }
]
```

## 附录 B：笔记知识点与题目关联最小模板

```html
<main data-subject="数字印刷" data-deck-id="digital-printing-basics">
  <h1>数字印刷基础笔记</h1>
  <section class="sec" id="chapter-01">
    <h2>第一章 基础概念</h2>
    <article class="kp"
      data-id="digital-printing-definition"
      data-question-id="DP-001"
      data-type="concept"
      data-test-config='{"questionLimit":10,"chapterFilter":"第一章 基础概念"}'>
      <h3>数字印刷的定义</h3>
      <div class="md">
        <p><strong>核心定义：</strong>在此撰写完整知识点说明。</p>
        <p><strong>记忆要点：</strong>列出需要掌握的关键内容。</p>
        <p><strong>易错提醒：</strong>说明容易混淆的概念或条件。</p>
      </div>
      <div class="src">来源：教材/讲义名称及页码。</div>
    </article>
  </section>
</main>
```
