import { Link } from 'react-router-dom';
import { storyCoverId } from '../../data/photoPlacements';
import type { Story } from '../../data/portfolio';
import Photo from '../../cms/PlacementPhoto';
import { photoAt } from '../../cms/catalogue';
import type { Entry } from '../../cms/model';

type Props = {
  story: Story;
  editorial?: boolean;
  frame: Story['frame'];
  headingLevel?: 2 | 3;
  onView?: () => void;
  entry?: Entry;
};

export default function StoryCard({
  story,
  frame,
  editorial,
  headingLevel = 2,
  onView,
  entry,
}: Props) {
  const Heading = `h${headingLevel}` as const;
  const title = story.cardTitle ?? story.title;
  return (
    <article className={`story-card frame-${frame}`} data-reveal>
      <div className="story-card-photo">
        <Photo
          id={storyCoverId(story.slug)}
          entry={entry}
          references={photoAt(entry, 'cover') ?? photoAt(entry, 'hero')}
          sizes="(max-width: 1050px) 45vw, 30vw"
          viewer={onView ? { title, onOpen: onView } : undefined}
        />
      </div>
      <div className="story-card-copy">
        <p className="kicker">
          {story.category} · {story.location}
        </p>
        <Heading>
          <Link to={`/story/${story.slug}`}>{title}</Link>
        </Heading>
        <p>{editorial ? story.note.heading : story.description}</p>
        <Link
          className="text-action"
          to={`/story/${story.slug}`}
          aria-label={`Read story: ${title}`}
        >
          {editorial ? 'Read story' : 'View story'}{' '}
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  );
}
