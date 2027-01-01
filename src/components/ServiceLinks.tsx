import { Link } from 'react-router-dom';
import { services } from '../data/services';
import type { LinkEntry } from '../cms/content';

export default function ServiceLinks({ entries }: { entries?: LinkEntry[] }) {
  return (
    <nav className="service-links page-shell" aria-label="Photography services">
      {(
        entries ?? [
          ...services.map(({ path, label }) => ({ to: path, label })),
          { to: '/packages', label: 'Packages' },
        ]
      ).map((service) => (
        <Link className="editorial-link" key={service.to} to={service.to}>
          {service.label} ↗
        </Link>
      ))}
    </nav>
  );
}
