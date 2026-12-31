import { outageContact, useBusinessContact } from './businessContact';
import { formatPhone, studioInstagram } from '../../data/contacts';
import EnquiryIcon from './EnquiryIcon';

export default function DirectContact() {
  const { contact, refresh } = useBusinessContact();
  const channels = [
    ...(contact
      ? ([
          {
            icon: 'phone',
            label: 'Call the studio',
            href: 'tel:+' + contact.calling,
            detail: formatPhone(contact.calling),
          },
          ...(contact.whatsapp
            ? ([
                {
                  icon: 'chat',
                  label: 'WhatsApp',
                  href: 'https://wa.me/' + contact.whatsapp,
                  external: true,
                },
              ] as const)
            : []),
          { icon: 'mail', label: 'Email', href: 'mailto:' + contact.email },
        ] as const)
      : []),
    {
      icon: 'instagram',
      label: 'Instagram',
      href: studioInstagram.url,
      external: true,
    },
  ] as const;

  return (
    <aside className="enquiry-direct" aria-labelledby="enquiry-direct-title">
      <h2 id="enquiry-direct-title">Contact us directly</h2>
      <ul>
        {channels.map((channel) => (
          <li key={channel.icon}>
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
                {'detail' in channel && <small>{channel.detail}</small>}
              </span>
              <span className="enquiry-channel-arrow">
                <EnquiryIcon name="arrow" />
              </span>
            </a>
          </li>
        ))}
      </ul>
      {contact === outageContact && (
        <div role="status" className="enquiry-submit-note">
          Showing backup contact details.{' '}
          <button
            type="button"
            className="enquiry-text-button"
            onClick={refresh}
          >
            Retry contact lookup
          </button>
        </div>
      )}
    </aside>
  );
}
