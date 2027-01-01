import { services } from '../data/services';
import { bundledDimensions } from '../data/photoVariants';
import { approvedAboutStory } from '../data/aboutStory';
import { studioName } from '../data/contacts';
import {
  photoPlacements,
  storyCoverId,
  galleryPhotoId,
  collectionPhotoId,
} from '../data/photoPlacements';
import { stories } from '../data/portfolio';

const origin = new URL(import.meta.env.VITE_SITE_URL);
export const siteIndexable = import.meta.env.VITE_SITE_INDEXABLE === true;
const absolute = (path: string) => new URL(path, origin).href;
const organization = absolute('/#studio');
const website = absolute('/#website');

const approvedAbout = approvedAboutStory();
const founders = [
  { name: 'Prince', jobTitle: 'Cinematography and Editing' },
  { name: 'Darshan', jobTitle: 'Photography' },
  { name: 'Jenil', jobTitle: 'Management and Editing' },
].map((person) => ({
  '@type': 'Person',
  '@id': absolute('/about#' + person.name.toLowerCase()),
  ...person,
  worksFor: { '@id': organization },
}));

const pages = {
  '/': {
    title: 'Wedding Photography & Cinematography in Surat',
    description:
      'Three brothers behind Shree Capture photograph weddings and portraits and create cinematic films in Surat, Gujarat. Explore our work and enquire about your date.',
    image: photoPlacements['home:hero'],
    label: 'Home',
  },
  '/work': {
    title: 'Wedding & Portrait Photography Portfolio',
    description:
      'Explore Shree Capture’s portfolio of Indian weddings, portraits and travel photography. Browse by collection and view the galleries.',
    image: photoPlacements[storyCoverId('evening-pheras-udaipur')],
    label: 'Portfolio',
  },
  '/stories': {
    title: 'Wedding, Portrait & Travel Photo Stories',
    description:
      'Read the stories behind Shree Capture’s photographs, from evening pheras in Udaipur to quiet portraits and journeys across India.',
    image: photoPlacements[storyCoverId('dawn-on-the-ghats')],
    label: 'Stories',
  },
  '/about': {
    title:
      approvedAbout?.seo.title ??
      'About the Three Brothers Behind Our Surat Studio',
    description:
      approvedAbout?.seo.description ??
      'Meet Shree Capture, a photography and cinematography studio founded by three brothers serving Surat, Gujarat. Discover how we approach family celebrations.',
    image: approvedAbout?.hero ?? photoPlacements['home:hero'],
    label: 'About',
  },
  '/packages': {
    title: 'Wedding Photography Packages in Surat',
    description:
      'Compare wedding coverage, teams and deliverables with Shree Capture. Request a custom photography quotation for your functions in Surat.',
    image: photoPlacements[storyCoverId('sunlit-courtyard-haldi')],
    label: 'Packages',
  },
  '/enquiry': {
    title: 'Contact Our Surat Photography Team',
    description:
      'Call, WhatsApp or send Shree Capture an enquiry about a wedding, film, portrait session or event in Surat. Share your date and location to check availability.',
    image: photoPlacements[collectionPhotoId('Portrait')],
    label: 'Enquiry',
  },
} as const;

export const publicRoutes = [
  ...Object.keys(pages),
  ...services.map((service) => service.path),
  ...stories.map((story) => '/story/' + story.slug),
];
export const privateLogin = '/studio/login';
export const sharedPackages = '/packages/shared';

type HeadTag = {
  tag: 'title' | 'meta' | 'link' | 'script';
  attributes?: Record<string, string>;
  text?: string;
};

export function normalizePath(path: string) {
  return path.replace(/\/+$/, '') || '/';
}

export function headTags(
  pathname: string,
  {
    privateBuild = false,
    editing = false,
    aboutPreview = false,
    preview = false,
  } = {},
  contact?: {
    calling?: string;
    email?: string;
    version?: 2;
    socials?: Record<string, string>;
    name?: string;
    socialImage?: string;
    description?: string;
    address?: string;
    locality?: string;
    region?: string;
    country?: string;
    serviceLocations?: string[];
    logo?: string;
    foundingYear?: number;
  },
  overrides?: {
    title: string;
    description: string;
    socialTitle?: string;
    socialDescription?: string;
    noindex?: boolean;
    image?: { src: string; alt: string; width?: number; height?: number };
  },
): HeadTag[] {
  const path = normalizePath(pathname);
  const login = path === privateLogin;
  const story = stories.find((item) => path === '/story/' + item.slug);
  const service = services.find((item) => item.path === path);
  const page = service
    ? { ...service, image: photoPlacements[storyCoverId(service.featured)] }
    : Object.hasOwn(pages, path)
      ? pages[path as keyof typeof pages]
      : overrides
        ? {
            title: overrides.title,
            description: overrides.description,
            label: overrides.title,
            image: pages['/'].image,
          }
        : undefined;
  const meta = (name: string, content: string): HeadTag => ({
    tag: 'meta',
    attributes: { name, content },
  });
  const title = (description: string): HeadTag => ({
    tag: 'title',
    text: description + ' | ' + studioName,
  });
  if (aboutPreview || preview) {
    return [title('About Story Preview'), meta('robots', 'noindex, nofollow')];
  }
  if (path === sharedPackages) {
    return [title('Sample Quotation'), meta('robots', 'noindex, nofollow')];
  }
  if (privateBuild || editing || login || (!page && !story)) {
    return [
      title(
        login
          ? 'Studio Sign In'
          : privateBuild || editing
            ? 'Portfolio Editor'
            : 'Page Not Found',
      ),
      meta('robots', 'noindex, nofollow'),
    ];
  }

  const description =
    overrides?.description ??
    (story
      ? story.description + ' Photographed in ' + story.location + '.'
      : page!.description);
  const heading = story ? story.title + ' · ' + story.location : page!.title;
  const pageTitle = overrides?.title ?? heading + ' | ' + studioName;
  const image =
    overrides?.image ??
    (story
      ? story.gallery[0]
        ? photoPlacements[galleryPhotoId(story.slug, story.gallery[0].id)]
        : photoPlacements[storyCoverId(story.slug)]
      : page!.image);
  const canonical = absolute(path);
  const dimensions =
    overrides?.image?.width && overrides.image.height
      ? { width: overrides.image.width, height: overrides.image.height }
      : bundledDimensions(image.src);
  const pixels = (value: number) => ({
    '@type': 'QuantitativeValue',
    value,
    unitText: 'pixels',
  });
  const photo = {
    '@type': 'ImageObject',
    '@id': canonical + '#primaryimage',
    contentUrl: absolute(image.src),
    description: image.alt,
    ...(dimensions?.height
      ? { width: pixels(dimensions.width), height: pixels(dimensions.height) }
      : {}),
  };
  const areaServed = contact?.serviceLocations?.length
    ? contact.serviceLocations.map((name) => ({ '@type': 'Place', name }))
    : {
        '@type': 'City',
        name: 'Surat',
        containedInPlace: { '@type': 'State', name: 'Gujarat' },
      };
  const business = {
    '@type': ['Organization', 'LocalBusiness'],
    '@id': organization,
    name: contact?.name ?? studioName,
    description: contact?.description ?? pages['/'].description,

    url: absolute('/'),
    logo: absolute(contact?.logo ?? '/brand/shree-capture-dark.png'),

    foundingDate: String(contact?.foundingYear ?? 2026),
    address: {
      '@type': 'PostalAddress',
      ...(contact?.address && { streetAddress: contact.address }),
      addressLocality: contact?.locality ?? 'Surat',
      addressRegion: contact?.region ?? 'Gujarat',
      addressCountry: contact?.country ?? 'IN',
    },
    founder: founders.map((person) => ({ '@id': person['@id'] })),
    ...(contact?.email && { email: contact.email }),
    ...(contact?.calling && {
      telephone: '+' + contact.calling,
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'enquiries',
          telephone: '+' + contact.calling,
        },
      ],
    }),
    ...(contact?.socials && {
      sameAs: Object.values(contact.socials).filter(Boolean),
    }),
    areaServed,
  };
  const graph: object[] = [
    business,
    {
      '@type': 'WebSite',
      '@id': website,
      name: studioName,
      url: absolute('/'),
      publisher: { '@id': organization },
    },
    photo,
    ...founders,
    {
      '@type': 'WebPage',
      '@id': canonical + '#webpage',
      url: canonical,
      name: overrides?.title ?? heading,
      description,
      isPartOf: { '@id': website },
      primaryImageOfPage: { '@id': photo['@id'] },
      publisher: { '@id': organization },
      ...(path !== '/' && { breadcrumb: { '@id': canonical + '#breadcrumb' } }),
    },
  ];
  if (overrides && path.startsWith('/services/')) {
    graph.push({
      '@type': 'Service',
      '@id': canonical + '#service',
      name: pageTitle,
      url: canonical,
      description,
      provider: { '@id': organization },
      areaServed,
    });
  } else if (service || path === '/') {
    for (const item of service ? [service] : services) {
      graph.push({
        '@type': 'Service',
        '@id': absolute(item.path) + '#service',
        name: item.label,
        serviceType:
          item.category === 'Wedding'
            ? [
                'Wedding photography',
                'Wedding cinematography',
                'Candid photography',
              ]
            : [
                'Portrait photography',
                'Pre-wedding photography',
                'Engagement portraits',
              ],
        url: absolute(item.path),
        description: item.description,
        provider: { '@id': organization },
        areaServed,
      });
    }
  }
  if (path !== '/') {
    const crumbs = [
      ['Home', '/'],
      ...(story || path.startsWith('/story/')
        ? [
            ['Stories', '/stories'],
            [overrides?.title ?? story!.title, path],
          ]
        : [[page!.label, path]]),
    ];
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': canonical + '#breadcrumb',
      itemListElement: crumbs.map(([name, href], index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: absolute(href),
      })),
    });
  }
  if (story || path.startsWith('/story/')) {
    graph.push({
      '@type': 'Article',
      headline: overrides?.title ?? story!.title,
      description,
      '@id': canonical + '#article',
      mainEntityOfPage: { '@id': canonical + '#webpage' },
      image: { '@id': photo['@id'] },
      author: { '@id': organization },
      publisher: { '@id': organization },
    });
  }
  const property = (key: string, content: string): HeadTag => ({
    tag: 'meta',
    attributes: { property: key, content },
  });
  const verification = [
    ['google-site-verification', import.meta.env.VITE_GOOGLE_SITE_VERIFICATION],
    ['msvalidate.01', import.meta.env.VITE_BING_SITE_VERIFICATION],
  ];
  return [
    { tag: 'title', text: pageTitle },
    meta('description', description),
    meta(
      'robots',
      siteIndexable && !overrides?.noindex
        ? 'index, follow, max-image-preview:large'
        : 'noindex, nofollow',
    ),
    { tag: 'link', attributes: { rel: 'canonical', href: canonical } },
    property(
      'og:type',
      story || path.startsWith('/story/') ? 'article' : 'website',
    ),
    property('og:site_name', studioName),
    property('og:locale', 'en_IN'),
    property('og:title', overrides?.socialTitle ?? pageTitle),
    property('og:description', overrides?.socialDescription ?? description),
    property('og:url', canonical),
    property(
      'og:image',
      overrides?.image
        ? photo.contentUrl
        : contact?.socialImage
          ? absolute(contact.socialImage)
          : photo.contentUrl,
    ),
    property('og:image:alt', image.alt),
    ...((overrides?.image || !contact?.socialImage) &&
    photo.width &&
    photo.height
      ? [
          property('og:image:width', String(photo.width.value)),
          property('og:image:height', String(photo.height.value)),
        ]
      : []),
    meta('twitter:card', 'summary_large_image'),
    meta('twitter:title', overrides?.socialTitle ?? pageTitle),
    meta('twitter:description', overrides?.socialDescription ?? description),
    meta(
      'twitter:image',
      overrides?.image
        ? photo.contentUrl
        : contact?.socialImage
          ? absolute(contact.socialImage)
          : photo.contentUrl,
    ),
    meta('twitter:image:alt', image.alt),
    ...(siteIndexable && path === '/'
      ? verification.flatMap(([key, value]) =>
          value && /^[A-Za-z0-9_-]{1,256}$/.test(value)
            ? [meta(key, value)]
            : [],
        )
      : []),
    {
      tag: 'script',
      attributes: { type: 'application/ld+json' },
      text: JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graph,
      }).replace(/</g, '\\u003c'),
    },
  ];
}

export function sitemapUrls() {
  return siteIndexable ? publicRoutes.map(absolute) : [];
}
