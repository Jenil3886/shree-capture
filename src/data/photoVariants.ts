// Original widths for the bundled portfolio photos that have WebP derivatives.
const originalWidths: Record<string, number> = {
  'cover-portrait': 896,
  'cover-travel': 1264,
  'cover-wedding': 1376,
  'hero-bride-father': 1264,
  'portrait-3': 896,
  'portrait-4': 896,
  'portrait-5': 1264,
  'portrait-6': 896,
  'portrait-7': 1264,
  'portrait-8': 896,
  'portrait-9': 1264,
  'story-portrait-hero': 1264,
  'work-portrait-studio': 896,
  'work-travel-kutch': 896,
  'work-travel-spiti': 1200,
  'work-wedding-baraat': 896,
  'work-wedding-haldi': 1200,
};

// These legacy originals are byte-identical to the corresponding source.
const identicalOriginals: Readonly<Record<string, string>> = {
  'portrait-1': 'cover-wedding',
  'portrait-2': 'story-portrait-hero',
  'travel-2': 'portrait-5',
  'travel-3': 'portrait-6',
  'travel-4': 'portrait-7',
  'wedding-2': 'story-portrait-hero',
  'wedding-3': 'portrait-3',
  'wedding-4': 'portrait-4',
};

function bundledName(src: string) {
  const name = /^\/images\/([a-z0-9-]+)\.jpg$/.exec(src)?.[1];
  return name && (identicalOriginals[name] ?? name);
}

export function bundledDimensions(src: string) {
  const name = bundledName(src);
  const width = name && originalWidths[name];
  if (!width) return;
  const height = { 896: 1200, 1200: 896, 1264: 848, 1376: 768 }[width];
  return { width, height };
}

export function bundledPhotoVariants(src: string) {
  const name = bundledName(src);
  const width = name && originalWidths[name];
  if (!width) return undefined;
  const candidates =
    name === 'cover-wedding'
      ? [240, 360, 480, 720, 840, 1080]
      : [240, 360, 480, 720, 1080];
  return [...candidates.filter((candidate) => candidate < width), width].map(
    (width) => ({ width, src: `/images/responsive/${name}-${width}.webp` }),
  );
}

const heroPhotos = new Set([
  'cover-wedding',
  'work-wedding-baraat',
  'work-portrait-studio',
  'work-travel-spiti',
  'work-wedding-haldi',
  'story-portrait-hero',
]);

export function heroAvifSet(src: string) {
  const name = bundledName(src);
  if (!name || !heroPhotos.has(name)) return;
  return [480, 720, 840, originalWidths[name]]
    .map((width) => `/images/responsive/${name}-${width}.avif ${width}w`)
    .join(', ');
}
