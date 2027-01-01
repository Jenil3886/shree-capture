export type Kind =
  | 'home'
  | 'about'
  | 'enquiry'
  | 'navigation'
  | 'footer'
  | 'portfolio'
  | 'page'
  | 'packages'
  | 'service'
  | 'story'
  | 'category'
  | 'gallery';
export type Media = {
  source: 'placement' | 'branding' | 'editorial';
  id: string;
  alt: string;
  decorative?: boolean;
  target?: string;
  slot?: string;
  caption?: string;
};
export type LinkEntry = { to: string; label: string; hidden?: boolean };
export type Founder = {
  id?: 'prince' | 'darshan' | 'jenil';
  name: string;
  role: string;
  biography?: string;
  experience?: string;
  image?: Media;
};
export type Section = {
  key: string;
  order: number;
  type: 'hero' | 'text' | 'gallery' | 'founders' | 'links' | 'business-contact';
  visible: boolean;
  heading?: string;
  eyebrow?: string;
  accent?: string;
  supporting?: string;
  subheading?: string;
  description?: string;
  paragraphs?: string[];
  links?: LinkEntry[];
  people?: Founder[];
  media?: Media[];
  contentIds?: string[];
};
export type Copy = {
  instructions?: string;
  button?: string;
  successHeading?: string;
  successMessage?: string;
};
export type Body = {
  title: string;
  layoutVersion?: 1;
  presentation?: {
    label?: string;
    location?: string;
    occasion?: string;
    category?: string;
    frame?: 'portrait' | 'wide' | 'landscape' | 'standard';
    standalone?: boolean;
  };
  heading?: string;
  description?: string;
  sections: Section[];
  enquiryCopy?: Copy;
  copyright?: string;
  seo?: {
    title: string;
    description: string;
    socialTitle?: string;
    socialDescription?: string;
    noindex?: boolean;
    routeSlug?: string;
    image?: Media;
  };
};
export type Asset = {
  source: Media['source'];
  id: string;
  url: string;
  composition?: {
    x: number;
    y: number;
    width: number;
    height: number;
    focusX: number;
    focusY: number;
  };
  variants?: {
    format: 'avif' | 'webp';
    width: number;
    height: number;
    url: string;
  }[];
};
export type Entry = {
  id?: string;
  revision?: number;
  kind: Kind;
  slug?: string;
  path?: string | null;
  body: Body;
  assets: Asset[];
};
export type Identity = {
  name?: string;
  foundingYear?: number;
  logo?: string;
  alternateLogo?: string;
  favicon?: string;
  icon?: string;
  tagline?: string;
  socialImage?: string;
};
export type Content = {
  release?: string;
  entries: Partial<Record<Kind, Entry>>;
  identity?: Identity;
  pages?: Record<string, Entry>;
  cards?: Record<string, Entry>;
  records?: Record<string, Entry>;
};
