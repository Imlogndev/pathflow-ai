export const MIN_REWARD_COMPLETION_RATIO = 0.8;

export interface FocusYoutubeStation {
  id: string;
  videoId: string;
  label: string;
  subtitle: string;
  emoji: string;
}

export const FOCUS_YOUTUBE_STATIONS: FocusYoutubeStation[] = [
  {
    id: 'piano-rain',
    videoId: 'KZIeCradL0c',
    label: 'Piano & Tiếng Mưa',
    subtitle: '2 giờ Tập trung sâu · Pomodoro 25/5 Piano & Mưa',
    emoji: '🌧️',
  },
  {
    id: 'lofi-girl',
    videoId: 'n61ULEU7CO0',
    label: 'Lofi Beats Study',
    subtitle: 'Best of Lofi Hip Hop · Học & làm việc cực êm',
    emoji: '🎧',
  },
  {
    id: 'piano-warm',
    videoId: 'sjkrrmBnpGE',
    label: 'Nhạc Tập Trung 4 Giờ',
    subtitle: 'Ambient Study Music · Tăng khả năng ghi nhớ',
    emoji: '🎹',
  },
  {
    id: 'lofi-night',
    videoId: 'lTRiuFIWV54',
    label: 'Lofi Đêm Khuya (1 A.M)',
    subtitle: '1 A.M Study Session · Không gian học tối yên tĩnh',
    emoji: '🌙',
  },
];

export interface FocusClaimEligibility {
  eligible: boolean;
  requiredSeconds: number;
  remainingSecondsToUnlock: number;
  creditedMinutes: number;
  percentCompleted: number;
}

/**
 * Anti-cheat rule (Forest-style):
 * Users MUST actually focus for at least 80% of the chosen session duration
 * (e.g., 20m/25m, 40m/50m, 72m/90m) before they can claim a Focus Garden tree & XP.
 * Credited minutes always match real focused time (never inflated).
 */
export function evaluateFocusClaimEligibility(
  totalMinutes: number,
  focusedSeconds: number
): FocusClaimEligibility {
  const safeTotalMins = Math.max(1, Math.round(totalMinutes));
  const totalSeconds = safeTotalMins * 60;
  const safeFocused = Math.max(0, Math.min(totalSeconds, Math.floor(focusedSeconds)));
  const requiredSeconds = Math.ceil(totalSeconds * MIN_REWARD_COMPLETION_RATIO);
  const eligible = safeFocused >= requiredSeconds;
  const remainingSecondsToUnlock = Math.max(0, requiredSeconds - safeFocused);
  const percentCompleted = Math.min(100, Math.round((safeFocused / totalSeconds) * 100));
  const creditedMinutes = eligible
    ? Math.max(1, Math.min(safeTotalMins, Math.round(safeFocused / 60)))
    : 0;

  return {
    eligible,
    requiredSeconds,
    remainingSecondsToUnlock,
    creditedMinutes,
    percentCompleted,
  };
}

/**
 * Extracts a safe 11-character YouTube Video ID from standard YouTube URLs or raw ID.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Direct 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

      const parts = url.pathname.split('/').filter(Boolean);
      if (
        (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') &&
        parts[1] &&
        /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function buildYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
    videoId
  )}?rel=0&modestbranding=1&playsinline=1`;
}
