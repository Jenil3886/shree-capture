import { useBusinessContact } from './enquiry/businessContact';
import { lazy, Suspense, useState } from 'react';
import { photoAlt, photoPlacements } from '../data/photoPlacements';
import {
  bundledDimensions,
  bundledPhotoVariants,
  heroAvifSet,
} from '../data/photoVariants';
import { useStudio } from './studio/studioContext';
const PhotoEditor = lazy(() => import('./studio/PhotoEditor'));

type ViewerTrigger = { title: string; onOpen: () => void };

function PhotoImage({
  photo,
  fallback,
  hero,
  responsiveHero,
  className,
  sizes,
  viewer,
}: {
  photo: {
    src: string;
    alt: string;
    crop: string;
    width?: number;
    height?: number;
    variants?: { src: string; width: number }[];
  };
  fallback: string;
  hero: boolean;
  responsiveHero: boolean;
  className: string;
  sizes?: string;
  viewer?: ViewerTrigger;
}) {
  const { contact } = useBusinessContact();
  const variants = photo.variants?.length
    ? photo.variants
    : bundledPhotoVariants(photo.src);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [useFallback, setUseFallback] = useState(false);
  const [attempt, setAttempt] = useState(0);
  function failed() {
    if (!useFallback && (photo.src !== fallback || variants?.length)) {
      setUseFallback(true);
      setStatus('loading');
    } else setStatus('error');
  }
  const dimensions =
    bundledDimensions(useFallback ? fallback : photo.src) ?? photo;
  const responsiveSizes =
    !hero && bundledDimensions(photo.src) && sizes ? `auto, ${sizes}` : sizes;
  const avif =
    responsiveHero && !useFallback ? heroAvifSet(photo.src) : undefined;
  const fallbackImage = (
    <img
      key={`${attempt}-${useFallback}`}
      src={useFallback ? fallback : photo.src}
      alt={photo.alt}
      width={dimensions.width}
      height={dimensions.height}
      srcSet={
        useFallback
          ? undefined
          : variants
              ?.map((variant) => `${variant.src} ${variant.width}w`)
              .join(', ')
      }
      sizes={variants && !useFallback ? responsiveSizes : undefined}
      loading={hero ? 'eager' : 'lazy'}
      fetchPriority={hero ? 'high' : viewer ? 'low' : 'auto'}
      decoding="async"
      onLoad={attempt > 0 ? () => setStatus('ready') : undefined}
      onError={failed}
      style={{ objectPosition: photo.crop }}
      className={`portfolio-image h-full w-full object-cover ${status === 'error' ? 'opacity-0' : 'opacity-100'} ${className}`}
    />
  );
  const image = avif ? (
    <picture className="block h-full w-full">
      <source type="image/avif" srcSet={avif} sizes={sizes} />
      {fallbackImage}
    </picture>
  ) : (
    fallbackImage
  );
  return (
    <>
      {viewer ? (
        <button
          type="button"
          className="photo-trigger"
          aria-label={`View photograph: ${viewer.title}`}
          aria-haspopup="dialog"
          disabled={status === 'error'}
          onClick={viewer.onOpen}
        >
          {image}
        </button>
      ) : (
        image
      )}
      {status === 'loading' && attempt > 0 && (
        <div
          className={hero ? 'hero-photo-loading' : 'photo-placeholder'}
          role="status"
        >
          {hero ? (
            <>
              <span className="hero-loading-dot" aria-hidden="true" />
              <span>Loading photograph</span>
            </>
          ) : (
            <>
              <img
                src={contact?.icon ?? '/brand/emblem.webp'}
                width="48"
                height="40"
                alt=""
                className="loading-emblem"
              />
              <span className="sr-only">Loading photograph</span>
            </>
          )}
        </div>
      )}
      {status === 'error' && (
        <div
          className={
            hero
              ? 'hero-photo-loading'
              : 'photo-placeholder gap-3 px-4 text-center text-xs text-on-muted'
          }
        >
          <span>Photograph unavailable</span>
          <button
            type="button"
            className="underline decoration-gold underline-offset-4"
            onClick={() => {
              setUseFallback(false);
              setStatus('loading');
              setAttempt((value) => value + 1);
            }}
          >
            Retry photograph
          </button>
        </div>
      )}
    </>
  );
}

export default function Photo({
  id,
  className = '',
  editor = true,
  sizes,
  priority = false,
  responsiveHero = false,
  decorative = false,
  viewer,
  altText,
  bundledOnly = false,
}: {
  id: string;
  className?: string;
  editor?: boolean;
  priority?: boolean;
  responsiveHero?: boolean;
  decorative?: boolean;
  sizes?: string;
  viewer?: ViewerTrigger;
  altText?: string;
  bundledOnly?: boolean;
}) {
  const { photos, editing, editingRequested, sessionKey } = useStudio();
  const [openFor, setOpenFor] = useState('');
  const placement = photoPlacements[id];
  const saved = bundledOnly ? undefined : photos[id];
  const photo = saved && saved.revision > 0 ? saved : placement;

  return (
    <div
      data-custom-crop={saved && saved.revision > 0 ? 'true' : undefined}
      className="photo-frame relative h-full w-full overflow-hidden bg-surface-image"
    >
      <PhotoImage
        key={photo.src}
        photo={{
          ...photo,
          alt: decorative ? '' : (altText ?? photoAlt(placement, saved)),
        }}
        fallback={placement.src}
        hero={priority}
        responsiveHero={responsiveHero && priority && photo === placement}
        className={className}
        sizes={
          sizes ??
          (photo === placement ? placement.bundledSizes : undefined) ??
          placement.sizes
        }
        viewer={viewer}
      />
      {editing && editor && saved && (
        <button
          type="button"
          onClick={() => setOpenFor(sessionKey)}
          className="absolute bottom-2 right-2 z-10 rounded-sm bg-espresso px-3 py-2 text-xs font-medium text-ivory hover:bg-espresso-hover"
        >
          Replace photo
        </button>
      )}
      {openFor &&
        openFor === sessionKey &&
        editingRequested &&
        editor &&
        saved && (
          <Suspense fallback={null}>
            <PhotoEditor
              placement={placement}
              current={saved}
              active={editing}
              onClose={() => setOpenFor('')}
            />
          </Suspense>
        )}
    </div>
  );
}
