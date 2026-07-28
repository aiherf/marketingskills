# Site-Type SEO Checklists

Load only the section matching the site under audit. Use these patterns to guide investigation, not as confirmed findings.

## SaaS and Product Sites

- Product pages lack content depth.
- The blog is not integrated with product pages.
- Comparison or alternative pages are missing.
- Feature pages are thin.
- Glossary or educational content is missing.

## E-Commerce Sites

- Category pages are thin.
- Product descriptions are duplicated.
- Product schema is missing or invalid; follow the schema detection limitation in the main skill.
- Faceted navigation creates duplicate content and uncontrolled crawl paths.
- Out-of-stock pages are mishandled.
- Large catalogs lack crawl-budget controls for parameters, pagination, infinite scroll, or session IDs.

## Content and Blog Sites

- Outdated content is not refreshed.
- Multiple posts compete through keyword cannibalization.
- Topical clustering is absent or unclear.
- Internal linking is weak.
- Author pages or relevant credentials are missing.
- Existing content is published frequently but not audited as a library.

For a flat content library, inventory URLs and performance, group by intent and topic, identify decay and cannibalization, then prioritize consolidation, refreshes, internal links, or removal based on evidence.

## Multilingual and Multi-Regional Sites

- Hreflang has missing return tags, invalid codes, or no self-reference.
- Canonicals conflict with hreflang; cross-locale canonicals suppress indexing.
- Thin locale pages weaken site-wide quality signals.
- Only boilerplate is translated while main content remains identical.
- No `x-default` fallback is declared.
- Sitemaps omit hreflang alternates or reciprocal entries.
- IP-based redirects hide content from Googlebot.
- Framework locale settings hide locale identifiers from URLs.

Read [International SEO](international-seo.md) before diagnosing or recommending fixes for this site type.

## Local Businesses

- Name, address, and phone number (NAP) are inconsistent.
- Local schema is missing or invalid; follow the schema detection limitation in the main skill.
- Google Business Profile is incomplete or poorly optimized.
- Individual, useful location pages are missing.
- Local content is missing.

For multiple locations, check each location page for unique local content, accurate NAP, appropriate local schema, clear service-area information, and a corresponding Google Business Profile. Check citation consistency across important third-party listings and still assess standard technical and on-page factors.
