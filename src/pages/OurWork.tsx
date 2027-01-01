import { lazy, Suspense, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import ServiceLinks from '../components/ServiceLinks';
import StoryCard from '../components/gallery/StoryCard';
import { collectionPhotoId, storyCoverId } from '../data/photoPlacements';
import Photo from '../cms/PlacementPhoto';
import { photoAt, selected, toStory } from '../cms/catalogue';
import { links, section, useSiteContent } from '../cms/content';
import { categories, findCategory, stories } from '../data/portfolio';
import NotFound from './NotFound';
const PhotoViewer = lazy(() => import('../components/gallery/PhotoViewer'));

export default function OurWork({
  editorial = false,
}: {
  editorial?: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const { content } = useSiteContent();
  const entry = content?.pages?.[pathname.replace(/\/+$/, '')];
  const isCollection = pathname.startsWith('/work/');
  const [open, setOpen] = useState<number>();
  const collectionEntries = selected(content, entry, 'collections', 'category');
  const collectionChoices =
    collectionEntries?.map((item) => ({
      id: item.slug!,
      label: item.body.heading ?? item.body.title,
      entry: item,
    })) ??
    categories.map((item) => ({
      id: item.toLowerCase(),
      label: item,
      entry: undefined,
    }));
  const active = isCollection
    ? (entry?.body.presentation?.category ?? entry?.slug)
    : params.get('category')?.toLowerCase();
  const current = collectionChoices.find(({ id }) => id === active);
  const selectedRows = selected(content, entry, 'stories', 'story');
  const roster =
    selectedRows?.map((row) => ({ story: toStory(row), row })) ??
    stories.map((story) => ({ story, row: undefined }));
  const visible =
    active && !isCollection
      ? roster.filter(({ story }) => story.category.toLowerCase() === active)
      : roster;
  const items = visible.map(({ story, row }) => ({
    id: storyCoverId(story.slug),
    title: story.cardTitle ?? story.title,
    entry: row,
    references: photoAt(row, 'cover') ?? photoAt(row, 'hero'),
  }));
  const published = entry?.body.layoutVersion === 1;
  const hero = section(entry, 'hero');
  const gallery = section(entry, 'gallery');
  const imageItems =
    gallery?.media?.map((reference) => ({
      id: reference.id,
      title: reference.caption ?? reference.alt,
      entry,
      references: [reference],
    })) ?? [];
  const viewer = [...items, ...imageItems];
  const collectionGalleries = selected(content, entry, 'galleries', 'gallery');
  const description =
    current?.entry?.body.description ??
    entry?.body.description ??
    (editorial
      ? 'Look closer at the light and framing in each story, with ideas for planning your own photographs.'
      : 'Browse the photography portfolio by wedding, portrait or travel collection.');

  if (isCollection && !entry) return <NotFound />;
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={
        'portfolio-page flex-1' + (editorial ? ' editorial-story-index' : '')
      }
    >
      <header className="work-masthead">
        <div className="work-masthead-image">
          <Photo
            id={collectionPhotoId(findCategory(active ?? null) ?? 'Wedding')}
            entry={current?.entry ?? entry}
            references={
              photoAt(current?.entry, 'hero') ?? photoAt(entry, 'hero')
            }
            editor={false}
            decorative
            priority
            responsiveHero
            sizes="100vw"
          />
        </div>
        <div className="work-masthead-shade" aria-hidden="true" />
        <div className="page-shell">
          <p className="kicker">
            {hero?.eyebrow ??
              (editorial ? 'Behind the photographs' : 'The collected stories')}
          </p>
          <h1 className="editorial-title">
            {published ? (
              <>
                {entry.body.heading}
                {hero?.accent && (
                  <>
                    {' '}
                    <em>{hero.accent}</em>
                  </>
                )}
              </>
            ) : editorial ? (
              <>
                Photo <em>Stories</em>
              </>
            ) : (
              <>
                Our <em>Work</em>
              </>
            )}
          </h1>
          {description && <p>{description}</p>}
        </div>
      </header>
      <div className="page-shell">
        {!isCollection && (
          <div
            className="work-filters"
            role="group"
            aria-label="Filter shoots by category"
          >
            {[{ id: '', label: 'All' }, ...collectionChoices].map(
              ({ id, label }) => (
                <button
                  key={id || 'all'}
                  type="button"
                  aria-pressed={id === (active ?? '')}
                  onClick={() => {
                    setOpen(undefined);
                    setParams(id ? { category: id } : {}, {
                      preventScrollReset: true,
                    });
                  }}
                >
                  {label}
                </button>
              ),
            )}
            <span className="work-count" aria-live="polite">
              {visible.length} stories
            </span>
          </div>
        )}
        <div className="work-masonry" key={active ?? 'all'}>
          {visible.map(({ story, row }, index) => (
            <StoryCard
              key={story.slug}
              story={story}
              entry={row}
              editorial={editorial}
              frame={story.frame}
              onView={() => setOpen(index)}
            />
          ))}
          {imageItems.map((item, index) => (
            <figure className="story-card" key={item.id + ':' + index}>
              <Photo
                id={item.id}
                entry={entry}
                references={item.references}
                sizes="(max-width: 1050px) 45vw, 30vw"
                viewer={{
                  title: item.title,
                  onOpen: () => setOpen(items.length + index),
                }}
              />
              {item.references[0].caption && (
                <figcaption>{item.references[0].caption}</figcaption>
              )}
            </figure>
          ))}
        </div>
        {!!collectionGalleries?.length && (
          <nav aria-label="Galleries" className="service-links">
            {collectionGalleries.map((item) => (
              <Link className="editorial-link" key={item.id} to={item.path!}>
                {item.body.heading ?? item.body.title}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <ServiceLinks
        entries={
          section(entry, 'services')
            ? links(section(entry, 'services'))
            : undefined
        }
      />
      {open !== undefined && viewer[open] && (
        <Suspense fallback={null}>
          <PhotoViewer
            key={active ?? 'all'}
            items={viewer}
            start={open}
            onClose={() => setOpen(undefined)}
          />
        </Suspense>
      )}
    </main>
  );
}
