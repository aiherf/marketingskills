# SEO Audit Report Template

Use this structure for the final deliverable. Keep it proportional to scope: a targeted audit may make non-applicable sections brief, but must mark them as not assessed rather than imply they passed.

## Executive Summary

- Overall health assessment.
- Top three to five priority issues.
- Quick wins.
- Scope, evidence sources, and important access limitations.

## Technical SEO Findings

For each finding:

### [Finding Name]

- **Issue**: What is wrong and which URLs or templates are affected.
- **Impact**: High, Medium, or Low; explain the search or business effect.
- **Evidence**: The URL, crawl result, Search Console report, metric, or direct observation.
- **Fix**: The specific implementation or investigation required.
- **Priority**: Use one consistent 1-5 or High/Medium/Low scale.

If technical SEO was outside scope, write **Not assessed** and state why.

## On-Page SEO Findings

Use the same Issue, Impact, Evidence, Fix, and Priority fields. Group repeated template-level defects rather than listing every affected URL, and include representative examples plus the affected count when known.

If on-page SEO was outside scope, write **Not assessed** and state why.

## Content Findings

Use the same Issue, Impact, Evidence, Fix, and Priority fields. Separate content-quality findings from unsupported hypotheses about algorithms or authorship.

If content was outside scope, write **Not assessed** and state why.

## Authority and Competitive Context

Include this section when rankings, links, or competitor evidence are in scope. Separate authority gaps from technical and content defects. Mark it **Not assessed** when backlink or competitor data was unavailable.

## Prioritized Action Plan

1. **Critical fixes**: issues blocking crawling, indexation, canonical selection, or recovery.
2. **High-impact improvements**: material ranking or traffic opportunities.
3. **Quick wins**: low-effort changes with near-term benefit.
4. **Long-term recommendations**: content, authority, architecture, or monitoring work.

For each action, include the owner or discipline, affected scope, dependencies, success measure, and suggested verification method when known.

## Evidence and Limits

- **Verified findings**: directly observed.
- **Likely findings**: evidence-backed but awaiting confirmation.
- **Checks not run**: unavailable tools, exports, access, or crawl coverage.

Never convert a check not run into a confirmed defect. Never report schema as absent based only on static fetches or `curl`.

## Follow-Up Questions, Only If Still Needed

1. Which pages and keywords matter most?
2. Is Search Console access available?
3. Were there recent changes or migrations?
4. Who are the top organic competitors?
5. What is the current organic traffic baseline?
