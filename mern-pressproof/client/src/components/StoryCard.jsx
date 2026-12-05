import { Link } from 'react-router-dom';
import { VERDICT_LABELS } from '../api';

export function StatusPill({ status }) {
  return <span className={`pill pill-${status}`}>{status}</span>;
}

export function VerdictStamp({ verdict }) {
  return <span className={`stamp stamp-${verdict}`}>{VERDICT_LABELS[verdict] || verdict}</span>;
}

export function StoryCard({ story, lead = false }) {
  const ev = story.evidence || [];
  return (
    <article className={`story-card${lead ? ' story-card--lead' : ''}`}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="distortHover">
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      <div className="story-card-top">
        <span className="kicker">{story.topic}{story.location ? ` · ${story.location}` : ''}</span>
        <StatusPill status={story.status} />
      </div>
      <h3 className="story-title">
        <Link to={`/story/${story._id}`}>{story.title}</Link>
      </h3>
      <p className="story-summary">{story.summary}</p>
      <div className="story-meta">
        <span className="cred-mini" title="Credibility score from the evidence on file">
          CRED {story.credibility ? story.credibility.score : 0}/100
        </span>
        <span>{ev.length} evidence item{ev.length === 1 ? '' : 's'}</span>
        <span>{story.flags ? `${story.flags} flag${story.flags === 1 ? '' : 's'}` : 'No flags'}</span>
        {story.publishedAt && <span>Published {new Date(story.publishedAt).toLocaleDateString('en-GB')}</span>}
      </div>
    </article>
  );
}
