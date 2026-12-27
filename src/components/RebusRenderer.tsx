import type { RebusItem } from '../types';

interface Props {
  item: RebusItem;
  accent: string;
}

export function RebusRenderer({ item, accent }: Props) {
  if (item.kind === 'emoji_clue') {
    return (
      <div className="rebus-stage">
        <div className="emoji-clue-big">{item.prompt}</div>
        {item.hint && <p className="clue-subtitle">{item.hint}</p>}
      </div>
    );
  }

  if (item.kind === 'scramble') {
    const letters = item.prompt.split(/\s+/).filter(Boolean);
    return (
      <div className="rebus-stage">
        <div className="scramble-tiles">
          {letters.map((ch, idx) => (
            <span key={`${ch}-${idx}`} className="scramble-tile" style={{ borderColor: accent }}>
              {ch}
            </span>
          ))}
        </div>
        {item.hint && <p className="clue-subtitle">{item.hint}</p>}
      </div>
    );
  }

  const layout = item.rebusLayout;
  if (!layout) {
    return (
      <div className="rebus-stage">
        <div className="rebus-word-big">{item.prompt}</div>
      </div>
    );
  }

  return (
    <div className="rebus-stage">
      <div className="rebus-card-canvas" style={{ borderColor: accent }}>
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
      {item.hint && <p className="clue-subtitle">{item.hint}</p>}
    </div>
  );
}
