import { stories } from '../data/portfolio';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from '../App';
import { pageFor } from '../routes';
import { headTags } from './metadata';
import { CmsProvider, seoFor, type Content } from '../cms/content';

export {
  privateLogin,
  publicRoutes,
  sharedPackages,
  siteIndexable,
  sitemapUrls,
} from './metadata';

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character]!,
  );
}

export async function render(path: string, content?: Content) {
  const page = pageFor(path);
  await page?.preload();
  const head = headTags(path, {}, content?.identity, seoFor(content, path))
    .map(({ tag, attributes, text }) => {
      const attrs = Object.entries(attributes ?? {})
        .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
        .join('');
      const opening = `<${tag} data-site-seo${attrs}>`;
      return text
        ? opening + (tag === 'script' ? text : escapeHtml(text)) + `</${tag}>`
        : opening;
    })
    .join('\n    ');
  return {
    head,
    entry: page?.entry,
    body: renderToString(
      <StaticRouter location={path}>
        <CmsProvider content={content}>
          <App />
        </CmsProvider>
      </StaticRouter>,
    ),
  };
}

// Only images in the static public gallery. Never enumerate storage or API data.
export function sitemapImages(url: string) {
  const story = stories.find(
    (item) => '/story/' + item.slug === new URL(url).pathname,
  );
  return [
    ...new Set(story?.gallery.map((photo) => new URL(photo.src, url).href)),
  ];
}
