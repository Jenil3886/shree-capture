/* global DOMParser */
import process from 'node:process';
import { URL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

import { categories, stories } from '../src/data/portfolio.ts';
import { services } from '../src/data/services.ts';

const { chromium } = createRequire(
  new URL('../../shree-capture-studio/package.json', import.meta.url),
)('playwright-core');

const build = resolve(process.argv[2] ?? 'dist');
const chrome = process.env.STUDIO_TEST_CHROME;
if (!chrome)
  throw new Error('Set STUDIO_TEST_CHROME to the local Chrome executable.');
const pages = [
  ['/', 'home', 'home'],
  ['/work', 'portfolio', 'work'],
  ['/stories', 'page', 'stories'],
  ['/about', 'about', 'about'],
  ['/enquiry', 'enquiry', 'enquiry'],
  ['/packages', 'packages', 'packages'],
  ...services.map(({ path }) => [path, 'service', path.split('/').at(-1)]),
  ...stories.map(({ slug }) => ['/story/' + slug, 'story', slug]),
];
const browser = await chromium.launch({ executablePath: chrome });
try {
  const page = await browser.newPage();
  const records = [];
  const evidence = [];
  let shell;
  const position = (key, order) => ({ key, order, visible: true });
  const media = (id, alt, caption) => ({
    source: 'placement',
    id,
    alt,
    ...(caption && { caption }),
  });
  for (const [path, kind, slug] of pages) {
    const file = join(build, path.slice(1), 'index.html');
    const html = await readFile(file, 'utf8');
    const data = await page.evaluate((source) => {
      const doc = new DOMParser().parseFromString(source, 'text/html');
      doc
        .querySelectorAll('script,style,svg,.sr-only,[aria-hidden="true"]')
        .forEach((node) => node.remove());
      const tidy = (value) => value?.replace(/\s+/g, ' ').trim();
      const copy = (node) => {
        if (!node) return '';
        node.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
        return tidy(node.textContent);
      };
      const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[ ().-]*){9,}/i;
      const publicCopy = (node) => {
        const text = copy(node);
        return text && !contact.test(text) ? text : '';
      };
      const links = (container) =>
        [
          ...new Map(
            [...doc.querySelectorAll(container)]
              .map((link) => [link.getAttribute('href'), publicCopy(link)])
              .filter(
                ([to, label]) =>
                  label &&
                  /^\/(?:$|(?:about|work|stories|enquiry|packages)$|(?:story|services)\/[a-z0-9-]+$|work\?category=(?:wedding|portrait|travel)$)/.test(
                    to ?? '',
                  ),
              ),
          ).entries(),
        ]
          .slice(0, 20)
          .map(([to, label]) => ({
            to,
            label: label.replace(/\s+[↗→]$/u, ''),
          }));
      const paragraphs = [...doc.querySelectorAll('main p, main figcaption')]
        .filter(
          (node) =>
            !node.closest(
              'form, address, .package-state, .enquiry-selected-story, .enquiry-direct, .kicker, .editorial-overline',
            ),
        )
        .map(publicCopy)
        .filter(Boolean);
      const headings = [...doc.querySelectorAll('main h2, main h3')]
        .filter((node) => !node.closest('form, .package-state'))
        .map(publicCopy)
        .filter(Boolean);
      const founders = [...doc.querySelectorAll('main dl > div')].flatMap(
        (node) => {
          const name = publicCopy(node.querySelector('dt'));
          const role = publicCopy(node.querySelector('dd'));
          return name && role ? [{ name, role }] : [];
        },
      );
      return {
        heading: publicCopy(doc.querySelector('main h1')),
        title: doc.title,
        description: doc.querySelector('meta[name="description"]')?.content,
        canonical: doc.querySelector('link[rel="canonical"]')?.href,
        paragraphs: [...new Set(paragraphs)],
        headings: [...new Set(headings)],
        founders,
        links: links('main a[href]'),
        nav: links('header nav a[href]'),
        footer: {
          links: links('footer a[href]'),
          heading: publicCopy(doc.querySelector('#footer-cta-title')),
          paragraphs: [
            ...doc.querySelectorAll(
              '.footer-eyebrow,.footer-brand-tagline,.footer-brand-descriptor',
            ),
          ]
            .map(publicCopy)
            .filter(Boolean),
        },
      };
    }, html);
    if (
      !data.heading ||
      !data.title ||
      !data.description ||
      new URL(data.canonical).pathname !== path
    )
      throw new Error('Missing heading, SEO or canonical route in ' + file);
    shell ??= data;
    const body = {
      title: data.heading,
      heading: data.heading,
      description: data.paragraphs[0] ?? data.description,
      seo: { title: data.title, description: data.description },
      sections: [],
    };
    const add = (key, item) =>
      body.sections.push({ ...position(key, body.sections.length), ...item });
    if (kind === 'home' || kind === 'about')
      add('hero', {
        type: 'hero',
        heading: data.heading,
        links: [],
        media: [
          media(
            'home:hero',
            'Quiet candid moment between an Indian bride and her father before the wedding ceremony',
          ),
        ],
      });
    add('editorial', {
      type: 'text',
      heading: data.headings[0],
      paragraphs: (data.paragraphs.length
        ? data.paragraphs
        : [data.description]
      ).slice(0, 10),
      links: [],
    });
    if (data.headings.length > 1)
      add('headings', {
        type: 'text',
        paragraphs: data.headings.slice(1, 11),
        links: [],
      });
    if (kind === 'about') {
      if (data.founders.length !== 3)
        throw new Error(
          'The initial About snapshot must contain the three production founder biographies.',
        );
      add('founders', { type: 'founders', people: data.founders });
    }
    if (kind === 'enquiry')
      add('direct-contact', {
        type: 'business-contact',
        heading: 'Get in touch',
        description: 'Prefer to speak with us directly?',
        channels: ['call', 'email', 'instagram', 'enquiry'],
      });
    if (data.links.length) add('links', { type: 'links', links: data.links });
    const story = stories.find((item) => item.slug === slug);
    if (story) {
      add('gallery', {
        type: 'gallery',
        media: [
          media('work:' + slug + ':cover', story.title),
          ...story.gallery.map(({ id, alt, caption }) =>
            media(
              'story:' + slug + ':' + id,
              alt ?? caption ?? story.title,
              caption,
            ),
          ),
        ],
      });
      body.seo.image = media('work:' + slug + ':cover', story.title);
    }
    const service = services.find(({ path: route }) => path === route);
    if (service) {
      const featured = stories.find(({ slug }) => slug === service.featured);
      add('featured', {
        type: 'gallery',
        media: [media('work:' + featured.slug + ':cover', featured.title)],
      });
    }
    if (path === '/work' || path === '/stories' || path === '/')
      add('collections', {
        type: 'gallery',
        media: categories.map((category) =>
          media(
            'home:collection:' + category.toLowerCase(),
            category + ' photography collection',
          ),
        ),
      });
    evidence.push({
      path,
      canonical: data.canonical,
      sha256: createHash('sha256').update(html).digest('hex'),
    });
    records.push({ kind, slug, name: data.heading, body });
  }
  for (const category of categories)
    records.push({
      kind: 'category',
      slug: category.toLowerCase(),
      name: category,
      body: {
        title: category,
        heading: category,
        seo: {
          title: category,
          description: category + ' photography collection',
        },
        sections: [
          {
            ...position('gallery', 0),
            type: 'gallery',
            media: stories
              .filter((story) => story.category === category)
              .map((story) =>
                media('work:' + story.slug + ':cover', story.title),
              ),
          },
        ],
      },
    });
  records.push(
    {
      kind: 'navigation',
      slug: 'navigation',
      name: 'Navigation',
      body: {
        title: 'Navigation',
        sections: [
          { ...position('links', 0), type: 'links', links: shell.nav },
        ],
      },
    },
    {
      kind: 'footer',
      slug: 'footer',
      name: 'Footer',
      body: {
        title: 'Footer',
        sections: [
          {
            ...position('introduction', 0),
            type: 'text',
            heading: shell.footer.heading,
            paragraphs: shell.footer.paragraphs,
            links: [],
          },
          { ...position('links', 1), type: 'links', links: shell.footer.links },
          {
            ...position('contact', 2),
            type: 'business-contact',
            heading: 'Let’s connect',
            channels: ['call', 'email', 'instagram', 'enquiry'],
          },
        ],
      },
    },
  );
  process.stdout.write(
    JSON.stringify({ version: 1, evidence, records }, null, 2) + '\n',
  );
} finally {
  await browser.close();
}
