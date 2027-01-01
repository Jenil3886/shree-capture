import { section, type Content, type Entry, type Media } from './content';
import { stories, type Story } from '../data/portfolio';

export function selected(
  content: Content | undefined,
  entry: Entry | undefined,
  key: string,
  kind: Entry['kind'],
) {
  const ids = section(entry, key)?.contentIds;
  return ids?.flatMap((id) => {
    const row =
      content?.cards?.[id] ??
      content?.records?.[id] ??
      Object.values(content?.pages ?? {}).find((page) => page.id === id);
    return row?.kind === kind ? [row] : [];
  });
}

export function toStory(entry: Entry): Story {
  const prior = stories.find(({ slug }) => slug === entry.slug);
  const note = section(entry, 'note');
  const category =
    entry.body.presentation?.category ??
    prior?.category.toLowerCase() ??
    'portrait';
  return {
    slug: entry.slug ?? '',
    title: entry.body.heading ?? entry.body.title,
    cardTitle: entry.body.presentation?.label,
    description: entry.body.description ?? '',
    note: {
      heading: note?.heading ?? '',
      text: note?.paragraphs?.join(' ') ?? '',
    },
    category: (category[0].toUpperCase() +
      category.slice(1)) as Story['category'],
    location: entry.body.presentation?.location ?? '',
    frame: entry.body.presentation?.frame ?? prior?.frame ?? 'standard',
    cover: prior?.cover ?? '',
    gallery: prior?.gallery ?? [],
  };
}

export function photoAt(
  entry: Entry | undefined,
  key: string,
  target?: string,
): Media[] | undefined {
  const media = section(entry, key)?.media;
  return target ? media?.filter((photo) => photo.target === target) : media;
}
