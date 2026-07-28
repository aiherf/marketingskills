# SEO Audit Tools

Choose tools based on the evidence required. Record which source produced each finding and distinguish rendered-page evidence from static HTML or text extraction.

## Schema Detection

`web_fetch`, converted page text, and `curl` cannot reliably prove that structured data is absent. They may strip `<script>` tags, and CMS plugins such as AIOSEO, Yoast, and RankMath may inject JSON-LD with client-side JavaScript.

Use one of these rendered methods:

1. **Browser tool**: render the page, then inspect `document.querySelectorAll('script[type="application/ld+json"]')` and validate the parsed JSON-LD.
2. **Google Rich Results Test**: use <https://search.google.com/test/rich-results> to render and validate supported rich-result markup.
3. **Screaming Frog export**: use a client-provided crawl configured to render JavaScript.

Schema Validator can help validate markup already obtained, but static-source absence is not proof of no schema. If rendered validation is unavailable, report schema as **not verified**, not **missing**.

## Free Tools

- **Google Search Console**: essential for page indexing, crawl, Core Web Vitals, query, page, and trend evidence.
- **Google PageSpeed Insights**: field and lab performance data.
- **Bing Webmaster Tools**: Bing crawl and search evidence.
- **Google Rich Results Test**: schema validation with JavaScript rendering.
- **Mobile-Friendly Test or current equivalent**: mobile rendering checks; use PageSpeed Insights, Lighthouse, and browser emulation if the standalone test is unavailable.
- **Schema Validator**: structured-data syntax and vocabulary checks.
- **WebPageTest**: detailed loading waterfalls and repeat-view behavior.
- **Chrome DevTools**: rendered DOM, network, performance, and mobile diagnostics.

## Paid Tools, If Available

- **Screaming Frog**: crawling, JavaScript rendering, canonicals, directives, links, and structured-data exports.
- **Ahrefs or Semrush**: keywords, competitors, backlinks, and authority context.
- **Sitebulb**: technical crawling and prioritized hints.
- **ContentKing**: continuous monitoring for technical changes.

## Evidence Rules

- Prefer Search Console and analytics exports supplied by the user over third-party traffic estimates.
- Use `site:` searches only as spot checks, not exact index counts.
- Compare field and lab performance data without treating them as interchangeable.
- Name any unavailable tool or report under **Checks not run** rather than inventing results.
