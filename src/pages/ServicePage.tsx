import { Link, useLocation } from 'react-router-dom';
import Photo from '../cms/PlacementPhoto';
import { photoAt, selected } from '../cms/catalogue';
import { firstLink, links, section, useSiteContent } from '../cms/content';
import { copy } from '../data/serviceCopy';
import NotFound from './NotFound';
import { storyCoverId } from '../data/photoPlacements';
import { stories } from '../data/portfolio';
import { services, type Service } from '../data/services';

export default function ServicePage({ service }: { service?: Service }) {
  const { pathname } = useLocation();
  const { content: site } = useSiteContent();
  const entry = site?.pages?.[pathname.replace(/\/+$/, '')];
  if (!service && !entry) return <NotFound />;
  const category = service?.category ?? 'Portrait';
  const label = entry?.body.heading ?? service?.label;
  const featured = service?.featured ?? '';
  const content = copy[category];
  const hero = section(entry, 'hero');
  const plan = section(entry, 'planning');
  const detail = section(entry, 'details');
  const lead = photoAt(entry, 'hero');
  const leadStory = firstLink(section(entry, 'cover-link'));
  const primary = firstLink(hero);
  const otherLinks = section(entry, 'related');
  const relatedStories = selected(site, entry, 'related', 'story');
  const relatedServices = selected(site, entry, 'related', 'service');
  const gallery = section(entry, 'gallery');

  const related = stories.filter(
    (item) => item.category === category && item.slug !== featured,
  );
  const other = services.find((item) => item.category !== category)!;
  const enquiry = '/enquiry?category=' + category;
  return (
    <main id="main-content" tabIndex={-1} className="service-page">
      <header className="page-shell service-lead">
        <div>
          <p className="editorial-overline">
            {hero?.eyebrow ?? 'Shree Capture · Gujarat'}
          </p>
          <h1 className="editorial-title">
            {label}
            {(!entry || hero?.accent) && (
              <>
                {' '}
                <em>{hero?.accent ?? 'in Surat'}</em>
              </>
            )}
          </h1>
          <p>{entry?.body.description ?? content.intro}</p>
          {(!entry || primary) && (
            <Link className="primary-action" to={primary?.to ?? enquiry}>
              {primary?.label ?? 'Enquire about ' + (label ?? '').toLowerCase()}
            </Link>
          )}
        </div>
        {(!entry || lead?.length) && (
          <figure>
            {(() => {
              const image = (
                <Photo
                  entry={entry}
                  references={lead}
                  id={storyCoverId(featured)}
                  editor={false}
                  priority
                  sizes="(max-width: 767px) 90vw, 48vw"
                />
              );
              const path =
                leadStory?.to ?? (!entry ? '/story/' + featured : undefined);
              return path ? <Link to={path}>{image}</Link> : image;
            })()}
            {(leadStory || !entry || lead?.[0].caption) && (
              <figcaption>
                {leadStory || !entry ? (
                  <Link
                    className="text-action"
                    to={leadStory?.to ?? '/story/' + featured}
                  >
                    {leadStory?.label ??
                      stories.find((item) => item.slug === featured)
                        ?.title}{' '}
                    ↗
                  </Link>
                ) : (
                  lead?.[0].caption
                )}
              </figcaption>
            )}
          </figure>
        )}
      </header>
      {(!entry || plan || detail) && (
        <section className="about-story service-details">
          <div>
            <p className="editorial-overline">
              {plan?.eyebrow ?? 'Planning your shoot'}
            </p>
            <h2>{plan?.heading ?? content.heading}</h2>
          </div>
          <div>
            {(plan?.paragraphs ?? (entry ? [] : [content.planning])).map(
              (text, index) => (
                <p key={index}>{text}</p>
              ),
            )}
            {(!entry || detail) && <h3>{detail?.heading ?? content.focus}</h3>}
            {(detail?.paragraphs ?? (entry ? [] : [content.detail])).map(
              (text, index) => (
                <p key={index}>{text}</p>
              ),
            )}
            {(entry
              ? entry.body.sections
                  .filter(
                    ({ key, visible }) =>
                      visible && key.startsWith('question-'),
                  )
                  .map((item) => [item.heading, item.paragraphs?.join(' ')])
              : content.questions
            ).map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
            {(entry
              ? links(detail)
              : [{ to: '/packages', label: 'Explore photography packages' }]
            ).map((link) => (
              <Link className="editorial-link" to={link.to} key={link.to}>
                {link.label} ↗
              </Link>
            ))}
          </div>
        </section>
      )}
      {!!gallery?.media?.length && (
        <section
          className="page-shell"
          aria-label={gallery.heading ?? 'Service photography'}
        >
          {gallery.heading && <h2>{gallery.heading}</h2>}
          <div className="work-masonry">
            {gallery.media.map((photo, i) => (
              <figure className="story-card" key={photo.id + i}>
                <Photo
                  id={photo.id}
                  references={[photo]}
                  entry={entry}
                  sizes="(max-width: 767px) 45vw, 30vw"
                />
                {photo.caption && <figcaption>{photo.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}
      {(!entry || otherLinks) && (
        <nav
          className="page-shell service-links"
          aria-label="Related photographs and services"
        >
          {!entry &&
            related.map((item) => (
              <Link
                key={item.slug}
                className="text-action"
                to={'/story/' + item.slug}
              >
                {item.title}
              </Link>
            ))}
          {!entry && (
            <>
              <Link className="text-action" to={other.path}>
                {other.label}
              </Link>
              <Link className="text-action" to={enquiry}>
                Ask about available dates ↗
              </Link>
            </>
          )}
          {[...(relatedStories ?? []), ...(relatedServices ?? [])].map(
            (row) => (
              <Link className="text-action" key={row.id} to={row.path!}>
                {row.body.presentation?.label ?? row.body.heading}
              </Link>
            ),
          )}
          {links(otherLinks).map((link) => (
            <Link className="text-action" key={link.to} to={link.to}>
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </main>
  );
}
