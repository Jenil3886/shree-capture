import { photoAt, selected, toStory } from '../cms/catalogue';
import ServiceLinks from '../components/ServiceLinks';
import { HomeAboutEditorial } from '../components/AboutEditorial';
import { getAboutStory } from '../data/aboutStory';
import { Link } from 'react-router-dom';
import Photo from '../cms/PlacementPhoto';
import {
  firstLink,
  identityText,
  links,
  section,
  useEntry,
  useSiteContent,
  type Section,
} from '../cms/content';
import { useBusinessContact } from '../components/enquiry/businessContact';
import { collectionPhotoId, storyCoverId } from '../data/photoPlacements';
import { stories } from '../data/portfolio';

const openingStories = [
  stories[1],
  stories[0],
  stories[2],
  stories[3],
  stories[4],
  stories[5],
];
const openingSizes = [
  '(max-width: 767px) 50vw, 33vw',
  '(max-width: 767px) 25vw, 17vw',
  '(max-width: 767px) 25vw, 33vw',
  '(max-width: 767px) 50vw, 17vw',
  '(max-width: 767px) 50vw, 17vw',
  '(max-width: 767px) 50vw, 33vw',
];
const featuredStories = [stories[1], stories[3], stories[2]];
const moments = [
  stories[6],
  stories[7],
  stories[4],
  stories[0],
  stories[2],
  stories[3],
  stories[5],
  stories[1],
].filter(Boolean);

export default function Home() {
  const { visible: showAboutStory } = getAboutStory();
  const entry = useEntry('home');
  const exact = entry?.body.layoutVersion === 1;
  const { content } = useSiteContent();
  const { contact } = useBusinessContact();
  const hero = section(entry, 'hero');
  const collections = section(entry, 'collections');
  const services = section(entry, 'services');
  const introduction = section(entry, 'introduction');
  const featured = section(entry, 'featured');
  const favourites = section(entry, 'moments');
  const closing = section(entry, 'closing');
  const heading = entry?.body.heading;
  const heroLink = firstLink(hero);
  const introLink = firstLink(introduction);
  const storiesLink = firstLink(featured);
  const closingLink = firstLink(closing);
  const media = (item: Section | undefined, slot: string) =>
    item?.media?.filter(({ target }) => target === slot);
  const identify = (text: string) =>
    identityText(
      text,
      contact?.name ?? content?.identity?.name,
      contact?.foundingYear ?? content?.identity?.foundingYear,
    );
  const featuredRows = selected(content, entry, 'featured', 'story');
  const momentRows = selected(content, entry, 'moments', 'story');
  const categoryRows = selected(content, entry, 'collections', 'category');
  const serviceRows = selected(content, entry, 'services', 'service');
  const storyRows =
    featuredRows?.map((row) => ({ story: toStory(row), row })) ??
    featuredStories.map((story) => ({ story, row: undefined }));
  const favouriteRows =
    momentRows?.map((row) => ({ story: toStory(row), row })) ??
    moments.map((story) => ({ story, row: undefined }));
  const collectionRows =
    categoryRows?.map((row) => ({
      row,
      key: row.slug!,
      label: row.body.heading ?? row.body.title,
    })) ??
    (['Wedding', 'Portrait', 'Travel'] as const).map((label) => ({
      row: undefined,
      key: label.toLowerCase(),
      label,
    }));
  const featuredServices = serviceRows?.map((row) => ({
    to: row.path!,
    label: row.body.presentation?.label ?? row.body.heading ?? row.body.title,
  }));
  const ordered = [
    <section
      key="hero"
      className="mosaic-opening"
      aria-labelledby="home-heading"
    >
      <div className="opening-mosaic" aria-hidden="true">
        {openingStories.map((story, index) => (
          <div
            className={`opening-frame opening-frame-${index + 1}`}
            key={story.slug}
          >
            <Photo
              entry={entry}
              references={media(hero, story.slug)}
              id={storyCoverId(story.slug)}
              editor={false}
              priority={index === 0}
              decorative
              sizes={openingSizes[index]}
            />
          </div>
        ))}
      </div>
      <div className="opening-wash" />
      <div className="opening-welcome">
        <p>
          {hero?.eyebrow ?? 'Photography & cinematography · Surat, Gujarat'}
        </p>
        <h1 id="home-heading">
          {heading && heading !== 'Shree Capture' ? (
            heading
          ) : (
            <>
              Shree <em>Capture</em>
              <span className="sr-only">
                {' '}
                Photography and Cinematography in Surat
              </span>
            </>
          )}
        </h1>
        {(!exact || hero?.subheading) && (
          <span>{hero?.subheading ?? 'Photographs, felt for a lifetime'}</span>
        )}
        {(!exact || heroLink) && (
          <Link to={heroLink?.to ?? '/work'}>
            {heroLink?.label ?? 'Enter the collection'}{' '}
            <span aria-hidden="true">↗</span>
          </Link>
        )}
      </div>
      {(!exact || introduction) && (
        <a className="opening-index" href="#about">
          Scroll to explore <span aria-hidden="true">↓</span>
        </a>
      )}
    </section>,

    (!exact || collections) && collectionRows.length > 0 && (
      <section
        key="collections"
        className="home-collections"
        aria-labelledby="collections-heading"
      >
        <div className="collections-heading">
          <p className="editorial-overline">
            {collections?.eyebrow ?? 'Three ways of seeing'}
          </p>
          <h2 id="collections-heading">
            {collections?.heading ?? 'Each day has its own'}{' '}
            <em>{collections?.accent ?? 'feeling.'}</em>
          </h2>
        </div>
        <div className="collection-ribbon">
          {collectionRows.map(({ row, key, label }, index) => (
            <Link
              to={
                row?.body.presentation?.standalone
                  ? row.path!
                  : '/work?category=' + key
              }
              className={`collection-item collection-item-${index + 1}`}
              key={key}
            >
              <Photo
                entry={media(collections, key)?.length ? entry : row}
                references={
                  media(collections, key)?.length
                    ? media(collections, key)
                    : photoAt(row, 'hero')
                }
                id={collectionPhotoId(
                  label as Parameters<typeof collectionPhotoId>[0],
                )}
                editor={false}
                sizes="(max-width: 767px) 80vw, 34vw"
              />
              <span className="collection-name">
                {links(collections).find(
                  ({ to }) => to === '/work?category=' + key,
                )?.label ?? label}
              </span>
              <span className="collection-number">
                {String(index + 1).padStart(2, '0')}
              </span>
            </Link>
          ))}
        </div>
      </section>
    ),

    (!exact || services) && (
      <ServiceLinks
        key="services"
        entries={
          featuredServices
            ? [...featuredServices, ...links(services)]
            : exact
              ? links(services)
              : undefined
        }
      />
    ),
    (!exact || introduction) &&
      (showAboutStory && !entry ? (
        <HomeAboutEditorial key="introduction" />
      ) : (
        <section key="introduction" className="home-introduction" id="about">
          <figure className="introduction-image">
            <Photo
              entry={entry}
              references={media(introduction, 'lead')}
              id="home:hero"
              editor={false}
              sizes="(max-width: 767px) 90vw, 35vw"
            />
            {(!exact ||
              introduction?.media?.find(({ target }) => target === 'lead')
                ?.caption) && (
              <figcaption>
                {introduction?.media?.find(({ target }) => target === 'lead')
                  ?.caption ?? 'A quiet moment before the day begins'}
              </figcaption>
            )}
          </figure>
          <div className="introduction-copy">
            <p className="editorial-overline">
              {introduction?.eyebrow ?? 'The way we see it'}
            </p>
            <h2>
              {introduction?.heading ?? 'Let the day unfold.'}
              <br />
              {introduction?.subheading ?? 'We’ll keep what'}{' '}
              <em>{introduction?.accent ?? 'matters.'}</em>
            </h2>
            <p>
              {identify(
                introduction?.supporting ??
                  'We’re three brothers behind {businessName}, a photography and cinematography studio serving Surat, Gujarat. Since {foundingYear}, we’ve photographed weddings, portraits and journeys. The in-between moments often become the ones we return to.',
              )}
            </p>
            {(!exact || introLink) && (
              <Link className="editorial-link" to={introLink?.to ?? '/about'}>
                {introLink?.label ?? 'A little about the studio'}{' '}
                <span aria-hidden="true">↗</span>
              </Link>
            )}
            <span className="signature-word">{identify('{businessName}')}</span>
          </div>
        </section>
      )),

    (!exact || featured) && storyRows.length > 0 && (
      <section key="featured" className="home-stories" id="selected-stories">
        <header className="section-title-row">
          <div>
            <p className="editorial-overline">
              {featured?.eyebrow ?? 'A few stories, kept close'}
            </p>
            <h2>
              {featured?.heading ?? 'Recently'}{' '}
              <em>{featured?.accent ?? 'remembered'}</em>
            </h2>
          </div>
          {(!exact || storiesLink) && (
            <Link className="editorial-link" to={storiesLink?.to ?? '/stories'}>
              {storiesLink?.label ?? 'All stories'}{' '}
              <span aria-hidden="true">↗</span>
            </Link>
          )}
        </header>
        <div className="editorial-projects">
          {storyRows.map(({ story, row }, index) => (
            <article
              className={`editorial-project editorial-project-${index + 1}`}
              key={story.slug}
            >
              <Link
                to={`/story/${story.slug}`}
                aria-label={`Open ${story.title}`}
              >
                <Photo
                  entry={media(featured, story.slug)?.length ? entry : row}
                  references={
                    media(featured, story.slug)?.length
                      ? media(featured, story.slug)
                      : (photoAt(row, 'cover') ?? photoAt(row, 'hero'))
                  }
                  id={storyCoverId(story.slug)}
                  editor={false}
                  sizes="(max-width: 767px) 88vw, 50vw"
                />
              </Link>
              <div className="project-caption">
                <p>
                  {story.category} <span>·</span> {story.location}
                </p>
                <h3>
                  <Link to={`/story/${story.slug}`}>
                    {story.cardTitle ?? story.title}
                  </Link>
                </h3>
              </div>
            </article>
          ))}
        </div>
      </section>
    ),

    (!exact || favourites) && favouriteRows.length > 0 && (
      <section
        key="moments"
        className="favorite-moments"
        aria-labelledby="moments-heading"
      >
        <header>
          <p className="editorial-overline">
            {favourites?.eyebrow ?? 'A living album'}
          </p>
          <h2 id="moments-heading">
            {favourites?.heading ?? 'Our favorite'}{' '}
            <em>{favourites?.accent ?? 'moments'}</em>
          </h2>
          {(!exact || favourites?.supporting) && (
            <p>
              {favourites?.supporting ??
                'Small glimpses from the stories we’ve photographed.'}
            </p>
          )}
        </header>
        <div className="moments-mosaic">
          {favouriteRows.map(({ story, row }, index) => (
            <Link
              to={`/story/${story.slug}`}
              className={`moment moment-${index + 1}`}
              aria-label={`View ${story.title}`}
              key={`${story.slug}-${index}`}
            >
              <Photo
                entry={media(favourites, story.slug)?.length ? entry : row}
                references={
                  media(favourites, story.slug)?.length
                    ? media(favourites, story.slug)
                    : (photoAt(row, 'cover') ?? photoAt(row, 'hero'))
                }
                id={storyCoverId(story.slug)}
                editor={false}
                sizes="(max-width: 767px) 50vw, 25vw"
              />
            </Link>
          ))}
        </div>
      </section>
    ),

    (!exact || closing) && (
      <section key="closing" className="home-closing">
        <p className="editorial-overline">
          {closing?.eyebrow ?? 'When you’re ready'}
        </p>
        <h2>
          {closing?.heading ?? 'Tell us about the day'}
          <br />
          {closing?.subheading ?? 'you’re'}{' '}
          <em>{closing?.accent ?? 'dreaming of.'}</em>
        </h2>
        {(!exact || closingLink) && (
          <Link className="editorial-link" to={closingLink?.to ?? '/enquiry'}>
            {closingLink?.label ?? 'Begin a conversation'}{' '}
            <span aria-hidden="true">↗</span>
          </Link>
        )}
      </section>
    ),
  ];
  const order = (key: string | null) =>
    key === 'hero' ? -1 : (section(entry, key ?? '')?.order ?? 100);
  return (
    <main id="main-content" tabIndex={-1} className="new-home">
      {exact
        ? ordered
            .filter((item) => !!item)
            .sort((a, b) => order(a.key) - order(b.key))
        : ordered}
    </main>
  );
}
