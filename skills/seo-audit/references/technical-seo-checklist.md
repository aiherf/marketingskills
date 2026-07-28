# Technical SEO Checklist

Use this checklist for full technical audits and for targeted crawlability, indexation, migration, performance, mobile, security, or URL investigations. Report an item as an issue only when evidence confirms it.

## Contents

- Crawlability
- Indexation and canonicalization
- Migration diagnostics
- Site speed and Core Web Vitals
- Mobile friendliness
- Security and HTTPS
- URL structure

## Crawlability

### Robots.txt

- Check for unintentional blocks.
- Verify that important pages and required resources are allowed.
- Check for an XML sitemap reference.

### XML Sitemap

- Confirm that it exists and is accessible.
- Confirm that it is submitted to Search Console when access is available.
- Include only canonical, indexable URLs.
- Check that it is updated regularly and formatted correctly.

### Site Architecture

- Keep important pages within three clicks of the homepage.
- Use a logical hierarchy and internal linking structure.
- Identify orphan pages.

For a dedicated hierarchy, navigation, or URL-system redesign, use the **site-architecture** skill.

### Crawl Budget for Large Sites

- Control parameterized URLs.
- Handle faceted navigation without creating uncontrolled crawl spaces or duplicates.
- Give infinite scroll a crawlable pagination fallback.
- Keep session IDs out of URLs.
- Check pagination and sitemap segmentation against the intended canonical inventory.

## Indexation and Canonicalization

### Index Status

- Use a `site:domain.com` spot check only as a directional signal, not a complete index count.
- Inspect the Search Console page indexing or coverage report when available.
- Compare indexed URLs with the canonical, indexable URLs expected to appear in search.

### Indexation Issues

- `noindex` directives on important pages.
- Canonicals pointing in the wrong direction.
- Redirect chains or loops.
- Soft 404s.
- Duplicate content without appropriate canonicals.

### Canonicalization

- Confirm that pages have an intentional canonical tag.
- Use self-referencing canonicals on unique pages.
- Point HTTP canonicals to HTTPS and keep www versus non-www, host, and trailing-slash signals consistent.
- Confirm that internal links and sitemaps use canonical URLs.

## Migration Diagnostics

Treat post-migration traffic loss as urgent and compare pre- and post-migration evidence.

- Verify one-to-one 301 redirects from old URLs to the best matching new URLs.
- Detect redirect chains, loops, missing mappings, and redirects to irrelevant destinations.
- Check changed URL structures for unredirected legacy URLs.
- Confirm that canonicals on new pages point to the intended new URLs.
- Confirm that robots.txt and meta robots directives do not block important pages.
- Confirm that the XML sitemap is updated and submitted.
- Verify that titles, descriptions, headings, and other important metadata were preserved or intentionally improved.
- Check for soft 404s, lost internal links, and orphaned pages.
- Use Search Console indexation reports, crawl statistics, and performance trends to identify when and where loss began.
- Provide critical recovery steps first and explain that recovery may take weeks after corrected URLs are recrawled and reprocessed.

## Site Speed and Core Web Vitals

### Core Web Vitals Thresholds

- **LCP (Largest Contentful Paint):** under 2.5 seconds.
- **INP (Interaction to Next Paint):** under 200 milliseconds.
- **CLS (Cumulative Layout Shift):** under 0.1.

Use field data when available and lab data for diagnosis. Evaluate mobile separately; a reported five-to-six-second load time is well above the acceptable LCP threshold, though total load time and LCP are not identical metrics.

### Speed Factors

- Server response time (TTFB).
- Image sizing, compression, and delivery.
- JavaScript execution and main-thread work.
- CSS delivery and render blocking.
- Caching headers.
- CDN usage.
- Font loading.

Use PageSpeed Insights, WebPageTest, Chrome DevTools, and the Search Console Core Web Vitals report as applicable. See [SEO audit tools](tools.md) for tool selection and evidence limits.

## Mobile Friendliness

- Use responsive design rather than a separate `m.` site.
- Check tap target sizes and spacing.
- Confirm the viewport is configured.
- Check for horizontal scrolling.
- Confirm mobile exposes the same primary content and structured data as desktop.
- Assess mobile-first indexing readiness.

## Security and HTTPS

- Serve HTTPS across the entire site.
- Check that the SSL certificate is valid.
- Identify mixed content.
- Redirect HTTP URLs to HTTPS.
- Check for an HSTS header as an additional hardening measure.

## URL Structure

- Use readable, descriptive URLs.
- Include keywords where natural.
- Keep the structure consistent.
- Remove unnecessary parameters.
- Prefer lowercase, hyphen-separated paths.
