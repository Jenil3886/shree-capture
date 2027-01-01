import { services } from '../data/services';
import { lazy, Suspense, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Photo from '../cms/PlacementPhoto';
import { photoAt, selected, toStory } from '../cms/catalogue';
import { firstLink, section, useSiteContent, type Entry } from '../cms/content';
import StoryGallery from '../components/story/StoryGallery';
import { galleryPhotoId, storyCoverId } from '../data/photoPlacements';
import { stories, type Story } from '../data/portfolio';
import NotFound from './NotFound';
const PhotoViewer = lazy(() => import('../components/gallery/PhotoViewer'));

export default function PhotoStory() {
  const { slug } = useParams();
  const { content } = useSiteContent();
  const entry = content?.pages?.['/story/' + slug];
  const story = entry
    ? toStory(entry)
    : stories.find((item) => item.slug === slug);
  return story ? (
    <StoryFeature key={story.slug} story={story} entry={entry} />
  ) : (
    <NotFound story />
  );
}

function StoryFeature({ story, entry }: { story: Story; entry?: Entry }) {
  const { content } = useSiteContent();
  const [open, setOpen] = useState<number>();
  const title = entry ? story.title : (story.cardTitle ?? story.title);
  const lead = story.gallery[0];
  const hero = photoAt(entry, 'hero');
  const cover = {
    id: lead ? galleryPhotoId(story.slug, lead.id) : storyCoverId(story.slug),
    title,
    entry,
    references: hero,
  };
  const authored = photoAt(entry, 'gallery');
  const frames = entry
    ? (authored ?? []).map((photo, index) => {
        const prior = story.gallery.find(
          (item) => galleryPhotoId(story.slug, item.id) === photo.id,
        );
        return {
          ...prior,
          id: photo.id + '-' + index,
          title: photo.caption ?? title,
          caption: photo.caption,
          entry,
          references: [photo],
        };
      })
    : (lead ? story.gallery.slice(1) : []).map((photo) => ({
        ...photo,
        id: galleryPhotoId(story.slug, photo.id),
        title: photo.caption ?? title,
      }));
  const service = services.find((item) => item.category === story.category);
  const index = stories.indexOf(story);
  const previous = stories[(index - 1 + stories.length) % stories.length];
  const next = stories[(index + 1) % stories.length];
  const work = `/work?category=${story.category.toLowerCase()}`;
  const related = selected(content, entry, 'related', 'story');
  const neighbors = related
    ? related.map((row) => ({ story: toStory(row), row }))
    : [previous, next].map((story) => ({ story, row: undefined }));
  const enquiryCopy = section(entry, 'enquiry');
  const enquiryLink = firstLink(enquiryCopy);
  const enquiry = `/enquiry?${new URLSearchParams({ category: story.category, story: story.title })}`;

  return (
    <main id="main-content" tabIndex={-1} className="story-page flex-1">
      <header
        className={`feature-opening ${story.frame === 'portrait' ? 'feature-portrait' : ''}`}
      >
        <div className="feature-image">
          <Photo
            id={cover.id}
            entry={entry}
            references={hero}
            sizes="(max-width: 767px) 100vw, 75vw"
            priority
            responsiveHero
            viewer={{ title, onOpen: () => setOpen(0) }}
          />
        </div>
        <div className="feature-heading">
          <Link className="text-action" to={work}>
            ← Back to Our Work
          </Link>
          <p className="kicker">
            {[
              story.category,
              story.location,
              entry?.body.presentation?.occasion,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <h1 className="editorial-title">{title}</h1>
          <p>{story.description}</p>
          {(entry ? hero?.[0]?.caption : lead?.caption) && (
            <p className="feature-caption">
              {entry ? hero?.[0]?.caption : lead?.caption}
            </p>
          )}
        </div>
      </header>
      {frames.length > 0 && (
        <StoryGallery
          frames={frames}
          onView={(photoIndex) => setOpen(photoIndex + 1)}
        />
      )}
      {(!entry || section(entry, 'note')) && (
        <section className="story-note">
          <h2>{story.note.heading}</h2>
          <p>{story.note.text}</p>
          {!entry && story.slug === 'afternoon-colonnade-portraits' && (
            <p>
              <Link className="editorial-link" to="/story/outdoor-portraits">
                See the full portrait sequence ↗
              </Link>
            </p>
          )}
          {section(entry, 'note')?.links?.map((link) => (
            <p key={link.to}>
              <Link className="editorial-link" to={link.to}>
                {link.label} ↗
              </Link>
            </p>
          ))}
          {!entry && (
            <Link className="editorial-link" to={service?.path ?? work}>
              {service
                ? service.label + ' in Surat'
                : 'Explore travel photography'}{' '}
              ↗
            </Link>
          )}
        </section>
      )}
      {(!entry || enquiryCopy) && (
        <section className="story-inquiry page-shell">
          <div>
            <h2 className="editorial-title">
              {enquiryCopy?.heading ?? 'Let’s make something'}{' '}
              <em>{enquiryCopy?.accent ?? 'meaningful.'}</em>
            </h2>
            <p>
              {enquiryCopy?.supporting ??
                'Tell us about the shoot you have in mind.'}
            </p>
          </div>
          <Link className="primary-action" to={enquiryLink?.to ?? enquiry}>
            {enquiryLink?.label ?? 'Enquire about this story'}{' '}
            <span aria-hidden="true">↗</span>
          </Link>
        </section>
      )}
      {!!neighbors.length && (
        <nav className="story-pagination page-shell" aria-label="More stories">
          {neighbors.map(({ story: item, row }, position) => (
            <Link key={item.slug} to={`/story/${item.slug}`}>
              <div className="story-neighbor-photo">
                <Photo
                  id={storyCoverId(item.slug)}
                  entry={row}
                  references={photoAt(row, 'cover') ?? photoAt(row, 'hero')}
                  editor={false}
                  decorative
                  sizes="(max-width: 767px) 45vw, 28vw"
                />
              </div>
              <span className="kicker">
                {position ? 'Next story →' : '← Previous story'}
              </span>
              <strong>{item.cardTitle ?? item.title}</strong>
            </Link>
          ))}
        </nav>
      )}
      {open !== undefined && (
        <Suspense fallback={null}>
          <PhotoViewer
            items={[cover, ...frames]}
            start={open}
            onClose={() => setOpen(undefined)}
          />
        </Suspense>
      )}
    </main>
  );
}
