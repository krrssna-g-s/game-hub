/**
 * Pure client-side image processor for player profile photos.
 *
 * Center-crops any uploaded or camera-captured image into a crisp 128x128 JPEG
 * data URL (typically 6-14 KB) so it transmits instantaneously over WebSockets
 * without bloating room broadcasts or requiring external file storage.
 */

const MAX_INPUT_BYTES = 8 * 1024 * 1024; // 8 MB raw photo safety cap
const TARGET_SIZE = 128;
const MAX_OUTPUT_DATA_URL_LENGTH = 22_000;

export async function compressProfilePhoto(file: File): Promise<string> {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Photo is too large — please pick an image under 8 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image. Please try another photo.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = TARGET_SIZE;
    canvas.height = TARGET_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas is not supported in this browser.');
    }

    // Center square crop preserving aspect ratio
    const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - side) / 2));
    const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - side) / 2));

    ctx.fillStyle = '#16181F';
    ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE);

    let quality = 0.8;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > MAX_OUTPUT_DATA_URL_LENGTH && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
