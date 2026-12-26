export const CUSTOM_WALLPAPER_STORAGE_KEY = 'pathflow_custom_wallpaper_v1';
export const MAX_WALLPAPER_FILE_BYTES = 10 * 1024 * 1024; // 10MB raw limit
export const MAX_WALLPAPER_DIMENSION = 1600;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function isValidWallpaperDataUrl(url?: string | null): boolean {
  if (typeof url !== 'string') return false;
  return (
    url.startsWith('data:image/webp;base64,') ||
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/png;base64,')
  );
}

export function loadCustomWallpaperDataUrl(): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CUSTOM_WALLPAPER_STORAGE_KEY);
    return isValidWallpaperDataUrl(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveCustomWallpaperDataUrl(dataUrl: string | null): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    if (!dataUrl) {
      localStorage.removeItem(CUSTOM_WALLPAPER_STORAGE_KEY);
      return true;
    }
    if (!isValidWallpaperDataUrl(dataUrl)) return false;
    localStorage.setItem(CUSTOM_WALLPAPER_STORAGE_KEY, dataUrl);
    return true;
  } catch {
    return false;
  }
}

/**
 * Compresses any JPG/PNG/WebP character/scene wallpaper client-side using HTML Canvas
 * (max 1600px, WebP/JPEG quality 0.78) so it fits smoothly inside localStorage.
 */
export async function processWallpaperFileToDataUrl(
  file: File
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    return { ok: false, error: 'Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.' };
  }
  if (file.size > MAX_WALLPAPER_FILE_BYTES) {
    return { ok: false, error: 'Ảnh vượt quá giới hạn 10MB. Vui lòng chọn ảnh nhẹ hơn.' };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(
          1,
          MAX_WALLPAPER_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
        );
        const w = Math.max(1, Math.round((img.naturalWidth || 1280) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 720) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ ok: false, error: 'Trình duyệt không hỗ trợ xử lý ảnh nền.' });
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        let dataUrl = canvas.toDataURL('image/webp', 0.78);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        }
        // Re-compress at lower quality if still large (> 650KB base64)
        if (dataUrl.length > 650_000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.62);
        }

        URL.revokeObjectURL(objectUrl);
        resolve({ ok: true, dataUrl });
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ ok: false, error: 'Không thể nén ảnh nền. Vui lòng thử ảnh khác.' });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ ok: false, error: 'Không đọc được file ảnh này.' });
    };
    img.src = objectUrl;
  });
}
