import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import App from './App';
import { observeBrowserErrors } from './components/studio/browserErrors';
import { preloadPage } from './routes';
import './fonts/fonts.css';
import './styles.css';
import {
  CmsProvider,
  type Asset,
  type Content,
  type Entry,
} from './cms/content';

observeBrowserErrors();

const root = document.getElementById('root')!;
// Some static hosts expose directory index files at their literal URL as well.
if (
  import.meta.env.BASE_URL === '/' &&
  window.location.pathname.endsWith('/index.html')
) {
  const url = new URL(window.location.href);
  url.pathname =
    url.pathname.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
  window.history.replaceState(window.history.state, '', url);
}
const path = window.location.pathname.replace(/\/+$/, '') || '/';
const release = document.getElementById('cms-release');
const approved: Content | undefined = release?.textContent
  ? JSON.parse(release.textContent)
  : undefined;
const app = (
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <CmsProvider content={approved}>
        <App />
      </CmsProvider>
    </BrowserRouter>
  </React.StrictMode>
);
async function mount() {
  const routePath =
    import.meta.env.BASE_URL === '/'
      ? path
      : '/' + path.slice(import.meta.env.BASE_URL.length);
  try {
    await preloadPage(routePath);
  } catch {
    // The route boundary offers a reload if the chunk remains unavailable.
  }
  if (root.dataset.prerendered === path && !window.location.search) {
    ReactDOM.hydrateRoot(root, app);
  } else {
    ReactDOM.createRoot(root).render(app);
  }
}
const studioOrigin = root.dataset.previewOrigin;
if (studioOrigin && window.parent !== window) {
  const preview = ReactDOM.createRoot(root);
  let counter = 0;
  async function previewAssets(entry: Entry): Promise<Entry> {
    const references = entry.body.sections.flatMap((section) =>
      section.visible
        ? [
            ...(section.media ?? []),
            ...(section.people ?? []).flatMap(({ image }) =>
              image ? [image] : [],
            ),
          ]
        : [],
    );
    const ids = [
      ...new Set(
        references
          .filter(({ source }) => source === 'editorial')
          .map(({ id }) => id),
      ),
    ];
    const assets = await Promise.all(
      ids.map(async (id) => {
        const result = await fetch(
          '/api/workspace/editorial-media/preview/' +
            encodeURIComponent(id) +
            '/manifest',
          {
            cache: 'no-store',
            credentials: 'same-origin',
          },
        ).catch(() => undefined);
        return result?.ok ? ((await result.json()) as Asset) : undefined;
      }),
    );
    return {
      ...entry,
      assets: [
        ...entry.assets.filter(({ source }) => source !== 'editorial'),
        ...assets.filter((asset): asset is Asset => Boolean(asset)),
      ],
    };
  }
  async function previewRelated(entry: Entry) {
    const records = { ...approved?.records };
    const ids = new Set(
      entry.body.sections
        .filter(({ visible }) => visible)
        .flatMap(({ contentIds }) => contentIds ?? []),
    );
    await Promise.all(
      [...ids]
        .filter((id) => !records[id])
        .map(async (id) => {
          const response = await fetch(
            '/api/workspace/website/content/' +
              encodeURIComponent(id) +
              '/preview',
            {
              credentials: 'same-origin',
              cache: 'no-store',
            },
          ).catch(() => undefined);
          if (!response?.ok) return;
          const { head, selected } = await response.json();
          const path =
            (
              { portfolio: '/work', packages: '/packages' } as Record<
                string,
                string
              >
            )[head.kind] ??
            '/' +
              (
                {
                  service: 'services',
                  category: 'work/category',
                  gallery: 'work/gallery',
                } as Record<string, string>
              )[head.kind] +
              '/' +
              head.slug;
          records[id] = await previewAssets({
            id,
            slug: head.slug,
            kind: head.kind,
            path: head.kind === 'story' ? '/story/' + head.slug : path,
            body: selected.body,
            assets: [],
          });
        }),
    );
    return records;
  }
  window.addEventListener('message', async (event) => {
    if (
      event.source !== window.parent ||
      event.origin !== studioOrigin ||
      event.data?.kind !== 'shree-preview-content'
    )
      return;
    const { path, content } = event.data;
    if (
      path !== root.dataset.previewPath ||
      !content ||
      typeof content.entries !== 'object'
    )
      return;
    const turn = ++counter;
    const entry = Object.values(content.entries)[0] as Entry | undefined;
    if (!entry) return;
    const [resolved, records] = await Promise.all([
      previewAssets(entry),
      previewRelated(entry),
      preloadPage(path),
    ]);
    const entries = { ...approved?.entries, [resolved.kind]: resolved };
    const pages = {
      ...approved?.pages,
      ...(!['navigation', 'footer'].includes(resolved.kind) && {
        [path]: resolved,
      }),
    };
    if (counter !== turn) return;
    preview.render(
      <MemoryRouter key={path} initialEntries={[path]}>
        <CmsProvider
          content={{
            ...approved,
            entries,
            pages,
            records,
          }}
          preview
        >
          <App />
        </CmsProvider>
      </MemoryRouter>,
    );
  });
  window.parent.postMessage({ kind: 'shree-preview-ready' }, studioOrigin);
} else if (!studioOrigin) void mount();
