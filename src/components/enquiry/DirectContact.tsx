import { useBusinessContact } from './businessContact';
import { formatPhone, studioInstagram } from '../../data/contacts';
import EnquiryIcon from './EnquiryIcon';

export default function DirectContact({
  heading,
  description,
}: {
  heading?: string;
  description?: string;
}) {
  const { contact, fallback } = useBusinessContact();
  const instagram =
    contact?.version === 2
      ? contact.socials?.instagram
      : contact && !fallback
        ? studioInstagram.url
        : undefined;
  const socialRows = [
    ['Instagram', instagram],
    ['Facebook', contact?.socials?.facebook],
    ['YouTube', contact?.socials?.youtube],
  ] as const;
  const channels = [
    ...(contact?.calling
      ? [
          {
            icon: 'phone',
            label: 'Call us',
            href: 'tel:+' + contact.calling,
            detail: formatPhone(contact.calling),
          } as const,
        ]
      : []),
    ...(contact?.alternateCalling
      ? [
          {
            icon: 'phone',
            label: 'Alternate phone',
            href: 'tel:+' + contact.alternateCalling,
            detail: formatPhone(contact.alternateCalling),
          } as const,
        ]
      : []),
    ...(contact?.email
      ? [
          {
            icon: 'mail',
            label: 'Email us',
            href: 'mailto:' + contact.email,
            detail: contact.email,
          } as const,
        ]
      : []),
    ...socialRows.flatMap(([label, href]) =>
      href
        ? [
            {
              icon: label === 'Instagram' ? 'instagram' : 'arrow',
              label,
              href,
              detail:
                '@' +
                new URL(href).pathname
                  .replace(/^\/+|\/+$/g, '')
                  .replace(/^@/, ''),
              external: true,
            } as const,
          ]
        : [],
    ),
    ...(contact?.maps
      ? [
          {
            icon: 'arrow',
            label: 'Find us',
            href: contact.maps,
            detail: contact.address ?? 'Google Maps',
            external: true,
          } as const,
        ]
      : []),
  ];
  if (!channels.length && !contact?.address) return null;

  return (
    <aside className="enquiry-direct" aria-labelledby="enquiry-direct-title">
      <h2 id="enquiry-direct-title">{heading ?? 'Get in touch'}</h2>
      <p className="enquiry-direct-intro">
        {description ?? 'Prefer to speak with us directly?'}
      </p>
      {contact?.address && !contact.maps && (
        <address>{contact.address}</address>
      )}
      <ul>
        {channels.map((channel) => (
          <li key={channel.label}>
            <a
              href={channel.href}
              {...('external' in channel && {
                target: '_blank',
                rel: 'noreferrer',
              })}
            >
              <span className="enquiry-channel-icon">
                <EnquiryIcon name={channel.icon} />
              </span>
              <span>
                <strong>{channel.label}</strong>
                <small>{channel.detail}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
