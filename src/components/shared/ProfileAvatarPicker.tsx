import React, { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { PROFILE_AVATARS } from '../../data/profileAvatars';
import { compressProfilePhoto } from '../../utils/avatarImage';

/**
 * Peacock / Paramount+ inspired 4x2 circular profile picture selector.
 *
 * Slot #1 is "+ Add Photo" (opens camera or photo library, center-crops and
 * compresses client-side to a <= 16 KB 128x128 JPEG data URL).
 * Slots #2-#8 are curated illustrated circular character portraits.
 */
export interface ProfileAvatarPickerProps {
  selectedAvatarId: string;
  customPhotoUrl: string;
  onSelectPreset: (avatarId: string) => void;
  onSelectCustomPhoto: (dataUrl: string) => void;
}

export const ProfileAvatarPicker: React.FC<ProfileAvatarPickerProps> = ({
  selectedAvatarId,
  customPhotoUrl,
  onSelectPreset,
  onSelectCustomPhoto
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsProcessing(true);
    try {
      const compressed = await compressProfilePhoto(file);
      onSelectCustomPhoto(compressed);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not load photo.');
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="cg-avatar-picker">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="sr-only"
        onChange={handleFileChange}
        aria-label="Upload custom profile photo"
      />

      <div className="cg-avatar-grid" role="radiogroup" aria-label="Choose profile picture">
        {/* Slot 1: + Add Photo / Custom Selfie */}
        <button
          type="button"
          className={`cg-avatar-option ${customPhotoUrl ? 'is-selected' : ''}`}
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing}
          aria-pressed={Boolean(customPhotoUrl)}
        >
          <span className="cg-avatar-circle cg-avatar-circle--upload">
            {customPhotoUrl ? (
              <img src={customPhotoUrl} alt="Your photo" className="cg-avatar-circle__img" />
            ) : (
              <Camera size={24} aria-hidden="true" />
            )}
          </span>
          <span className="cg-avatar-label">
            {isProcessing ? 'Saving…' : customPhotoUrl ? 'Your Photo' : '+ Add Photo'}
          </span>
        </button>

        {/* Slots 2-8: Peacock/Paramount+ style character portraits */}
        {PROFILE_AVATARS.map((preset) => {
          const isSelected = !customPhotoUrl && selectedAvatarId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`cg-avatar-option ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onSelectPreset(preset.id)}
            >
              <span className="cg-avatar-circle">
                <img
                  src={preset.imageUrl}
                  alt={preset.label}
                  className="cg-avatar-circle__img"
                  draggable={false}
                />
              </span>
              <span className="cg-avatar-label">{preset.label}</span>
            </button>
          );
        })}
      </div>

      {uploadError && (
        <p className="cg-avatar-error" role="alert">
          {uploadError}
        </p>
      )}
    </div>
  );
};
