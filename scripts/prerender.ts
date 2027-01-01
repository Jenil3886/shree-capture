import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type Plugin, type ResolvedConfig } from 'vite';
import type { Content } from '../src/cms/model';
import { readRelease } from './validateCmsRelease.ts';
import { publicRoutesFor, sliceRelease } from '../src/cms/release.ts';

export function prerender(): Plugin {
  let config: ResolvedConfig;
  const pageChunks = new Map<string, string[]>();
  const styles = new Map<string, string[]>();
  return {
    name: 'shree-public-prerender',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    generateBundle(_options, bundle) {
      const chunksFor = (file: string, files: Set<string>) => {
        const chunk = bundle[file];
        if (
          !chunk ||
          chunk.type !== 'chunk' ||
          chunk.isEntry ||
          files.has(file)
        )
          return;
        files.add(file);
        for (const dependency of chunk.imports) chunksFor(dependency, files);
      };

      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const entry = chunk.facadeModuleId?.match(
          /\/src\/pages\/([^/]+)\.tsx$/,
        )?.[1];
        if (!entry) continue;
        const files = new Set<string>();
        chunksFor(chunk.fileName, files);
        pageChunks.set(entry, [...files]);
        styles.set(entry, [...(chunk.viteMetadata?.importedCss ?? [])]);
      }
    },
    async closeBundle() {
      // The backend also builds this project under /portfolio/ for the editor.
      if (config.base !== '/' || config.build.ssr) return;
      const out = resolve(config.root, config.build.outDir);
      const template = await readFile(resolve(out, 'index.html'), 'utf8');
      const headMarker = /<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/;
      const rootMarker = '<div id="root"></div>';
      if (!headMarker.test(template) || !template.includes(rootMarker)) {
        throw new Error('Public HTML is missing the prerender placeholders.');
      }
      const release = process.env.SHREE_CMS_RELEASE_FILE;
      const offline = Boolean(
        release &&
        process.env.SHREE_OFFLINE_SEO === '1' &&
        !process.env.SHREE_CMS_PREVIEW_BUILD &&
        process.env.VITE_SITE_ENV === 'production' &&
        out === resolve(dirname(release), 'offline-seo') &&
        out.startsWith(
          resolve(config.root, '../output/phase5-seo-management') + '/',
        ),
      );
      if (
        (release || process.env.SHREE_CMS_PREVIEW_BUILD) &&
        (process.env.RENDER ||
          process.env.RENDER_EXTERNAL_HOSTNAME ||
          (!offline && process.env.VITE_SITE_ENV !== 'staging') ||
          process.env.VITE_API_BASE_URL !== '/api')
      )
        throw new Error(
          'CMS release and preview builds require the local staging policy and same-origin API.',
        );
      const content = release ? await readRelease(release, out) : undefined;
      const scratch = await mkdtemp(
        resolve(config.root, 'node_modules', '.shree-seo-'),
      );
      try {
        await build({
          configFile: false,
          define: config.define,
          root: config.root,
          mode: config.mode,
          envDir: config.envDir,
          base: config.base,
          publicDir: false,
          logLevel: 'warn',
          build: {
            ssr: 'src/seo/prerender.tsx',
            outDir: scratch,
            rollupOptions: { output: { entryFileNames: 'render.mjs' } },
          },
        });
        const {
          render,
          privateLogin,
          publicRoutes,
          sharedPackages,
          sitemapUrls,
          siteIndexable,
          sitemapImages,
        } = (await import(
          pathToFileURL(resolve(scratch, 'render.mjs')).href
        )) as {
          render(
            path: string,
            content?: Content,
          ): Promise<{ head: string; body: string; entry?: string }>;
          privateLogin: string;
          sharedPackages: string;
          publicRoutes: string[];
          sitemapImages(url: string): string[];
          sitemapUrls(): string[];
          siteIndexable: boolean;
        };
        if (process.env.SHREE_CMS_PREVIEW_BUILD === '1') {
          const preview = template
            .replace(
              headMarker,
              '<meta name="robots" content="noindex, nofollow">',
            )
            .replace(
              rootMarker,
              '<div id="root" data-preview-origin="__STUDIO_ORIGIN__"></div>',
            );
          await writeFile(resolve(out, 'preview-shell.html'), preview);
        }
        const releaseRoutes = publicRoutesFor(publicRoutes, content);
        if (content)
          await writeFile(
            resolve(out, 'cms-routes.json'),
            JSON.stringify(releaseRoutes),
          );
        for (const path of [
          ...releaseRoutes,
          privateLogin,
          sharedPackages,
          '/404.html',
        ]) {
          const projected = sliceRelease(content, path);
          const page = await render(path, projected);
          const target = resolve(
            out,
            path === '/404.html' ? '404.html' : '.' + path + '/index.html',
          );
          await mkdir(dirname(target), { recursive: true });
          const preloads = (pageChunks.get(page.entry ?? '') ?? []).map(
            (file) => `<link rel="modulepreload" href="/${file}">`,
          );
          const css = (styles.get(page.entry ?? '') ?? []).map(
            (file) => `<link rel="stylesheet" href="/${file}">`,
          );
          // React emits resource hints at the start of renderToString output.
          // Reuse the actual srcset and sizes before script discovery, without
          // adding another download or guessing the LCP asset from the OG card.
          const lead: string[] = [];
          const body = page.body.replace(
            /<link rel="preload" as="image"[^>]*>/g,
            (hint) => {
              if (hint.includes('fetchPriority="high"')) {
                lead.push(hint);
                return '';
              }
              const wordmark = 'href="/brand/header-wordmark.webp"';
              return hint.includes(wordmark) && template.includes(wordmark)
                ? ''
                : hint;
            },
          );
          // React suppresses image hints inside <picture>. Preload only the
          // preferred format, using the browser's exact source selection.
          const scoped = [
            ...body.matchAll(/<source\b[^>]*\bdata-cms-lead="true"[^>]*>/g),
          ];
          const source = scoped.length
            ? undefined
            : body.match(
                /<source type="image\/avif" srcSet="([^"]+)" sizes="([^"]+)"\s*\/>/,
              );
          if (source) {
            lead.push(
              `<link rel="preload" as="image" type="image/avif" imageSrcSet="${source[1]}" imageSizes="${source[2]}" fetchpriority="high">`,
            );
          }
          for (const [tag] of scoped) {
            const attribute = (name: string) =>
              tag.match(new RegExp('\\b' + name + '="([^"]*)"'))?.[1];
            const media = attribute('media');
            lead.push(
              '<link rel="preload" as="image" type="' +
                attribute('type') +
                '" imageSrcSet="' +
                attribute('srcSet') +
                '" imageSizes="' +
                attribute('sizes') +
                '"' +
                (media ? ' media="' + media + '"' : '') +
                ' fetchpriority="high">',
            );
          }
          const head = [...lead, page.head].join('\n    ');
          // Discover both stylesheets before metadata and module requests.
          const stylesheet =
            template.match(/<link rel="stylesheet"[^>]+>/)?.[0] ?? '';
          // On photo-led pages the brand mark is already present in the
          // initial header. Reserve the early image preload for the hero.
          const shell =
            source || scoped.length
              ? template.replace(
                  '<link rel="preload" as="image" href="/brand/header-wordmark.webp"',
                  '<link rel="preload" as="image" fetchpriority="low" href="/brand/header-wordmark.webp"',
                )
              : template;
          const html = shell
            .replace(stylesheet, '')
            .replace('</head>', () => preloads.join('\n    ') + '\n  </head>')
            .replace(headMarker, () =>
              [stylesheet, ...css, head].join('\n    '),
            )
            .replace(
              rootMarker,
              () =>
                `<div id="root" data-prerendered="${path}">${body}</div>` +
                (projected
                  ? '<script type="application/json" id="cms-release">' +
                    JSON.stringify(projected).replaceAll('<', '\\u003c') +
                    '</script>'
                  : ''),
            );
          await writeFile(target, html);
        }
        const xml = (url: string) =>
          url
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;');
        const eligible =
          content && siteIndexable
            ? releaseRoutes
                .filter((path) => !content.pages?.[path]?.body.seo?.noindex)
                .map(
                  (path) =>
                    new URL(path, 'https://shreecapture.onrender.com').href,
                )
            : sitemapUrls();
        const urls = eligible.map((url) => {
          const images = (content ? [] : sitemapImages(url)).map(
            (src) =>
              `<image:image><image:loc>${xml(src)}</image:loc></image:image>`,
          );
          return `  <url><loc>${xml(url)}</loc>${images.join('')}</url>`;
        });
        await writeFile(
          resolve(out, 'sitemap.xml'),
          [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
            ...urls,
            '</urlset>',
            '',
          ].join('\n'),
        );
        await writeFile(
          resolve(out, 'robots.txt'),
          [
            'User-agent: *',
            'Allow: /',
            '',
            ...(siteIndexable
              ? [`Sitemap: ${new URL('/sitemap.xml', sitemapUrls()[0])}`]
              : []),
            '',
          ].join('\n'),
        );
      } finally {
        await rm(scratch, { recursive: true, force: true });
      }
    },
  };
}
