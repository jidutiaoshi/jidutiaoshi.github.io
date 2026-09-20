# Production candidate — not a domain cutover

This branch prepares an independent Cloudflare Pages candidate. It does not authorize connecting jiduos.cn, changing DNS/main, changing repository visibility, or purchasing services.

- Intended project: jiduos-production
- Production branch of that Pages project: cloudflare-production
- Build: `node _production/build.mjs && node _production/check.mjs`
- Output: public-production
- Dependency installation: skipped (SKIP_DEPENDENCY_INSTALL=true)
- Other branch previews: disabled
- Custom domains during candidate preparation: none

The build uses an explicit public-file allowlist. The original minified HTML, inline code, styles, front-end JS, robots.txt and sitemap remain unchanged. Generated HTML receives one early external environment-guard reference, before the existing analytics loader. This is necessary because some existing inline blocks contain BOTH navigation and analytics.

The environment guard isolates the existing Baidu loader only on the explicitly listed preview/candidate hosts and local test hosts. It does not patch DOM methods on jiduos.cn. It is not a general-purpose security or tracker blocker. If the actual Pages project hostname changes, update the exact host scope and rerun tests before accepting the deployment.

The production candidate preserves crawlable formal robots and canonical URLs. Its _headers rules restrict noindex to pages.dev hosts and version subdomains. Never copy the preview build's global noindex/Disallow-all rules into this build, and never interpret pages.dev noindex as access control.

Candidate verification includes build-time static/VM checks plus independent local/live browser and HTTP checks. Formal-domain Cloudflare routing, certificate activation, inherited zone rules and existing service-worker/caches still need cutover-specific validation AFTER separate approval; host simulation is not a substitute.

No backup bundles, DNS exports, dashboard captures, or internal migration records belong in the public output. Maintain private/local backups outside this worktree.

Rollback boundary: a different Pages project or a preview deployment is not an in-project production rollback target. Keep the original public GitHub Pages baseline intact during preparation. A first deployment in a new project has no older in-project deployment to roll back to.
