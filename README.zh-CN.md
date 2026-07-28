# 面向 AI Agent 的营销技能

[English](README.md)

这是一个专注营销任务的 AI Agent Skills 集合，适合希望让 AI 编程 Agent 协助完成转化优化、文案、SEO、数据分析和增长工程的技术型营销人及创业者。它适用于 Claude Code、OpenAI Codex、Cursor、Windsurf，以及任何支持 [Agent Skills 规范](https://agentskills.io)的 Agent。

由 [Corey Haines](https://corey.co?ref=marketingskills) 创建。需要落地支持？可以了解 [Conversion Factory](https://conversionfactory.co?ref=marketingskills)，这是 Corey 专注转化优化、落地页和增长策略的代理机构。想学习更多营销知识？订阅 [Swipe Files](https://swipefiles.com?ref=marketingskills)。想要一个使用这些技能充当 CMO 的自治 AI Agent？试试 [Magister](https://magistermarketing.com?ref=marketingskills)。

如果你刚开始接触终端和编程 Agent，可以阅读配套指南 [Coding for Marketers](https://codingformarketers.com?ref=marketingskills)。

**欢迎贡献！** 如果你发现某个技能可以改进，或想新增技能，请[提交 PR](#贡献)。

遇到问题或有疑问？欢迎[提交 issue](https://github.com/coreyhaines31/marketingskills/issues)，我们很乐意帮忙。

## 什么是 Skills？

Skills 是 Markdown 文件，用来给 AI Agent 提供特定任务的专业知识和工作流。把这些技能加入项目后，Agent 可以识别你正在处理的营销任务，并应用相应的框架和最佳实践。

## Skills 如何协同工作

这些技能会互相引用，并基于共享上下文协同工作。`product-marketing` 是基础技能：其他所有技能都会先读取它，以了解你的产品、受众和定位，然后再开始执行任务。

```
                            ┌──────────────────────────────────────┐
                            │          product-marketing           │
                            │    (read by all other skills first)  │
                            └──────────────────┬───────────────────┘
                                               │
    ┌──────────────┬─────────────┬─────────────┼─────────────┬──────────────┬──────────────┐
    ▼              ▼             ▼             ▼             ▼              ▼              ▼
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐ ┌──────────┐ ┌─────────────┐ ┌───────────┐
│  SEO &   │ │   CRO    │ │Content & │ │  Paid &    │ │ Growth & │ │  Sales &    │ │ Strategy  │
│ Content  │ │          │ │   Copy   │ │Measurement │ │Retention │ │    GTM      │ │           │
├──────────┤ ├──────────┤ ├──────────┤ ├────────────┤ ├──────────┤ ├─────────────┤ ├───────────┤
│seo-audit │ │cro       │ │copywritng│ │ads         │ │referrals │ │revops       │ │mktg-ideas │
│ai-seo    │ │signup    │ │copy-edit │ │ad-creative │ │free-tools│ │sales-enable │ │mktg-psych │
│site-arch │ │onboarding│ │cold-email│ │ab-testing  │ │churn-    │ │launch       │ │customer-  │
│programm  │ │popups    │ │emails    │ │analytics   │ │ prevent  │ │pricing      │ │ research  │
│schema    │ │paywalls  │ │social    │ │            │ │community │ │competitors  │ │           │
│content   │ │          │ │video     │ │            │ │lead-magnt│ │comp-profile │ │           │
│aso       │ │          │ │image     │ │            │ │co-mktg   │ │directory    │ │           │
│          │ │          │ │sms       │ │            │ │          │ │             │ │           │
└────┬─────┘ └────┬─────┘ └────┬─────┘ └─────┬──────┘ └────┬─────┘ └──────┬──────┘ └─────┬─────┘
     │            │            │              │             │              │              │
     └────────────┴─────┬──────┴──────────────┴─────────────┴──────────────┴──────────────┘
                        │
         Skills cross-reference each other:
           copywriting ↔ cro ↔ ab-testing
           revops ↔ sales-enablement ↔ cold-email
           seo-audit ↔ schema ↔ ai-seo
           customer-research → copywriting, cro, competitors
```

完整依赖关系请查看每个技能中的 **Related Skills** 部分。

## 可用技能

<!-- 此表由 .github/scripts/sync-skills.js 生成；中文描述请在 .github/data/skill-descriptions.zh-CN.json 中维护。 -->
<!-- SKILLS:START -->
| Skill | 说明 |
|-------|----|
| [ab-testing](skills/ab-testing/) | 规划、设计或实施 A/B 测试与增长实验，或搭建增长实验体系。 |
| [ad-creative](skills/ad-creative/) | 生成、迭代或批量扩展广告创意，包括标题、描述、主文案和完整广告变体。 |
| [ads](skills/ads/) | 处理 Google Ads、Meta、LinkedIn、Twitter/X 等付费广告活动。 |
| [ai-seo](skills/ai-seo/) | 面向 AI 搜索引擎优化内容，争取被 LLM 引用或出现在 AI 生成答案中。 |
| [analytics](skills/analytics/) | 设置、改进或审计数据分析与事件追踪。 |
| [aso](skills/aso/) | 审计或优化 App Store 与 Google Play 应用商店页面。 |
| [churn-prevention](skills/churn-prevention/) | 降低流失，设计取消流程、挽留优惠、失败付款恢复和催缴流程。 |
| [co-marketing](skills/co-marketing/) | 寻找联合营销伙伴，规划联合活动，发掘合作机会。 |
| [cold-email](skills/cold-email/) | 撰写能获得回复的 B2B 冷邮件和跟进序列。 |
| [community-marketing](skills/community-marketing/) | 建设并运营线上社区，用社区推动产品增长和品牌忠诚度。 |
| [competitor-profiling](skills/competitor-profiling/) | 基于 URL 调研、画像和分析竞争对手。 |
| [competitors](skills/competitors/) | 创建竞品对比页或替代方案页，用于 SEO 和销售赋能。 |
| [content-strategy](skills/content-strategy/) | 制定内容策略，决定要创作什么内容以及覆盖哪些主题。 |
| [copy-editing](skills/copy-editing/) | 编辑、审阅或提升已有营销文案，或刷新过时内容。 |
| [copywriting](skills/copywriting/) | 为首页、落地页、产品页等撰写、重写或优化营销文案。 |
| [cro](skills/cro/) | 优化营销页面和表单转化，包括首页、落地页、定价页、注册页等。 |
| [customer-research](skills/customer-research/) | 进行、分析或综合客户研究。 |
| [directory-submissions](skills/directory-submissions/) | 将产品提交到创业、SaaS、AI、Agent、MCP、无代码或评测目录。 |
| [emails](skills/emails/) | 创建或优化邮件序列、滴灌活动、自动化邮件流和生命周期邮件。 |
| [free-tools](skills/free-tools/) | 规划、评估或构建用于获客、SEO 或病毒传播的免费工具。 |
| [image](skills/image/) | 创建、生成、编辑或优化营销图片，包括博客头图、社交图和产品图。 |
| [launch](skills/launch/) | 规划产品发布、功能公告或发布策略。 |
| [lead-magnets](skills/lead-magnets/) | 创建、规划或优化用于邮件捕获和线索生成的 lead magnet。 |
| [marketing-ideas](skills/marketing-ideas/) | 为 SaaS 或软件产品提供营销点子、灵感和策略。 |
| [marketing-psychology](skills/marketing-psychology/) | 将心理学原则、心智模型和行为科学应用到营销中。 |
| [onboarding](skills/onboarding/) | 优化注册后的 onboarding、用户激活、首次体验和达成价值时间。 |
| [paywalls](skills/paywalls/) | 创建或优化应用内付费墙、升级页、加购弹窗和功能门槛。 |
| [popups](skills/popups/) | 创建或优化弹窗、模态框、覆盖层、滑入框和横幅。 |
| [pricing](skills/pricing/) | 处理定价、打包和商业化策略。 |
| [product-marketing](skills/product-marketing/) | 创建或更新产品营销上下文文档，作为其他营销技能的基础。 |
| [programmatic-seo](skills/programmatic-seo/) | 使用模板和数据批量创建 SEO 页面。 |
| [referrals](skills/referrals/) | 创建、优化或分析推荐计划、联盟计划和口碑传播策略。 |
| [revops](skills/revops/) | 处理收入运营、线索生命周期管理和营销到销售的交接流程。 |
| [sales-enablement](skills/sales-enablement/) | 创建销售资料、销售 deck、单页资料、异议处理文档和演示脚本。 |
| [schema](skills/schema/) | 添加、修复或优化网站结构化数据和 schema markup。 |
| [seo-audit](skills/seo-audit/) | 审计、诊断或修复网站 SEO 问题。 |
| [signup](skills/signup/) | 优化注册、账号创建、试用激活和 signup 流程。 |
| [site-architecture](skills/site-architecture/) | 规划、梳理或重构网站页面层级、导航、URL 结构和内链。 |
| [sms](skills/sms/) | 规划、构建或优化 SMS/MMS 营销，包括欢迎流程和弃购短信。 |
| [social](skills/social/) | 创建、排期或优化 LinkedIn、Twitter/X、Instagram 等社媒内容。 |
| [video](skills/video/) | 使用 AI 工具或程序化框架创建、生成或制作视频内容。 |
<!-- SKILLS:END -->

## 安装

### 方式 1：CLI 安装（推荐）

使用 [npx skills](https://github.com/vercel-labs/skills) 直接安装技能：

```bash
# 安装全部技能
npx skills add coreyhaines31/marketingskills

# 安装指定技能
npx skills add coreyhaines31/marketingskills --skill cro copywriting

# 列出可用技能
npx skills add coreyhaines31/marketingskills --list
```

这会自动安装到 `.agents/skills/` 目录，并为 Claude Code 兼容性创建到 `.claude/skills/` 的符号链接。

### 方式 2：Claude Code 插件

通过 Claude Code 内置插件系统安装：

```bash
# 添加 marketplace
/plugin marketplace add coreyhaines31/marketingskills

# 安装全部营销技能
/plugin install marketing-skills
```

### 方式 3：克隆并复制

克隆整个仓库，然后复制 `skills` 文件夹：

```bash
git clone https://github.com/coreyhaines31/marketingskills.git
cp -r marketingskills/skills/* .agents/skills/
```

### 方式 4：Git Submodule

以 submodule 方式添加，便于后续更新：

```bash
git submodule add https://github.com/coreyhaines31/marketingskills.git .agents/marketingskills
```

然后从 `.agents/marketingskills/skills/` 引用技能。

### 方式 5：Fork 并自定义

1. Fork 本仓库
2. 根据你的具体需求自定义技能
3. 将你的 fork 克隆到项目中

### 方式 6：SkillKit（多 Agent）

使用 [SkillKit](https://github.com/rohitg00/skillkit) 在多个 AI Agent 中安装技能，例如 Claude Code、Cursor、Copilot 等：

```bash
# 安装全部技能
npx skillkit install coreyhaines31/marketingskills

# 安装指定技能
npx skillkit install coreyhaines31/marketingskills --skill cro copywriting

# 列出可用技能
npx skillkit install coreyhaines31/marketingskills --list
```

## 从 v1.x 升级到 v2.0

v2.0 重命名了 17 个技能，并将 `page-cro` 和 `form-cro` 合并为单一的 `cro` 技能。如果你之前安装过 v1.x，升级后安装目录中会留下**旧名称文件夹**。新技能会和旧技能并存，因此你可能同时看到 `skills/page-cro/` 和 `skills/cro/` 等目录。可以这样清理：

```bash
# 在你安装 skills 的目录中执行，例如 .agents/skills/ 或 .claude/skills/
rm -rf page-cro form-cro \
       ab-test-setup analytics-tracking aso-audit competitor-alternatives \
       email-sequence free-tool-strategy launch-strategy onboarding-cro \
       paid-ads paywall-upgrade-cro popup-cro pricing-strategy \
       product-marketing-context referral-program schema-markup \
       signup-flow-cro social-content
```

然后用你常用的方式重新安装 v2.0 技能，例如 `npx skills add coreyhaines31/marketingskills`。

### 迁移产品营销上下文文件

在 v2.0 中，上下文文件从 `.claude/` 移到了 `.agents/`，文件名也从 `product-marketing-context.md` 改为 `product-marketing.md`。可以迁移已有文件：

```bash
mkdir -p .agents
# v2.0 文件，或已经使用新名称的 pre-v2.0 文件
mv .claude/product-marketing.md .agents/product-marketing.md 2>/dev/null
# pre-v2.0 的旧文件名
mv .claude/product-marketing-context.md .agents/product-marketing.md 2>/dev/null
```

即使不迁移，技能仍会回退检查 `.claude/` 以及旧的 `product-marketing-context.md` 文件名，因此不会立即失效。

### 完整重命名映射

| 旧名称 | 新名称 |
|--------|--------|
| `ab-test-setup` | `ab-testing` |
| `analytics-tracking` | `analytics` |
| `aso-audit` | `aso` |
| `competitor-alternatives` | `competitors` |
| `email-sequence` | `emails` |
| `form-cro` | 合并到 `cro` |
| `free-tool-strategy` | `free-tools` |
| `launch-strategy` | `launch` |
| `onboarding-cro` | `onboarding` |
| `page-cro` | `cro` |
| `paid-ads` | `ads` |
| `paywall-upgrade-cro` | `paywalls` |
| `popup-cro` | `popups` |
| `pricing-strategy` | `pricing` |
| `product-marketing-context` | `product-marketing` |
| `referral-program` | `referrals` |
| `schema-markup` | `schema` |
| `signup-flow-cro` | `signup` |
| `social-content` | `social` |

## 使用方法

安装后，直接让你的 Agent 帮你处理营销任务即可：

```text
"Help me optimize this landing page for conversions"
→ 使用 cro 技能

"Write homepage copy for my SaaS"
→ 使用 copywriting 技能

"Set up GA4 tracking for signups"
→ 使用 analytics 技能

"Create a 5-email welcome sequence"
→ 使用 emails 技能
```

你也可以直接调用技能：

```text
/cro
/emails
/seo-audit
```

## 技能分类

### 转化优化

- `cro` - 页面和表单
- `signup` - 注册流程
- `onboarding` - 注册后激活
- `popups` - 弹窗和覆盖层
- `paywalls` - 应用内升级场景

### 内容与文案

- `copywriting` - 营销页面文案
- `copy-editing` - 编辑和润色已有文案
- `cold-email` - B2B 冷邮件和序列
- `emails` - 自动化邮件流
- `social` - 社交媒体内容
- `image` - AI 图片生成、设计工具和图片优化

### SEO 与发现

- `seo-audit` - 技术 SEO 和页面 SEO
- `ai-seo` - AI 搜索优化，包括 AEO、GEO、LLMO
- `programmatic-seo` - 批量页面生成
- `site-architecture` - 页面层级、导航和 URL 结构
- `competitors` - 对比页和替代方案页
- `schema` - 结构化数据

### 付费与分发

- `ads` - Google、Meta、LinkedIn 广告活动
- `ad-creative` - 批量广告创意生成和迭代
- `social` - 社交媒体排期和策略

### 衡量与测试

- `analytics` - 事件追踪设置
- `ab-testing` - 实验设计

### 留存

- `churn-prevention` - 取消流程、挽留优惠、催缴和付款恢复

### 增长工程

- `co-marketing` - 伙伴识别和联合营销活动
- `free-tools` - 营销工具和计算器
- `referrals` - 推荐和联盟计划

### 策略与商业化

- `marketing-ideas` - 140 个 SaaS 营销想法
- `marketing-psychology` - 心智模型和心理学
- `launch` - 产品发布和公告
- `pricing` - 定价、打包和商业化

### 销售与 RevOps

- `revops` - 线索生命周期、评分、分配和管道管理
- `sales-enablement` - 销售 deck、单页资料、异议处理文档和演示脚本

## 贡献

发现某个技能可以改进？有新技能建议？欢迎提交 PR 和 issue。

请查看 [CONTRIBUTING.md](CONTRIBUTING.md)，了解添加或改进技能的指南。

## License

[MIT](LICENSE) - 你可以自由使用这些技能。
