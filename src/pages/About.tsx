import { useBusinessContact } from '../components/enquiry/businessContact';
import { AboutEditorial } from '../components/AboutEditorial';
import { getAboutStory } from '../data/aboutStory';
import { Link } from 'react-router-dom';
import Photo from '../cms/PlacementPhoto';
import {
  firstLink,
  identityText,
  section,
  useEntry,
  useSiteContent,
  type Founder,
} from '../cms/content';
import { studioInstagram } from '../data/contacts';

export default function About() {
  const { contact: business, fallback } = useBusinessContact();
  const { content } = useSiteContent();
  const entry = useEntry('about');
  const exact = entry?.body.layoutVersion === 1;
  const hero = section(entry, 'hero');
  const story = section(entry, 'story');
  const founderSection = section(entry, 'founders');
  const behind = section(entry, 'behind-scenes');
  const contact = section(entry, 'contact');
  const workLink = firstLink(story);
  const contactLink = firstLink(contact);
  const name = business?.name ?? content?.identity?.name;
  const foundingYear =
    business?.foundingYear ?? content?.identity?.foundingYear;
  const identify = (text: string) => identityText(text, name, foundingYear);
  const founders: Founder[] = founderSection?.people ?? [
    { id: 'prince', name: 'Prince', role: 'Cinematography and Editing' },
    { id: 'darshan', name: 'Darshan', role: 'Photography' },
    { id: 'jenil', name: 'Jenil', role: 'Management and Editing' },
  ];
  const instagram =
    business?.version === 2
      ? business.socials?.instagram
      : business && !fallback
        ? studioInstagram.url
        : undefined;
  const { visible } = getAboutStory();
  if (visible && !entry) return <AboutEditorial />;
  return (
    <main id="main-content" tabIndex={-1} className="about-page">
      <section className="about-opening">
        <div className="about-opening-image">
          <Photo
            entry={entry}
            references={hero?.media?.filter(
              ({ target }) => !target || target === 'lead',
            )}
            id="home:hero"
            editor={false}
            priority
            sizes="(max-width: 767px) 100vw, 65vw"
          />
        </div>
        <div className="about-opening-title">
          <p className="editorial-overline">
            {hero?.eyebrow ?? 'A little about us'}
          </p>
          <h1>
            {entry?.body.heading &&
            entry.body.heading !==
              'Three brothers. One vision. Countless stories.' ? (
              entry.body.heading
            ) : (
              <>
                Three brothers. One vision. <em>Countless stories.</em>
              </>
            )}
          </h1>
        </div>
      </section>
      {(!exact || story || founderSection) && (
        <section className="about-story">
          <div>
            <p className="editorial-overline">
              {identify(story?.eyebrow ?? '{businessName}')}
            </p>
            <h2>
              {story?.heading ?? 'People, places, and the moments in between.'}
            </h2>
          </div>
          <div>
            {(
              story?.paragraphs ??
              (!exact
                ? [
                    'We photograph weddings, portraits, and travel. Our approach is to make space for a day to unfold naturally, and to notice the gestures and connections that give each story its own character.',
                    'Three brothers founded {businessName} in {foundingYear} to bring photography and cinematography together. We serve couples and families in Surat, Gujarat. Our wedding stories include celebrations in Surat and Udaipur, and our portrait galleries include sessions in Ahmedabad.',
                  ]
                : [])
            ).map((paragraph, index) => (
              <p key={index}>{identify(paragraph)}</p>
            ))}
            {(!exact || founderSection) && (
              <dl>
                {founders.map((founder, i) => (
                  <div id={founder.id} key={founder.id ?? i}>
                    {founder.image && (
                      <div className="about-founder-photo">
                        <Photo
                          entry={entry}
                          references={[founder.image]}
                          id="home:hero"
                          editor={false}
                          sizes="192px"
                        />
                      </div>
                    )}
                    <dt>{founder.name}</dt>
                    <dd>
                      {founder.role}
                      {founder.experience && <p>{founder.experience}</p>}
                      {founder.biography && <p>{founder.biography}</p>}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {(!exact || workLink) && (
              <Link className="editorial-link" to={workLink?.to ?? '/work'}>
                {workLink?.label ?? 'See the photographs'}{' '}
                <span aria-hidden="true">↗</span>
              </Link>
            )}
            <span className="signature-word">{identify('{businessName}')}</span>
          </div>
        </section>
      )}
      {behind?.media?.length ? (
        <section
          className="about-story"
          aria-label={behind.heading ?? 'Behind the scenes'}
        >
          <h2>{behind.heading ?? 'Behind the scenes'}</h2>
          <div>
            {behind.media.map((image) => (
              <figure key={image.target ?? image.id}>
                <Photo
                  entry={entry}
                  references={[image]}
                  id="home:hero"
                  editor={false}
                  sizes="(max-width: 767px) 90vw, 35vw"
                />
                {image.caption && <figcaption>{image.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      ) : null}
      {(!exact || contact) && (
        <section className="about-people">
          <div className="about-people-copy">
            <p className="editorial-overline">
              {contact?.eyebrow ?? 'Get in touch'}
            </p>
            <h2>
              {contact?.heading ?? 'Good stories begin with a'}{' '}
              <em>{contact?.accent ?? 'conversation.'}</em>
            </h2>
            {(!exact || contact?.supporting) && (
              <p>
                {contact?.supporting ??
                  'Tell us what you’re planning and we’ll be glad to hear about it.'}
              </p>
            )}
            {(!exact || contactLink) && (
              <Link
                className="editorial-link"
                to={contactLink?.to ?? '/enquiry'}
              >
                {contactLink?.label ?? 'Send an enquiry'}{' '}
                <span aria-hidden="true">↗</span>
              </Link>
            )}
          </div>
          <address>
            {business?.description && <p>{business.description}</p>}
            {business?.foundingYear && (
              <p>Established {business.foundingYear}</p>
            )}
            {business?.calling && (
              <a href={`tel:+${business.calling}`}>Call the studio</a>
            )}
            {business?.email && (
              <a href={`mailto:${business.email}`}>{business.email}</a>
            )}
            {instagram && (
              <a href={instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>
            )}
          </address>
        </section>
      )}
    </main>
  );
}
