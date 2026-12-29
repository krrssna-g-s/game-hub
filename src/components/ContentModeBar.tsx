import { useState } from 'react';
import { BookOpen, KeyRound, Shuffle, Sparkles, Wand2 } from 'lucide-react';

export type ContentSourceMode = 'available' | 'dynamic_ai' | 'custom_prompt';

interface OptionItem {
  id: string;
  label: string;
  emoji?: string;
}

interface Props {
  gameType: 'icon_puzzle' | 'word_scramble' | 'gk_math' | 'word_rush' | 'vault';
  activeMode: ContentSourceMode;
  activeLabel: string;
  sourceEngine?: string;
  availableOptions?: OptionItem[];
  activeOptionId?: string;
  puzzleCount?: number;
  placeholder: string;
  accent: string;
  onLoad: (payload: {
    gameType: 'icon_puzzle' | 'word_scramble' | 'gk_math' | 'word_rush' | 'vault';
    sourceMode: ContentSourceMode;
    packOrCategory?: string;
    promptText?: string;
    puzzleCount?: number;
    apiKey?: string;
    shuffle?: boolean;
  }) => void;
}

export function ContentModeBar({
  gameType,
  activeMode,
  activeLabel,
  sourceEngine,
  availableOptions = [],
  activeOptionId,
  puzzleCount = 10,
  placeholder,
  accent,
  onLoad
}: Props) {
  const [selectedTab, setSelectedTab] = useState<ContentSourceMode>(activeMode);
  const [customPrompt, setCustomPrompt] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [sessionApiKey, setSessionApiKey] = useState('');
  const [loading, setLoading] = useState(false);

  const triggerLoad = (args: Parameters<Props['onLoad']>[0]) => {
    setLoading(true);
    onLoad({ puzzleCount, ...args });
    setTimeout(() => setLoading(false), 500);
  };

  return (
    <div
      style={{
        padding: 14,
        borderRadius: 18,
        background: '#f8fafc',
        border: '1px solid var(--border-strong)',
        marginBottom: 14
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 10
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className={`btn ${selectedTab === 'available' ? 'btn-primary' : ''}`}
            style={{ padding: '7px 12px', fontSize: '0.82rem' }}
            onClick={() => setSelectedTab('available')}
          >
            <BookOpen size={14} /> 1. Available
          </button>
          <button
            type="button"
            className={`btn ${selectedTab === 'dynamic_ai' ? 'btn-primary' : ''}`}
            style={{ padding: '7px 12px', fontSize: '0.82rem' }}
            onClick={() => {
              setSelectedTab('dynamic_ai');
              triggerLoad({
                gameType,
                sourceMode: 'dynamic_ai',
                packOrCategory: activeOptionId,
                apiKey: sessionApiKey
              });
            }}
          >
            <Sparkles size={14} /> 2. Dynamic AI
          </button>
          <button
            type="button"
            className={`btn ${selectedTab === 'custom_prompt' ? 'btn-primary' : ''}`}
            style={{ padding: '7px 12px', fontSize: '0.82rem' }}
            onClick={() => setSelectedTab('custom_prompt')}
          >
            <Wand2 size={14} /> 3. Custom Prompt
          </button>
        </div>

        <span className="tag" style={{ color: accent }}>
          {sourceEngine?.endsWith('_live') ? `✨ Live AI · ${activeLabel}` : activeLabel}
        </span>
      </div>

      {selectedTab === 'available' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {availableOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill-option ${activeOptionId === opt.id ? 'selected' : ''}`}
              style={{ padding: '6px 11px', fontSize: '0.8rem' }}
              onClick={() =>
                triggerLoad({
                  gameType,
                  sourceMode: 'available',
                  packOrCategory: opt.id,
                  shuffle: true
                })
              }
            >
              {opt.emoji ? `${opt.emoji} ` : ''}
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            className="btn"
            style={{ padding: '6px 11px', fontSize: '0.8rem', marginLeft: 'auto' }}
            onClick={() =>
              triggerLoad({
                gameType,
                sourceMode: 'available',
                packOrCategory: activeOptionId || 'regional',
                shuffle: true
              })
            }
          >
            <Shuffle size={13} /> Shuffle
          </button>
        </div>
      )}

      {selectedTab === 'dynamic_ai' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
            Tailored to your location, category, and connected players’ ages.
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-success"
              disabled={loading}
              onClick={() =>
                triggerLoad({
                  gameType,
                  sourceMode: 'dynamic_ai',
                  packOrCategory: activeOptionId,
                  apiKey: sessionApiKey
                })
              }
            >
              <Sparkles size={14} /> {loading ? 'Generating...' : 'Generate Fresh Set'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setShowKeyInput((v) => !v)}
            >
              <KeyRound size={14} /> {sessionApiKey ? 'Gemini Key Set' : 'Optional AI Key'}
            </button>
          </div>
        </div>
      )}

      {selectedTab === 'custom_prompt' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!customPrompt.trim()) return;
            triggerLoad({
              gameType,
              sourceMode: 'custom_prompt',
              promptText: customPrompt.trim(),
              apiKey: sessionApiKey
            });
          }}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
        >
          <input
            className="input"
            style={{ flex: '1 1 260px', padding: '9px 12px', fontSize: '0.88rem' }}
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder={placeholder}
            maxLength={220}
          />
          <button type="submit" className="btn btn-primary" disabled={loading || !customPrompt.trim()}>
            <Wand2 size={14} /> {loading ? 'Building...' : 'Generate Round'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setShowKeyInput((v) => !v)}
          >
            <KeyRound size={14} />
          </button>
        </form>
      )}

      {showKeyInput && (
        <div style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="password"
            className="input"
            style={{ flex: '1 1 260px', padding: '7px 11px', fontSize: '0.82rem' }}
            value={sessionApiKey}
            onChange={(e) => setSessionApiKey(e.target.value)}
            placeholder="Optional: Paste Gemini API Key for live open-ended AI (memory only)"
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
            Leave blank for our built-in smart puzzle generator!
          </span>
        </div>
      )}
    </div>
  );
}
