import assert from 'node:assert/strict';
import test from 'node:test';
import { publicRoutesFor, sliceRelease } from '../src/cms/release.ts';

const draft = (id, path, kind, sections = []) => ({
  id,
  kind,
  slug: path?.split('/').at(-1),
  path,
  body: { title: id, layoutVersion: 1, sections },
  assets: [],
});
const story = draft('story', '/story/visible', 'story', [
  {
    key: 'hero',
    type: 'hero',
    order: 0,
    visible: true,
    media: [{ id: 'hero', source: 'editorial', alt: 'Outdoor photograph' }],
  },
  {
    key: 'gallery',
    type: 'gallery',
    order: 1,
    visible: true,
    media: [
      {
        id: 'full-gallery-photo',
        source: 'editorial',
        alt: 'Gallery photograph',
      },
    ],
  },
  {
    key: 'note',
    type: 'text',
    order: 2,
    visible: true,
    heading: 'Story notes',
    paragraphs: ['Long editorial copy'],
  },
]);
story.assets = [
  {
    id: 'hero',
    source: 'editorial',
    url: '/api/editorial-media/hero/webp/480',
  },
  {
    id: 'full-gallery-photo',
    source: 'editorial',
    url: '/api/editorial-media/full-gallery-photo/webp/480',
  },
];
const first = draft('home', '/', 'home', [
  {
    key: 'featured',
    type: 'gallery',
    order: 0,
    visible: true,
    contentIds: ['story'],
  },
]);
const nav = draft('navigation', null, 'navigation');
const service = draft('service', '/services/portrait', 'service');
const content = {
  release: 'verified-release',
  entries: { navigation: nav, home: first },
  pages: { '/': first, [story.path]: story, [service.path]: service },
  records: { story, service, home: first },
};

test('a public page receives its own revision and only referenced card media', () => {
  const payload = sliceRelease(content, '/');
  assert.deepEqual(publicRoutesFor(['/', '/packages'], content), [
    '/',
    '/packages',
    '/story/visible',
    '/services/portrait',
  ]);
  assert.equal(payload.release, 'verified-release');
  assert.deepEqual(Object.keys(payload.pages), ['/']);
  assert.equal(payload.entries.navigation, nav);
  assert.equal(payload.entries.home, undefined);
  assert.deepEqual(Object.keys(payload.cards), ['story']);
  assert.deepEqual(
    payload.cards.story.assets.map(({ id }) => id),
    ['hero'],
  );
  assert.doesNotMatch(
    JSON.stringify(payload),
    /Long editorial copy|full-gallery-photo/,
  );
});

test('opening the story ships its full entry with no unrelated content', () => {
  const payload = sliceRelease(content, story.path);
  assert.equal(payload.pages[story.path], story);
  assert.equal(payload.cards, undefined);
  assert.doesNotMatch(JSON.stringify(payload), /\/services\/portrait/);
});

test('an unknown route receives a shell without other public content', () => {
  const payload = sliceRelease(content, '/404.html');
  assert.equal(payload.pages, undefined);
  assert.equal(payload.cards, undefined);
  assert.equal(payload.entries.navigation, nav);
});
