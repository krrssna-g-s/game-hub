import { Fragment, useState } from 'react';
import { parseClueTokens, type ClueToken } from '../data/conceptIcons';
import type { PuzzleCardItem } from '../types';

interface Props {
  item: PuzzleCardItem;
  accent: string;
  compact?: boolean;
  showHint?: boolean;
  revealed?: boolean;
}

function VectorClueTile({ token, accent }: { token: ClueToken; accent: string }) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'text'>(
    token.primaryUrl ? 'primary' : token.fallbackUrl ? 'fallback' : 'text'
  );

  const activeUrl = stage === 'primary' ? token.primaryUrl : stage === 'fallback' ? token.fallbackUrl : null;

  return (
    <div className="icon-clue-tile" style={{ ['--tile-accent' as string]: accent }} aria-label={token.label}>
      {activeUrl ? (
        <img
          src={activeUrl}
          alt={token.label}
          className="icon-clue-svg"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => {
            if (stage === 'primary' && token.fallbackUrl) {
              setStage('fallback');
            } else {
              setStage('text');
            }
          }}
        />
      ) : (
        <span className="icon-clue-fallback-emoji">{token.fallbackEmoji}</span>
      )}
    </div>
  );
}

export function RebusRenderer({ item, accent, compact = false, showHint = false, revealed = false }: Props) {
  const stageClass = `rebus-stage ${compact ? 'is-compact' : ''}`;

  if (item.kind === 'emoji_clue') {
    const tokens = parseClueTokens(item.prompt);
    const media = item.media;
    const clueImages = media?.clueImages || [];
    const showRevealPoster = revealed && Boolean(media?.revealPosterUrl);

    return (
      <div className={stageClass}>
        {(media?.industry || media?.year) && (
          <div className="puzzle-media-meta">
            {media.industry && <span className="puzzle-media-chip">{media.industry}</span>}
            {media.year && <span className="puzzle-media-chip is-year">{media.year}</span>}
          </div>
        )}

        {showRevealPoster ? (
          <div className="puzzle-reveal-poster-wrap">
            <img
              src={media!.revealPosterUrl}
              alt={item.answer || 'Movie poster'}
              className="puzzle-reveal-poster"
              referrerPolicy="no-referrer"
              onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }}
            />
          </div>
        ) : clueImages.length > 0 ? (
          <div className={`puzzle-clue-media-strip ${clueImages.length > 1 ? 'is-multi' : ''}`}>
            {clueImages.map((img, i) => (
              <div
                key={`${img.url}-${i}`}
                className={`puzzle-clue-frame ${img.style === 'blurred_poster' ? 'is-blurred' : 'is-portrait'}`}
                style={{ borderColor: accent }}
              >
                <img
                  src={img.url}
                  alt={img.caption || 'Visual puzzle clue'}
                  className="puzzle-clue-img"
                  referrerPolicy="no-referrer"
                  onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }}
                />
                {img.caption && <span className="puzzle-clue-badge">{img.caption}</span>}
              </div>
            ))}
          </div>
        ) : null}

        <div
          className="icon-clue-row"
          aria-label="Icon puzzle clue"
          style={{ ['--clue-count' as string]: Math.max(2, tokens.length) }}
        >
          {tokens.map((tok, idx) => (
            <Fragment key={`${item.id}-${tok.raw}-${idx}`}>
              {idx > 0 && (
                <span className="icon-clue-plus" style={{ color: accent }} aria-hidden="true">
                  +
                </span>
              )}
              <VectorClueTile token={tok} accent={accent} />
            </Fragment>
          ))}
        </div>
        {showHint && item.hint && (
          <div className="arena-hint-banner" role="status">
            💡 Hint: {item.hint}
          </div>
        )}
      </div>
    );
  }

  if (item.kind === 'scramble') {
    const letters = item.prompt.split(/\s+/).filter(Boolean);
    const isLong = letters.length >= 10;
    return (
      <div className={stageClass}>
        <div
          className={`scramble-tiles ${isLong ? 'is-long-word' : ''}`}
          aria-label="Scrambled letters"
          style={{ ['--tile-count' as string]: Math.max(4, letters.length) }}
        >
          {letters.map((ch, idx) => (
            <span
              key={`${ch}-${idx}`}
              className="scramble-tile"
              style={{ ['--tile-accent' as string]: accent }}
            >
              {ch}
            </span>
          ))}
        </div>
        {showHint && item.hint && (
          <div className="arena-hint-banner" role="status">
            💡 Hint: {item.hint}
          </div>
        )}
      </div>
    );
  }

  const layout = item.rebusLayout;
  if (!layout) {
    return (
      <div className={stageClass}>
        <div className="rebus-word-big">{item.prompt}</div>
        {showHint && item.hint && (
          <div className="arena-hint-banner" role="status">
            💡 Hint: {item.hint}
          </div>
        )}
      </div>
    );
  }

  let rebusChars = 10;
  if (layout.type === 'between') {
    rebusChars = `${layout.left || ''} ${layout.center || ''} ${layout.right || ''}`.trim().length;
  } else if (layout.type === 'stacked') {
    rebusChars = Math.max((layout.top || '').length, (layout.bottom || '').length);
  } else if (layout.type === 'spaced') {
    rebusChars = Math.round((layout.word || '').length * 1.6);
  } else if (layout.type === 'vertical') {
    rebusChars = 5;
  } else if (layout.type === 'inside') {
    rebusChars = `${layout.center || ''} ${layout.right || ''}`.trim().length + 4;
  }

  return (
    <div className={stageClass}>
      <div
        className="rebus-card-canvas"
        style={{ ['--rebus-chars' as string]: Math.max(6, rebusChars) }}
      >
        {layout.type === 'between' && (
          <div className="rebus-between">
            <span>{layout.left}</span>
            <span className="rebus-highlight" style={{ color: accent }}>
              {layout.center}
            </span>
            <span>{layout.right}</span>
          </div>
        )}
        {layout.type === 'stacked' && (
          <div className="rebus-stacked">
            <div className="rebus-top">{layout.top}</div>
            <div className="rebus-divider" style={{ background: accent }} />
            <div className="rebus-bottom" style={{ color: accent }}>
              {layout.bottom}
            </div>
          </div>
        )}
        {layout.type === 'spaced' && (
          <div className="rebus-spaced" style={{ color: accent }}>
            {(layout.word || '').split('').map((c, idx) => (
              <span key={idx}>{c}</span>
            ))}
          </div>
        )}
        {layout.type === 'vertical' && (
          <div className="rebus-vertical" style={{ color: accent }}>
            {(layout.word || '').split('').map((c, idx) => (
              <span key={idx}>{c}</span>
            ))}
          </div>
        )}
        {layout.type === 'inside' && (
          <div className="rebus-outside-box">
            <div className="rebus-box-frame" style={{ borderColor: accent }}>
              {layout.center}
            </div>
            <span className="rebus-outside-word" style={{ color: accent }}>
              {layout.right}
            </span>
          </div>
        )}
      </div>
      {showHint && item.hint && (
        <div className="arena-hint-banner" role="status">
          💡 Hint: {item.hint}
        </div>
      )}
    </div>
  );
}
