import Photo from '../components/Photo';
import EditorialPicture from './EditorialPicture';
import { type Entry, type Media } from './content';
import { photoPlacements } from '../data/photoPlacements';

export default function PlacementPhoto({
  entry,
  references,
  ...props
}: Parameters<typeof Photo>[0] & {
  entry?: Entry;
  references?: Media[];
}) {
  if (!entry || !references?.length)
    return photoPlacements[props.id] ? (
      <Photo {...props} />
    ) : (
      <span
        className="cms-image-unavailable"
        role={props.decorative ? undefined : 'img'}
        aria-hidden={props.decorative || undefined}
        aria-label={props.decorative ? undefined : 'Photograph unavailable'}
      />
    );
  const primary =
    references.find(({ slot }) => slot === 'desktop-hero') ?? references[0];
  if (references.length === 1 && primary.source === 'placement')
    return (
      <Photo {...props} id={primary.id} altText={primary.alt} bundledOnly />
    );
  const picture = (
    <EditorialPicture
      entry={entry}
      references={references.map((item) =>
        props.decorative ? { ...item, decorative: true } : item,
      )}
      priority={props.priority}
      sizes={props.sizes ?? '100vw'}
    />
  );
  return (
    <div className="photo-frame relative h-full w-full overflow-hidden bg-surface-image">
      {props.viewer ? (
        <button
          className="photo-trigger"
          type="button"
          aria-label={'View photograph: ' + props.viewer.title}
          aria-haspopup="dialog"
          onClick={props.viewer.onOpen}
        >
          {picture}
        </button>
      ) : (
        picture
      )}
    </div>
  );
}
