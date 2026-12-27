import { useState } from 'react';
import { BookOpen, KeyRound, Shuffle, Sparkles, Wand2 } from 'lucide-react';

export type ContentSourceMode = 'available' | 'dynamic_ai' | 'custom_prompt';

interface OptionItem {
  id: string;
  label: string;
  emoji?: string;
}

interface Props {
  gameType: 'emoji_word' | 'gk_math' | 'word_rush' | 'vault';
  activeMode: ContentSourceMode;
  activeLabel: string;
  sourceEngine?: string;
  availableOptions?: OptionItem[];
  activeOptionId?: string;
  placeholder: string;
  accent: string;
  onLoad: (payload: {
    gameType: 'emoji_word' | 'gk_math' | 'word_rush' | 'vault';
    sourceMode: ContentSourceMode;
    packOrCategory?: string;
    promptText?: string;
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
    onLoad(args);
    setTimeout(() => setLoading(false), 600);
  };

  return (
    <div
      style={{
        padding: 14,
        borderRadius: 16,
        background: 'rgba(2, 6, 23, 0.56)',
        border: '1px solid rgba(255,255,255,0.14)',
        marginBottom: 16
      }}
    >
      {/* 3-Mode Primary Selector */}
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
            <BookOpen size={14} /> 1. Start with Available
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
                apiKey: sessionApiKey
              });
            }}
          >
            <Sparkles size={14} /> 2. Generate Dynamic with AI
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
          {sourceEngine === 'gemini_live' ? '✨ Live Gemini AI' : activeLabel}
        </span>
      </div>

      {/* Mode 1: Available Curated Packs */}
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
                  shuffle: false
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
                packOrCategory: activeOptionId || 'all',
                shuffle: true
              })
            }
          >
            <Shuffle size={13} /> Shuffle Deck
          </button>
        </div>
      )}

      {/* Mode 2: Dynamic AI 1-Tap */}
      {selectedTab === 'dynamic_ai' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
            Auto-tailored to your active holiday theme & connected players’ age groups!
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
                  apiKey: sessionApiKey
                })
              }
            >
              <Sparkles size={14} /> {loading ? 'Generating...' : 'Generate Fresh Set Now'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setShowKeyInput((v) => !v)}
              title="Optional Gemini API key for live open-ended LLM generation"
            >
              <KeyRound size={14} /> {sessionApiKey ? 'Gemini Key Set' : 'Optional AI Key'}
            </button>
          </div>
        </div>
      )}

      {/* Mode 3: Custom Host Prompt */}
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
            <Wand2 size={14} /> {loading ? 'Building...' : 'Generate Custom Round'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setShowKeyInput((v) => !v)}
            title="Optional Gemini API key for live open-ended LLM generation"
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
            placeholder="Optional: Paste Gemini API Key for live open-ended AI (kept in memory only)"
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
            Leave blank to use our built-in smart composer for free!
          </span>
        </div>
      )}
    </div>
  );
}
