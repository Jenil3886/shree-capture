import { createContext, useContext, type ReactNode } from 'react';
import { photoPlacements } from '../data/photoPlacements';

import type { Content, Entry, Kind, Media, Section } from './model';
export type * from './model';

const Cms = createContext<{ content?: Content; preview: boolean }>({
  preview: false,
});

export function CmsProvider({
  content,
  preview = false,
  children,
}: {
  content?: Content;
  preview?: boolean;
  children: ReactNode;
}) {
  return <Cms.Provider value={{ content, preview }}>{children}</Cms.Provider>;
}

export const useSiteContent = () => useContext(Cms);
export function useEntry(kind: Kind) {
  const { content } = useSiteContent();
  return (
    content?.entries[kind] ??
    Object.values(content?.pages ?? {}).find((page) => page.kind === kind)
  );
}
export const section = (entry: Entry | undefined, key: string) =>
  entry?.body.sections.find((item) => item.key === key && item.visible);
export const links = (item: Section | undefined) =>
  (item?.links ?? []).filter((link) => !link.hidden);
export const firstLink = (item: Section | undefined) => links(item)[0];
export const kindFor = (path: string) =>
  (
    ({ '/': 'home', '/about': 'about', '/enquiry': 'enquiry' }) as Record<
      string,
      Kind | undefined
    >
  )[path];
export const assetFor = (entry: Entry | undefined, reference: Media) =>
  entry?.assets.find(
    (asset) => asset.id === reference.id && asset.source === reference.source,
  );

export function imageFor(entry: Entry | undefined, media: Media) {
  const asset = assetFor(entry, media);
  return (
    asset ??
    (media.source === 'placement' && photoPlacements[media.id]
      ? {
          id: media.id,
          source: media.source,
          url: photoPlacements[media.id].src,
        }
      : undefined)
  );
}

export function identityText(
  text: string,
  name = 'Shree Capture',
  year = 2026,
) {
  return text
    .replaceAll('{businessName}', name)
    .replaceAll('{foundingYear}', String(year));
}

export function seoFor(content: Content | undefined, path: string) {
  const kind = kindFor(path);
  const entry =
    content?.pages?.[path] ?? (kind ? content?.entries[kind] : undefined);
  const seo = entry?.body.seo;
  if (!seo) return;
  const reference =
    seo.image ??
    (entry?.kind === 'story' || entry?.kind === 'service'
      ? section(entry, 'hero')?.media?.find(
          ({ slot }) => !slot || slot === 'desktop-hero',
        )
      : undefined);
  const asset = reference && imageFor(entry, reference);
  const variant =
    asset &&
    asset.variants
      ?.filter(({ format }) => format === 'webp')
      .sort((a, b) => Math.abs(a.width - 1200) - Math.abs(b.width - 1200))[0];
  return {
    ...seo,
    image:
      asset && reference
        ? {
            src: variant?.url ?? asset.url,
            alt: reference.alt,
            width: variant?.width,
            height: variant?.height,
          }
        : undefined,
  };
}
