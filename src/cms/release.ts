import type { Content, Entry, Section } from './model';

export function publicRoutesFor(bundled: string[], content?: Content) {
  return [...new Set([...bundled, ...Object.keys(content?.pages ?? {})])];
}

export function sliceRelease(
  content: Content | undefined,
  path: string,
): Content | undefined {
  if (!content?.pages) return content;
  const page = content.pages[path];
  const overridden = new Set(
    page?.body.sections.flatMap(
      (section) =>
        section.media?.flatMap(({ target }) => (target ? [target] : [])) ?? [],
    ),
  );
  const pick = (entry: Entry): Entry => {
    const coverKey =
      entry.kind === 'story' &&
      entry.body.sections.some(({ key, visible }) => key === 'cover' && visible)
        ? 'cover'
        : 'hero';
    const sections = entry.body.sections.flatMap<Section>((section) => {
      if (!section.visible) return [];
      if (
        section.key === coverKey &&
        entry.kind !== 'service' &&
        !(path === '/' && entry.slug && overridden.has(entry.slug))
      )
        return [
          {
            key: section.key,
            type: section.type,
            order: section.order,
            visible: true,
            media: section.media,
          },
        ];
      if (section.key === 'note' && path === '/stories')
        return [
          {
            key: section.key,
            type: section.type,
            order: section.order,
            visible: true,
            heading: section.heading,
          },
        ];
      return [];
    });
    const media = new Set(
      sections.flatMap((section) => section.media?.map(({ id }) => id) ?? []),
    );
    return {
      id: entry.id,
      path: entry.path,
      slug: entry.slug,
      kind: entry.kind,
      body: {
        title: entry.body.heading ?? entry.body.title,
        description: entry.body.description,
        presentation: entry.body.presentation,
        sections,
      },
      assets: entry.assets.filter(
        ({ id, source }) => source !== 'placement' && media.has(id),
      ),
    };
  };
  const linked = new Set(
    [page, content.entries.navigation, content.entries.footer].flatMap(
      (entry) =>
        entry?.body.sections.flatMap((section) => section.contentIds ?? []) ??
        [],
    ),
  );
  const discovered = Object.values(content.records ?? content.pages).filter(
    (entry) => {
      if (!entry.id) return false;
      if (linked.has(entry.id)) return true;
      if (path === '/work' || path === '/stories')
        return entry.kind === 'category';
      return (
        path.startsWith('/work/category/') &&
        entry.kind === 'gallery' &&
        entry.body.presentation?.category === page?.slug
      );
    },
  );
  return {
    release: content.release,
    identity: content.identity,
    entries: {
      navigation: content.entries.navigation,
      footer: content.entries.footer,
    },
    ...(page && { pages: { [path]: page } }),
    ...(discovered.length && {
      cards: Object.fromEntries(
        discovered.map((entry) => [entry.id, pick(entry)]),
      ),
    }),
  };
}
