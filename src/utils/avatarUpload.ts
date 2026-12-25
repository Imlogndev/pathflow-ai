export type ProfileTabId = 'profile' | 'schedule' | 'notifications' | 'backup';

export const PROFILE_TABS: {
  id: ProfileTabId;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'profile', label: 'Hồ sơ & Link Bio', shortLabel: 'Hồ sơ' },
  { id: 'schedule', label: 'Lịch & Nhịp sống', shortLabel: 'Lịch sống' },
  { id: 'notifications', label: 'Thông báo & Kết nối', shortLabel: 'Thông báo' },
  { id: 'backup', label: 'Sao lưu & Riêng tư', shortLabel: 'Sao lưu' },
];

export function resolveProfileTab(raw?: string | null): ProfileTabId {
  if (raw === 'profile' || raw === 'schedule' || raw === 'notifications' || raw === 'backup') {
    return raw;
  }
  return 'profile';
}

export const AVATAR_OUTPUT_SIZE = 256;
export const AVATAR_MAX_INPUT_BYTES = 5 * 1024 * 1024; // 5 MB raw upload limit
export const AVATAR_MAX_DATA_URL_LENGTH = 90_000; // ~65 KB compressed data URL cap for fast Cloud JSONB & Presence sync
export const ALLOWED_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function validateAvatarFile(file: {
  type: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  const mime = (file.type || '').toLowerCase().trim();
  if (!ALLOWED_AVATAR_MIME_TYPES.includes(mime as (typeof ALLOWED_AVATAR_MIME_TYPES)[number])) {
    return {
      ok: false,
      error: 'Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.',
    };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return {
      ok: false,
      error: 'Tệp ảnh trống hoặc không hợp lệ.',
    };
  }
  if (file.size > AVATAR_MAX_INPUT_BYTES) {
    return {
      ok: false,
      error: 'Ảnh vượt quá giới hạn 5MB. Vui lòng chọn ảnh nhẹ hơn.',
    };
  }
  return { ok: true };
}

export function isValidAvatarDataUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.length < 32 || trimmed.length > AVATAR_MAX_DATA_URL_LENGTH) return false;
  return /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(trimmed);
}

/**
 * Computes a centered square crop rectangle for any aspect ratio image.
 */
export function computeSquareCropRect(
  width: number,
  height: number
): { sx: number; sy: number; size: number } {
  const safeW = Math.max(1, Math.floor(width));
  const safeH = Math.max(1, Math.floor(height));
  const size = Math.min(safeW, safeH);
  const sx = Math.floor((safeW - size) / 2);
  const sy = Math.floor((safeH - size) / 2);
  return { sx, sy, size };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh từ thiết bị.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Validates, center-crops to a square, resizes to 256×256px, and compresses to lightweight WebP/JPEG.
 */
export async function processAvatarFileToDataUrl(
  file: File
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  const check = validateAvatarFile(file);
  if (!check.ok) return check;

  if (typeof document === 'undefined') {
    return { ok: false, error: 'Trình duyệt không hỗ trợ xử lý ảnh.' };
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const img = await loadImageElement(rawDataUrl);
    const { sx, sy, size } = computeSquareCropRect(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height
    );

    const canvas = document.createElement('canvas');
    canvas.width = AVATAR_OUTPUT_SIZE;
    canvas.height = AVATAR_OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, error: 'Không khởi tạo được bộ nén ảnh trên trình duyệt.' };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, size, size, 0, 0, AVATAR_OUTPUT_SIZE, AVATAR_OUTPUT_SIZE);

    // Prefer lightweight WebP; fall back cleanly to JPEG and step down quality if needed
    const attempts: [string, number][] = [
      ['image/webp', 0.82],
      ['image/webp', 0.68],
      ['image/jpeg', 0.82],
      ['image/jpeg', 0.65],
      ['image/jpeg', 0.5],
    ];

    for (const [mime, quality] of attempts) {
      const encoded = canvas.toDataURL(mime, quality);
      if (isValidAvatarDataUrl(encoded)) {
        return { ok: true, dataUrl: encoded };
      }
    }

    return {
      ok: false,
      error: 'Ảnh sau khi nén vẫn quá dung lượng cho phép. Hãy chọn ảnh đơn giản hơn.',
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể xử lý ảnh đại diện.',
    };
  }
}
