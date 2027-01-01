import { useState } from 'react';
import {
  bundledDimensions,
  bundledPhotoVariants,
  heroAvifSet,
} from '../data/photoVariants';
import {
  assetFor,
  imageFor,
  useSiteContent,
  type Asset,
  type Entry,
  type Media,
} from './content';
import './pictures.css';

const breakpoints = [
  ['mobile-hero', '(max-width: 767px)'],
  ['tablet-hero', '(min-width: 768px) and (max-width: 1023px)'],
] as const;

function rendition(
  entry: Entry,
  media: Media,
  preview: boolean,
): Asset | undefined {
  if (preview && media.source === 'editorial') return assetFor(entry, media);
  return imageFor(entry, media);
}

function variants(asset: Asset, format: 'avif' | 'webp') {
  if (asset.source === 'placement') {
    if (format === 'avif') return heroAvifSet(asset.url);
    return bundledPhotoVariants(asset.url)
      ?.map(({ src, width }) => src + ' ' + width + 'w')
      .join(', ');
  }
  return asset.variants
    ?.filter((item) => item.format === format)
    .map(({ url, width }) => url + ' ' + width + 'w')
    .join(', ');
}

function focus(asset: Asset | undefined) {
  if (!asset?.composition) return '50% 50%';
  const { x, y, width, height, focusX, focusY } = asset.composition;
  const position = (value: number) =>
    Math.min(1, Math.max(0, value)) * 100 + '%';
  return position((focusX - x) / width) + ' ' + position((focusY - y) / height);
}

export default function EditorialPicture({
  entry,
  references,
  sizes,
  priority = false,
  className = '',
  viewing = false,
  onReady,
  onFailure,
}: {
  entry: Entry;
  references: Media[];
  sizes: string;
  priority?: boolean;
  className?: string;
  viewing?: boolean;
  onReady?: () => void;
  onFailure?: () => void;
}) {
  const { preview } = useSiteContent();
  const [failed, setFailed] = useState('');
  const fallback =
    references.find(({ slot }) => slot === 'desktop-hero') ??
    references.find(
      ({ slot }) => slot !== 'mobile-hero' && slot !== 'tablet-hero',
    ) ??
    references[0];
  if (!fallback) return null;
  const lead = rendition(entry, fallback, preview);
  const alternates = breakpoints.flatMap(([slot, query]) => {
    const ref = references.find((item) => item.slot === slot);
    const asset = ref && rendition(entry, ref, preview);
    return asset ? [{ slot, query, asset }] : [];
  });
  const key = [lead?.url, ...alternates.map(({ asset }) => asset.url)].join(
    '|',
  );
  if (!lead || failed === key)
    return (
      <span
        className="cms-image-unavailable"
        role={fallback.decorative ? undefined : 'img'}
        aria-label={fallback.decorative ? undefined : 'Photograph unavailable'}
        aria-hidden={fallback.decorative || undefined}
      />
    );
  const sizesFor = (asset: Asset) =>
    asset.variants?.filter((item) => item.format === 'webp').at(-1) ??
    bundledDimensions(asset.url);
  const dimensions = sizesFor(lead);
  const sources = [
    ...alternates,
    {
      slot: 'desktop-hero',
      query: alternates.length
        ? [
            alternates.some(({ slot }) => slot === 'mobile-hero') &&
              '(min-width: 768px)',
            alternates.some(({ slot }) => slot === 'tablet-hero') &&
              (alternates.some(({ slot }) => slot === 'mobile-hero')
                ? '(min-width: 1024px)'
                : '(max-width: 767px), (min-width: 1024px)'),
          ]
            .filter((query): query is string => Boolean(query))
            .at(-1)
        : undefined,
      asset: lead,
    },
  ];
  return (
    <picture
      className={'cms-picture ' + className}
      style={
        {
          '--cms-focus': focus(lead),
          '--cms-focus-mobile': focus(
            alternates.find(({ slot }) => slot === 'mobile-hero')?.asset ??
              lead,
          ),
          '--cms-focus-tablet': focus(
            alternates.find(({ slot }) => slot === 'tablet-hero')?.asset ??
              lead,
          ),
        } as React.CSSProperties
      }
    >
      {sources
        .filter(({ slot }) => !viewing || slot === 'desktop-hero')
        .flatMap(({ slot, query, asset }) => {
          const avif = variants(asset, 'avif');
          const webp = variants(asset, 'webp');
          const dims = sizesFor(asset);
          return [
            avif && (
              <source
                key={slot + 'avif'}
                data-cms-lead={priority ? 'true' : undefined}
                type="image/avif"
                media={query}
                srcSet={avif}
                sizes={sizes}
                width={dims?.width}
                height={dims?.height}
              />
            ),
            (query || !avif) && webp && (
              <source
                key={slot + 'webp'}
                data-cms-lead={priority && !avif ? 'true' : undefined}
                type="image/webp"
                media={query}
                srcSet={webp}
                sizes={sizes}
                width={dims?.width}
                height={dims?.height}
              />
            ),
            query && !webp && (
              <source
                key={slot + 'fallback'}
                media={query}
                srcSet={asset.url}
                width={dims?.width}
                height={dims?.height}
              />
            ),
          ];
        })}
      <img
        ref={(element) => {
          // The prerendered request can fail before React attaches onError.
          if (element)
            queueMicrotask(() => {
              if (
                element.isConnected &&
                element.currentSrc &&
                element.complete &&
                !element.naturalWidth
              )
                setFailed(key);
            });
        }}
        src={lead.url}
        srcSet={variants(lead, 'webp')}
        sizes={sizes}
        width={dimensions?.width}
        height={dimensions?.height}
        className={
          viewing
            ? 'viewer-editorial-image'
            : 'portfolio-image h-full w-full object-cover'
        }
        alt={fallback.decorative ? '' : fallback.alt}
        loading={priority || viewing ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        onLoad={onReady}
        onError={() => {
          setFailed(key);
          onFailure?.();
        }}
      />
    </picture>
  );
}
