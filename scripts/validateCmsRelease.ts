import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { services } from '../src/data/services';
import { stories } from '../src/data/portfolio';
import type { Asset, Content, Entry } from '../src/cms/model';

const kinds = ['home', 'about', 'enquiry', 'navigation', 'footer'] as const;
const required = {
  home: ['hero'],
  about: ['hero'],
  enquiry: ['hero'],
  navigation: ['links'],
  footer: ['links'],
} as const;
const allowedPaths = new Set([
  '/',
  '/#about',
  '/about',
  '/enquiry',
  '/work',
  '/stories',
  '/packages',
  '/work?category=wedding',
  '/work?category=portrait',
  '/work?category=travel',
  ...services.map(({ path }) => path),
  ...stories.map(({ slug }) => '/story/' + slug),
]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const safeBrand = /^\/api\/branding\/assets\/[0-9a-f-]{36}$/i;

async function validateAsset(asset: Asset, out: string) {
  if (
    asset.source === 'placement' &&
    /^\/(images|brand)\/[a-z0-9][a-z0-9/_-]*\.(jpe?g|png|avif|webp)$/i.test(
      asset.url,
    )
  ) {
    await access(resolve(out, '.' + asset.url));
    return;
  }
  if (
    asset.source === 'branding' &&
    uuid.test(asset.id) &&
    asset.url === '/api/branding/assets/' + asset.id
  )
    return;
  if (
    asset.source === 'editorial' &&
    uuid.test(asset.id) &&
    asset.variants?.length &&
    asset.variants.every(
      ({ width, height, format, url }) =>
        Number.isInteger(width) &&
        width > 0 &&
        width <= 1920 &&
        Number.isInteger(height) &&
        height > 0 &&
        height <= 2560 &&
        ['avif', 'webp'].includes(format) &&
        url === '/api/editorial-media/' + asset.id + '/' + format + '/' + width,
    ) &&
    asset.variants.some(
      ({ format, url }) => format === 'webp' && url === asset.url,
    )
  )
    return;
  throw Error('The release contains an unexpected media URL or dimension.');
}

export async function readRelease(path: string, out: string): Promise<Content> {
  const file = await readFile(path);
  if (file.length > 1024 * 1024)
    throw Error('CMS release exceeds the local rendering limit.');
  const input: Content = JSON.parse(file.toString('utf8'));
  if (!input.release || !uuid.test(input.release))
    throw Error('Select an immutable CMS release.');
  const paths = new Set(allowedPaths);
  for (const [route, entry] of Object.entries(input.pages ?? {})) {
    if (
      entry.path !== route ||
      !entry.id ||
      !uuid.test(entry.id) ||
      entry.body.layoutVersion !== 1
    )
      throw Error('Invalid immutable page: ' + route);
    if (
      !allowedPaths.has(route) &&
      !/^\/(services|story|work\/(category|gallery))\/[a-z0-9]+(-[a-z0-9]+)*$/.test(
        route,
      )
    )
      throw Error('Unsupported release route: ' + route);
    if (
      !entry.body.heading ||
      !entry.body.seo?.title ||
      !entry.body.seo.description
    )
      throw Error('A page is missing its heading or SEO copy: ' + route);
    if (
      ['story', 'service'].includes(entry.kind) &&
      !entry.body.sections.some(
        ({ key, visible, media }) => key === 'hero' && visible && media?.length,
      )
    )
      throw Error('A visible hero photograph is required: ' + route);
    paths.add(route);
  }
  for (const key of [
    'logo',
    'alternateLogo',
    'favicon',
    'icon',
    'socialImage',
  ] as const) {
    const src = input.identity?.[key];
    if (src && !safeBrand.test(src))
      throw Error('Unexpected published branding URL.');
  }
  const records = new Set<Entry>();
  for (const kind of kinds) {
    const entry: Entry | undefined = input.entries[kind];
    if (
      !entry ||
      entry.kind !== kind ||
      entry.body.layoutVersion !== 1 ||
      !entry.id ||
      !uuid.test(entry.id) ||
      !Number.isSafeInteger(entry.revision)
    )
      throw Error(
        'The release is missing the website template record: ' + kind,
      );
    const sections = entry.body.sections.filter(({ visible }) => visible);
    for (const key of required[kind]) {
      if (!sections.some((item) => item.key === key))
        throw Error(
          'The release is missing the visible ' +
            kind +
            ' / ' +
            key +
            ' section.',
        );
    }
    if (
      (kind === 'home' || kind === 'about' || kind === 'enquiry') &&
      !(
        entry.body.heading &&
        entry.body.seo?.title &&
        entry.body.seo.description
      )
    )
      throw Error('A page is missing its heading or SEO copy: ' + kind);
    records.add(entry);
  }
  for (const entry of Object.values(input.pages ?? {})) records.add(entry);
  for (const entry of records) {
    const sections = entry.body.sections.filter(({ visible }) => visible);
    for (const item of sections) {
      for (const link of item.links ?? []) {
        if (
          (!paths.has(link.to) &&
            !/^\/work\?category=[a-z0-9-]+$/.test(link.to) &&
            !/^\/enquiry\?category=(wedding|portrait|travel)$/i.test(
              link.to,
            )) ||
          (link.to === '/#about' &&
            !input.entries.home?.body.sections.some(
              ({ key, visible }) => key === 'introduction' && visible,
            ))
        )
          throw Error(
            'The selected release links to an unavailable destination: ' +
              link.to,
          );
      }
    }
    const references = sections.flatMap((item) => [
      ...(item.media ?? []),
      ...(item.people ?? []).flatMap(({ image }) => (image ? [image] : [])),
    ]);
    if (entry.body.seo?.image) references.push(entry.body.seo.image);
    for (const ref of references) {
      if (
        !entry.assets.some(
          (asset) => asset.id === ref.id && asset.source === ref.source,
        )
      )
        throw Error('A selected media version is missing.');
    }
    await Promise.all(entry.assets.map((asset) => validateAsset(asset, out)));
  }
  return input;
}
