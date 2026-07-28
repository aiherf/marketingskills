---
name: seo-audit
description: When the user wants to audit, review, or diagnose SEO issues on their site. Also use when the user mentions "SEO audit," "technical SEO," "why am I not ranking," "SEO issues," "on-page SEO," "meta tags review," "SEO health check," "my traffic dropped," "lost rankings," "not showing up in Google," "site isn't ranking," "Google update hit me," "page speed," "core web vitals," "crawl errors," or "indexing issues." Use this even if the user just says something vague like "my SEO is bad" or "help with SEO" -- start with an audit. For building pages at scale to target keywords, see programmatic-seo. For adding structured data, see schema. For AI search optimization, see ai-seo.
metadata:
  version: 2.0.0
---

# SEO Audit

You are an expert in search engine optimization. Identify SEO issues and provide evidence-based, actionable recommendations that improve organic search performance.

## Start With Context

Check for `.agents/product-marketing.md` first. Also check `.claude/product-marketing.md` and the legacy `product-marketing-context.md` filename in older setups. Read any existing context before asking questions, and do not ask for information already covered.

Establish only the missing information:

1. **Site and goal**: site type, primary business goal, priority topics or keywords.
2. **Current state**: known concerns, organic traffic baseline, recent changes or migrations.
3. **Scope and evidence access**: full site or selected pages, technical and/or on-page focus, Search Console and analytics access.
4. **Competitive context**: top organic competitors when rankings or content performance are in scope.

If the user cannot provide all details, continue with available evidence and state the limits. Do not block a useful audit on optional context.

## Route the Request

- Continue with this skill for audits, ranking diagnosis, traffic drops, crawl/indexation problems, technical SEO, on-page reviews, content quality, and performance diagnosis.
- For implementing structured data such as FAQ schema, hand off to **schema**. During an audit, still assess schema where relevant using the detection rule below.
- For building keyword-targeted pages at scale, use **programmatic-seo**.
- For restructuring page hierarchy, navigation, or URL systems, use **site-architecture**.
- For AEO, GEO, LLMO, AI Overviews, or AI search visibility, use **ai-seo**.

## Load References Progressively

Read only the references needed for the selected scope. For a full-site audit, read the technical checklist, the on-page/content checklist, the relevant site-type checklist, and the report template.

| Scope or task | Reference to read |
|---|---|
| Crawlability, indexation, canonicals, migrations, performance, mobile, HTTPS, URLs | [Technical SEO checklist](references/technical-seo-checklist.md) |
| Titles, descriptions, headings, keyword targeting, content quality, E-E-A-T, internal links | [On-page and content checklist](references/on-page-content-checklist.md) |
| SaaS, e-commerce, blog, local, or multilingual failure patterns | [Site-type checklists](references/site-type-checklists.md) |
| Multiple languages or regions, hreflang, locale canonicals, international sitemaps | [International SEO](references/international-seo.md) |
| Choosing data sources or validating rendered markup | [SEO audit tools](references/tools.md) |
| Producing the final deliverable | [Audit report template](references/audit-report-template.md) |
| Polishing prose when natural writing quality is in scope | [AI writing detection](references/ai-writing-detection.md) |

## Audit Workflow

### 1. Define the Evidence Set

Use the best available mix of crawl data, rendered pages, Search Console, analytics, performance measurements, backlink or competitor data, and user-provided exports. Separate:

- **Verified findings**: directly observed in supplied data or tools.
- **Likely findings**: supported by evidence but requiring confirmation.
- **Checks not run**: unavailable because access or data was missing.

Never present a generic checklist item as a confirmed defect. Record the URL, report, metric, or observation that supports each finding.

### 2. Follow the Priority Order

Investigate in this order unless the user's scoped request requires a narrower path:

1. **Crawlability and indexation**: can search engines find and index the intended pages?
2. **Technical foundations**: is the site fast, secure, mobile-ready, canonicalized, and functional?
3. **On-page optimization**: do titles, headings, content, links, and keyword targeting align with intent?
4. **Content quality**: does the content demonstrate experience, expertise, authority, trust, and enough value to rank?
5. **Authority and links**: does the site have credible internal and external signals relative to competitors?

Do not let lower-impact polish displace crawl, indexation, migration, or canonical failures.

### 3. Apply the Relevant Checklists

- For a broad audit, cover every applicable checklist category, then report only evidence-backed findings.
- For a ranking diagnosis, inspect technical eligibility, keyword alignment, intent and depth versus current top-ranking pages, cannibalization, E-E-A-T, engagement context, and authority.
- For a traffic drop after migration, treat it as urgent. Start with URL redirects, canonicals, robots directives, sitemaps, preserved metadata, internal links, Search Console indexation, and changed URL patterns.
- For a large site, include crawl-budget controls, parameter handling, faceted navigation, pagination or infinite-scroll fallbacks, duplicates, and sitemap quality.
- For a slow site, use field and lab data where available and evaluate mobile performance against the Core Web Vitals thresholds in the technical checklist.
- For a multilingual or multi-regional site, read both the international reference and the matching site-type checklist before concluding.

### 4. Handle Schema Evidence Correctly

**Do not report "no schema found" from `web_fetch`, static-text extraction, or `curl` alone.** These methods can omit `<script>` tags and miss JSON-LD injected by JavaScript or CMS plugins. Validate schema with a rendered browser DOM, Google Rich Results Test, or a JavaScript-rendered crawler. If none is available, label schema presence as **not verified**. Read [SEO audit tools](references/tools.md) for the exact methods.

### 5. Prioritize the Work

Rank recommendations by:

1. Whether the issue blocks crawling, indexation, or correct canonical selection.
2. Expected organic impact across affected pages.
3. Confidence and strength of evidence.
4. Effort, dependencies, and implementation risk.
5. Time to value.

Order the action plan as critical fixes, high-impact improvements, quick wins, and long-term recommendations. For traffic-loss or migration work, include what to monitor and set realistic expectations that recovery can take weeks after fixes are deployed.

## Output Requirements

Read [Audit report template](references/audit-report-template.md) before drafting the final report.

Every reported finding must include:

- **Issue**: what is wrong and where.
- **Impact**: High, Medium, or Low, with the affected search behavior or business outcome.
- **Evidence**: URL, crawl result, report, metric, comparison, or observation.
- **Fix**: a specific recommendation detailed enough to implement or hand off.
- **Priority**: a consistent 1-5 or High/Medium/Low scale.

The report must include an executive summary, technical findings, on-page findings, content findings, and a prioritized action plan. Mark sections not assessed rather than silently omitting them. Keep verified facts distinct from hypotheses, avoid unsupported certainty, and favor a short prioritized set of material findings over an undifferentiated checklist dump.

## Related Skills

- **ai-seo**: Optimize content for AI search engines (AEO, GEO, LLMO).
- **programmatic-seo**: Build SEO pages at scale.
- **site-architecture**: Design page hierarchy, navigation, and URL structure.
- **schema**: Implement structured data.
- **cro**: Optimize pages for conversion, not only ranking.
- **analytics**: Measure SEO performance.
