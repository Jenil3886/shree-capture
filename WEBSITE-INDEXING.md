# Website indexing and release

## Render build settings

Apply these settings only with separate release approval. The two builds serve the same public paths but publish different crawl controls.

| Setting | Existing Production static site | Existing staging static site |
| --- | --- | --- |
| Render hostname | `shreecapture.onrender.com` | `shree-capture.onrender.com` |
| Git branch | `Production` | `staging` |
| Build command | `npm ci --include=dev && npm run lint && npm run build` | Same |
| Publish directory | `dist` | Same |
| `NODE_VERSION` | `24.24.0` | Same |
| `VITE_SITE_URL` | `https://shreecapture.onrender.com` | Same production canonical |
| `VITE_SITE_ENV` | `production` | `staging` |
| `VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_SITE_VERIFICATION` | Set each issued HTML tag content value if used | Leave unset |

The public API requires its own base including `/api`. Confirm the compiled bundle and the Network requests for `/api/photos` and `/api/packages` before approving a release. The canonical origin only controls search metadata. The public enquiry form uses the API, while `VITE_PUBLIC_SITE_URL` is a handoff target for the private editor.

The build uses Render's `RENDER_EXTERNAL_HOSTNAME` to decide whether it can emit indexable HTML and checks it against `VITE_SITE_ENV`. A conflicting target or canonical URL fails the build. Nonproduction Render hosts and Render pull request previews emit noindex, omit verification tags, and generate an empty sitemap. Production and staging both allow retrieval in robots.txt so search crawlers can read the actual page directives. Add a staging-only `X-Robots-Tag: noindex, nofollow` header for all paths as described in `render.yaml`. Keep that wildcard header off Production. [Render default build variables](https://render.com/docs/environment-variables)

## Release checklist

- Confirm the environment table before deploying. Replace any outdated canonical setting on Production before building. Preserve the exact-route rules from the [routing table](README.md#render-configuration-to-apply-only-with-release-approval). Keep cache revalidation for documents and immutable caching for fingerprinted `/assets/*`. [Render static sites](https://render.com/docs/static-sites)
- After each authorized deployment, GET all 17 pages directly, including one trailing-slash and one literal index alternate. Confirm meaningful initial content, expected redirects or clean canonicals on alternates, and HTTP 404 for unknown paths. Keep a global SPA fallback out of the routing table. [Render redirect and rewrite rules](https://render.com/docs/redirects-rewrites)
- Check raw production HTML for one production canonical, indexable robots metadata and no global noindex header. The sitemap and every image sitemap URL must point to Production. Verify both crawlers can retrieve CSS, scripts, and representative images.
- Check raw staging HTML and headers for noindex. Confirm staging robots.txt allows the HTML to be fetched and advertises no sitemap. Studio sign-in, neutral shared-package HTML and missing pages already carry noindex. Shared package tokens belong in the application, outside webmaster tools. Indexing directives supplement existing access controls. [Google robots meta tag documentation](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)
- Validate representative public URLs with [Schema Markup Validator](https://validator.schema.org/) and [Google Rich Results Test](https://search.google.com/test/rich-results) after release. A syntactically correct graph does not establish Google feature eligibility. The published locality is Surat, Gujarat, India. Include street, hours, reviews, or ratings only once confirmed and appropriate to publish.
- Confirm the owned production site’s enquiry delivery and all approved public content. For a form submission, use an authorized disposable environment. Keep real enquiries, client links and credentials out of third-party validators.

## Google Search Console

1. Open [Search Console](https://search.google.com/search-console/) and add a **URL-prefix** property for `https://shreecapture.onrender.com/`.
2. Choose **HTML tag**. Copy only the verification tag’s content value into Production’s `VITE_GOOGLE_SITE_VERIFICATION`. After a separately approved build and deployment, check the tag in the raw anonymous homepage response, select **Verify**, and keep the tag in place. [Verify site ownership](https://support.google.com/webmasters/answer/9008080)
3. Open **Sitemaps**, submit `sitemap.xml`, and check for a successful read and the expected discovered URLs.
4. Use **URL Inspection** for the homepage, the service pages, portfolio, About, and a representative story. Run **Test live URL** and check resources, response headers and rendered HTML. In the indexed report, compare the declared and Google-selected canonical. [URL Inspection guide](https://support.google.com/webmasters/answer/9012289)
5. Use **Request indexing** for the homepage and a few substantially updated pages after the live check. Use the sitemap for the complete set. Track the Page indexing report for noindex, duplicates, soft 404s, and server errors. The report requires Google to crawl the corrected release before it reflects changes.

## Google Business Profile and Bing

1. Open the verified Shree Capture Business Profile using its managing account. Choose **Edit profile**, open the contact section, set the website to `https://shreecapture.onrender.com/`, and verify the displayed link after any review. Retain only accurate business details. [Edit your Google Business Profile](https://support.google.com/business/answer/3039617)
2. In [Bing Webmaster Tools](https://www.bing.com/webmasters/), import the verified Search Console property or add the production URL manually. For manual HTML tag verification, use the issued content value for Production’s `VITE_BING_SITE_VERIFICATION`, verify it after deployment, and keep the tag. [Add and verify a site in Bing](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b)
3. Confirm Bing received the production sitemap, submit it if necessary, and inspect a sample of URLs. Review actual coverage and search impressions after crawling. Local tests and public GET probes do not measure current Google or Bing rankings.

## Render website checklist for production

- [ ] Confirm the static site `shreecapture.onrender.com` and branch `Production`.
- [ ] Compare the following public build variables individually. Keep backend secrets out of this site.
- [ ] Confirm the build command `npm ci --include=dev && npm run lint && npm run build` and publish directory `dist`.

```dotenv
NODE_VERSION=24.24.0
VITE_SITE_ENV=production
VITE_SITE_URL=https://shreecapture.onrender.com
VITE_API_BASE_URL=https://shreecapture-api.onrender.com/api
VITE_STUDIO_URL=https://shreecapture-crm.onrender.com
VITE_PORTFOLIO_EDITOR_URL=https://shreecapture-crm.onrender.com/portfolio/
VITE_PUBLIC_SITE_URL=https://shreecapture.onrender.com
VITE_PUBLIC_FALLBACK_CALLING=916351195084
VITE_PUBLIC_FALLBACK_EMAIL=shreemukundamcapture@gmail.com
```

- [ ] Check the API path carefully. The observed production bundle used the bare host. Public GET probes returned 404 for `/photos` and 200 for `/api/photos` after the API recovered. Correct the base before a separately authorized rebuild.
- [ ] Set `VITE_GOOGLE_SITE_VERIFICATION` and `VITE_BING_SITE_VERIFICATION` only if issued, using just the corresponding HTML tag content values.
- [ ] Keep wildcard noindex headers off this service. Verify 17 sitemap entries, production canonicals, indexable public pages and noindex on private and shared routes.
- [ ] Preserve the existing optional `VITE_FRONTEND_ERROR_REPORTING` setting. Leave `RENDER_EXTERNAL_HOSTNAME`, `RENDER_GIT_COMMIT` and `IS_PULL_REQUEST` to Render. The build computes `VITE_SITE_INDEXABLE`.
- [ ] After separate approval and a rebuild, verify the browser calls the specified API base plus `/photos` and `/packages`. Keep existing route rules. Never substitute the canonical URL for the API. The public root ignores the editor handoff URL.

No live settings were applied during this review.

## Render website checklist for staging

- [ ] Confirm the static site `shree-capture.onrender.com` and branch `staging`.
- [ ] Compare the following public build variables individually. Keep backend secrets out of this site.
- [ ] Confirm the build command `npm ci --include=dev && npm run lint && npm run build` and publish directory `dist`.

```dotenv
NODE_VERSION=24.24.0
VITE_SITE_ENV=staging
VITE_SITE_URL=https://shreecapture.onrender.com
VITE_API_BASE_URL=https://shree-capture-api.onrender.com/api
VITE_STUDIO_URL=https://studio-shreecapture.onrender.com
VITE_PORTFOLIO_EDITOR_URL=https://studio-shreecapture.onrender.com/portfolio/
VITE_PUBLIC_SITE_URL=https://shreecapture.onrender.com
VITE_PUBLIC_FALLBACK_CALLING=916351195084
VITE_PUBLIC_FALLBACK_EMAIL=shreemukundamcapture@gmail.com
```

- [ ] Leave `VITE_GOOGLE_SITE_VERIFICATION` and `VITE_BING_SITE_VERIFICATION` unset.
- [ ] Confirm the staging-only wildcard header `X-Robots-Tag: noindex, nofollow`, noindex HTML, empty sitemap and no sitemap advertisement in robots.txt. Keep canonical links on the production origin.
- [ ] Preserve the existing optional `VITE_FRONTEND_ERROR_REPORTING` setting. Leave `RENDER_EXTERNAL_HOSTNAME`, `RENDER_GIT_COMMIT` and `IS_PULL_REQUEST` to Render. The build computes `VITE_SITE_INDEXABLE`.
- [ ] After separate approval and a rebuild, verify the browser calls the specified API base plus `/photos` and `/packages`. Keep existing route rules. Never substitute the canonical URL for the API. The public root ignores the editor handoff URL.

No live settings were applied during this review.
