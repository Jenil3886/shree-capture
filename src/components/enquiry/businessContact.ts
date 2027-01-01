import { apiUrl } from '../studio/request';
import { createContext, useContext } from 'react';

export type SocialNetwork = 'instagram' | 'facebook' | 'youtube';
export type BackupContact = {
  calling?: string;
  email?: string;
  expiresAt: string;
};
export type BusinessContact = {
  version?: 2;
  name?: string;
  tagline?: string;
  description?: string;
  foundingYear?: number;
  calling?: string;
  alternateCalling?: string;
  whatsapp?: string;
  email?: string;
  template?: string;
  address?: string;
  locality?: string;
  region?: string;
  country?: string;
  serviceLocations?: string[];
  maps?: string;
  logo?: string;
  icon?: string;
  socialImage?: string;
  alternateLogo?: string;
  favicon?: string;
  socials?: Partial<Record<SocialNetwork, string>>;
  backup?: BackupContact;
};

const phone = (value: unknown) =>
  typeof value === 'string' && /^[1-9]\d{7,14}$/.test(value)
    ? value
    : undefined;
const email = (value: unknown) =>
  typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    ? value
    : undefined;
const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.length <= max ? value : undefined;
const socialHosts = {
  instagram: ['instagram.com', 'www.instagram.com'],
  facebook: ['facebook.com', 'www.facebook.com'],
  youtube: ['youtube.com', 'www.youtube.com', 'youtu.be'],
} as const;

function safeLink(value: unknown, hosts: readonly string[]) {
  if (typeof value !== 'string' || value.length > 512) return;
  try {
    const url = new URL(value);
    if (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      hosts.includes(url.hostname)
    )
      return url.href;
  } catch {
    /* Ignore invalid public links. */
  }
}

export function validBackup(
  value: BackupContact | undefined,
  now = Date.now(),
) {
  if (!value || !(Date.parse(value.expiresAt) > now)) return;
  const calling = phone(value.calling);
  const address = email(value.email);
  if (calling || address)
    return { calling, email: address, expiresAt: value.expiresAt };
}

function safeBrandAsset(value: unknown) {
  if (
    typeof value === 'string' &&
    /^\/api\/branding\/assets\/[0-9a-f-]{36}$/.test(value)
  )
    return apiUrl(value.slice(4));
  return typeof value === 'string' &&
    /^\/brand\/[\w-]+\.(?:webp|png|svg|ico)$/i.test(value)
    ? value
    : undefined;
}

export function parsePublicContact(value: BusinessContact): BusinessContact {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Invalid contact');
  if (value.version !== 2 && (!phone(value.calling) || !email(value.email)))
    throw Error('Invalid contact');
  return {
    version: value.version === 2 ? 2 : undefined,
    name: text(value.name, 160),
    tagline: text(value.tagline, 160),
    description: text(value.description, 600),
    foundingYear: Number.isInteger(value.foundingYear)
      ? value.foundingYear
      : undefined,
    calling: phone(value.calling),
    alternateCalling: phone(value.alternateCalling),
    email: email(value.email),
    whatsapp:
      value.version === 2 || value.template ? phone(value.whatsapp) : undefined,
    template: text(value.template, 1200),
    address: text(value.address, 800),
    locality: text(value.locality, 100),
    region: text(value.region, 100),
    country: text(value.country, 100),
    serviceLocations: Array.isArray(value.serviceLocations)
      ? value.serviceLocations
          .map((item) => text(item, 100))
          .filter((item): item is string => Boolean(item))
      : undefined,
    maps: safeLink(value.maps, [
      'maps.google.com',
      'maps.app.goo.gl',
      'www.google.com',
    ]),
    logo: safeBrandAsset(value.logo),
    icon: safeBrandAsset(value.icon),
    socialImage: safeBrandAsset(value.socialImage),
    alternateLogo: safeBrandAsset(value.alternateLogo),
    favicon: safeBrandAsset(value.favicon),
    socials: {
      instagram: safeLink(value.socials?.instagram, socialHosts.instagram),
      facebook: safeLink(value.socials?.facebook, socialHosts.facebook),
      youtube: safeLink(value.socials?.youtube, socialHosts.youtube),
    },
    backup: validBackup(value.backup),
  };
}

export const ContactContext = createContext<{
  contact?: BusinessContact;
  fallback?: boolean;
  refreshing?: boolean;
  refresh: () => void;
}>({ refresh: () => {} });
export const useBusinessContact = () => useContext(ContactContext);
