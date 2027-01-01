import { useBusinessContact } from '../enquiry/businessContact';
import { Link } from 'react-router-dom';
import { studioName, formatPhone, studioInstagram } from '../../data/contacts';
import {
  firstLink,
  identityText,
  links,
  section,
  useEntry,
  useSiteContent,
} from '../../cms/content';

const bundledLinks = [
  { to: '/', label: 'Home' },
  { to: '/work', label: 'Portfolio' },
  { to: '/about', label: 'About the Studio' },
  { to: '/stories', label: 'Stories' },
  { to: '/packages', label: 'Packages' },
  { to: '/enquiry', label: 'Contact' },
];

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.8" r=".8" className="footer-icon-dot" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export default function SiteFooter() {
  function backToTop() {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches
      ? 'instant'
      : 'smooth';
    window.scrollTo({ top: 0, behavior });
  }

  const { contact, fallback } = useBusinessContact();
  const { content } = useSiteContent();
  const entry = useEntry('footer');
  const exact = entry?.body.layoutVersion === 1;
  const introduction = section(entry, 'introduction');
  const explore = section(entry, 'links');
  const contactSection = section(entry, 'contact');
  const cta = firstLink(introduction);
  const studioEmail = contact?.email;
  const name = contact?.name ?? content?.identity?.name ?? studioName;
  const instagram =
    contact?.version === 2
      ? contact.socials?.instagram
      : contact && !fallback
        ? studioInstagram.url
        : undefined;
  const instagramLabel =
    instagram &&
    '@' + new URL(instagram).pathname.split('/').filter(Boolean).at(-1);
  return (
    <footer className="site-footer mt-auto">
      {(!exact || introduction) && (
        <section className="footer-cta" aria-labelledby="footer-cta-title">
          <p className="footer-eyebrow">
            {introduction?.eyebrow ?? 'Every moment has a story'}
          </p>
          <h2 id="footer-cta-title">
            {introduction?.heading ?? "Let's create something"}
            <br />
            <em>{introduction?.accent ?? 'beautiful together.'}</em>
          </h2>
          {(!exact || cta) && (
            <Link className="footer-cta-link" to={cta?.to ?? '/enquiry'}>
              {cta?.label ?? 'Get in touch'} <span aria-hidden="true">↗</span>
            </Link>
          )}
        </section>
      )}

      <div className="footer-main">
        <div className="footer-main-grid">
          <div className="footer-brand">
            <Link to="/" aria-label={`${name} home`}>
              <img
                src={
                  contact?.alternateLogo ??
                  contact?.logo ??
                  content?.identity?.alternateLogo ??
                  content?.identity?.logo ??
                  '/brand/footer-wordmark.webp'
                }
                alt={name}
                width="540"
                height="153"
                loading="lazy"
              />
            </Link>
            <p className="footer-brand-tagline">
              {contact?.tagline ??
                content?.identity?.tagline ??
                'Photographs, felt for a lifetime.'}
            </p>
            <p className="footer-brand-descriptor">
              {introduction?.supporting ?? 'Portrait · Wedding · Travel'}
            </p>
            <div className="footer-socials" aria-label="Social and email links">
              {instagram && (
                <a
                  href={instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Instagram ${instagramLabel}`}
                >
                  <InstagramIcon />
                </a>
              )}
              {studioEmail && (
                <a
                  href={`mailto:${studioEmail}`}
                  aria-label={`Email ${studioEmail}`}
                >
                  <MailIcon />
                </a>
              )}
            </div>
          </div>

          {(!exact || explore) && (
            <nav className="footer-explore" aria-label="Footer navigation">
              <h3>{explore?.heading ?? 'Explore'}</h3>
              {(exact ? links(explore) : bundledLinks).map(({ to, label }) => (
                <Link key={to} to={to}>
                  {label}
                </Link>
              ))}
            </nav>
          )}

          {(!exact || contactSection) && (
            <div className="footer-contact">
              <h3>{contactSection?.heading ?? "Let's connect"}</h3>
              {contact?.calling && (
                <a href={'tel:+' + contact.calling}>
                  {formatPhone(contact.calling)}
                </a>
              )}
              {contact?.alternateCalling && (
                <a href={'tel:+' + contact.alternateCalling}>
                  {formatPhone(contact.alternateCalling)}
                </a>
              )}
              {contact?.whatsapp && (
                <a
                  href={'https://wa.me/' + contact.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp
                </a>
              )}
              {studioEmail && (
                <a href={`mailto:${studioEmail}`}>{studioEmail}</a>
              )}
              {instagram && (
                <a href={instagram} target="_blank" rel="noreferrer">
                  {instagramLabel}
                </a>
              )}
              {contact?.socials?.facebook && (
                <a href={contact.socials.facebook} rel="noreferrer">
                  Facebook
                </a>
              )}
              {contact?.socials?.youtube && (
                <a href={contact.socials.youtube} rel="noreferrer">
                  YouTube
                </a>
              )}
              {contact?.maps ? (
                <a href={contact.maps} rel="noreferrer">
                  {contact.address || 'Google Maps'}
                </a>
              ) : (
                contact?.address && <p>{contact.address}</p>
              )}
            </div>
          )}
        </div>

        <div className="footer-bottom">
          <p>
            {entry?.body.copyright ? (
              identityText(entry.body.copyright, name).replaceAll(
                '{year}',
                String(new Date().getFullYear()),
              )
            ) : (
              <>
                © {new Date().getFullYear()} {name}
              </>
            )}
          </p>
          <button type="button" onClick={backToTop}>
            Back to top <span aria-hidden="true">↑</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
