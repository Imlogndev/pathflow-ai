import {
  CompanionPetSettings,
  PetCustomQuote,
  PetVoiceTone,
  UserRewardsState,
} from '../types';
import { IslandPetId, ISLAND_PETS_CATALOG } from '../utils/focusGarden';
import { ensureRewardsState } from '../utils/rewards';

export const MAX_CUSTOM_QUOTE_LENGTH = 100;
export const MAX_CUSTOM_NAME_LENGTH = 24;
export const MAX_CUSTOM_QUOTES = 50;
export const PET_FEED_POINT_COST = 10;
export const MAX_DAILY_PET_FEEDS = 3;

export type PetGrowthStage = 1 | 2 | 3;

export interface PetGrowthInfo {
  stage: PetGrowthStage;
  label: string;
  feedCount: number;
  nextThreshold: number | null;
  progressPct: number;
}

export function getPetGrowthStage(feedCountRaw = 0): PetGrowthInfo {
  const feedCount = Math.max(0, Math.floor(Number(feedCountRaw) || 0));
  if (feedCount < 5) {
    return {
      stage: 1,
      label: 'Bé con',
      feedCount,
      nextThreshold: 5,
      progressPct: Math.min(100, Math.round((feedCount / 5) * 100)),
    };
  }
  if (feedCount < 15) {
    return {
      stage: 2,
      label: 'Đang lớn',
      feedCount,
      nextThreshold: 15,
      progressPct: Math.min(100, Math.round(((feedCount - 5) / 10) * 100)),
    };
  }
  return {
    stage: 3,
    label: 'Trưởng thành',
    feedCount,
    nextThreshold: null,
    progressPct: 100,
  };
}

export function getFedTodayCount(settings: CompanionPetSettings, todayKey: string): number {
  if (settings.fedDate !== todayKey) return 0;
  return Math.max(0, Math.min(MAX_DAILY_PET_FEEDS, Math.floor(Number(settings.fedTodayCount) || 0)));
}

export function hasAvailableFreeMeal(settings: CompanionPetSettings, todayKey: string): boolean {
  return settings.freeMealGrantedDate === todayKey && settings.freeMealUsedDate !== todayKey;
}

/**
 * Grants today's 1x/day free meal idempotently.
 * Unticking/reticking a task, reloading, or opening another device NEVER grants a 2nd free meal on the same day.
 */
export function grantDailyFreeMeal(
  settings: CompanionPetSettings,
  todayKey: string
): { nextSettings: CompanionPetSettings; newlyGranted: boolean } {
  if (settings.freeMealGrantedDate === todayKey) {
    return { nextSettings: settings, newlyGranted: false };
  }
  return {
    nextSettings: {
      ...settings,
      freeMealGrantedDate: todayKey,
    },
    newlyGranted: true,
  };
}

export function feedCompanionPet(
  settings: CompanionPetSettings,
  rewardsState: UserRewardsState | undefined,
  todayKey: string
):
  | {
      ok: true;
      usedFreeMeal: boolean;
      pointsSpent: number;
      leveledUp: boolean;
      newStage: PetGrowthInfo;
      nextSettings: CompanionPetSettings;
      nextRewards: UserRewardsState;
    }
  | {
      ok: false;
      reason: 'daily_limit' | 'insufficient_points';
      currentPoints: number;
      neededPoints: number;
    } {
  const safeRewards = ensureRewardsState(rewardsState);
  const fedToday = getFedTodayCount(settings, todayKey);
  if (fedToday >= MAX_DAILY_PET_FEEDS) {
    return {
      ok: false,
      reason: 'daily_limit',
      currentPoints: safeRewards.points,
      neededPoints: PET_FEED_POINT_COST,
    };
  }

  const prevStage = getPetGrowthStage(settings.feedCount ?? 0).stage;
  const freeAvailable = hasAvailableFreeMeal(settings, todayKey);

  if (freeAvailable) {
    const nextFeedCount = Math.max(0, Math.floor(Number(settings.feedCount) || 0)) + 1;
    const newStage = getPetGrowthStage(nextFeedCount);
    return {
      ok: true,
      usedFreeMeal: true,
      pointsSpent: 0,
      leveledUp: newStage.stage > prevStage,
      newStage,
      nextSettings: {
        ...settings,
        feedCount: nextFeedCount,
        fedDate: todayKey,
        fedTodayCount: fedToday + 1,
        freeMealUsedDate: todayKey,
      },
      nextRewards: safeRewards,
    };
  }

  if (safeRewards.points < PET_FEED_POINT_COST) {
    return {
      ok: false,
      reason: 'insufficient_points',
      currentPoints: safeRewards.points,
      neededPoints: PET_FEED_POINT_COST,
    };
  }

  const nextFeedCount = Math.max(0, Math.floor(Number(settings.feedCount) || 0)) + 1;
  const newStage = getPetGrowthStage(nextFeedCount);
  const nextRewards: UserRewardsState = {
    ...safeRewards,
    points: safeRewards.points - PET_FEED_POINT_COST,
    history: [
      {
        id: `feed_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'redeem' as const,
        title: `Cho ${settings.customName} ăn`,
        points: -PET_FEED_POINT_COST,
        createdAt: new Date().toISOString(),
      },
      ...safeRewards.history,
    ].slice(0, 40),
  };

  return {
    ok: true,
    usedFreeMeal: false,
    pointsSpent: PET_FEED_POINT_COST,
    leveledUp: newStage.stage > prevStage,
    newStage,
    nextSettings: {
      ...settings,
      feedCount: nextFeedCount,
      fedDate: todayKey,
      fedTodayCount: fedToday + 1,
    },
    nextRewards,
  };
}

export const PET_TONE_LABELS: Record<PetVoiceTone, { label: string; desc: string }> = {
  gentle: { label: 'Nhẹ nhàng', desc: 'Ấm áp, giảm áp lực' },
  funny: { label: 'Hài hước', desc: 'Vui vẻ, gần gũi' },
  firm: { label: 'Nghiêm khắc vừa phải', desc: 'Rõ ràng, giúp vào guồng' },
};

/**
 * 66 curated Vietnamese daily motivational quotes (22 per tone).
 * Rules:
 * - Zero blaming or guilt-tripping when tasks are missed.
 * - Concise (<= 100 chars) so mobile bubbles stay crisp within 2 lines.
 */
export const BUILTIN_PET_QUOTES: Record<PetVoiceTone, readonly string[]> = {
  gentle: [
    'Hôm nay chỉ cần xong một việc quan trọng nhất là đã rất ổn rồi.',
    'Bước chậm cũng vẫn là đang tiến về phía trước, cứ thong thả nhé.',
    'Uống một ngụm nước, hít thở sâu rồi mở việc nhẹ nhất ra trước.',
    'Mười lăm phút tập trung êm ái hôm nay đã là một chiến thắng nhỏ.',
    'Bạn không cần hoàn hảo, chỉ cần bắt đầu nhẹ nhàng cùng mình.',
    'Mệt thì nghỉ một nhịp ngắn, rồi quay lại khi đầu óc thấy thoáng hơn.',
    'Mỗi trang sách hôm nay đều âm thầm giúp bạn nhẹ lòng vào ngày thi.',
    'Làm từng phần nhỏ một thôi, chia nhỏ ra sẽ thấy dễ thở hơn nhiều.',
    'Hôm nay bạn chỉ cần tốt hơn cảm giác lo lắng của chính mình một chút.',
    'Một tách trà ấm, bàn học gọn gàng và 25 phút yên tĩnh là đủ đẹp rồi.',
    'Cứ đi theo nhịp riêng của bạn, không cần chạy đua với ai cả.',
    'Xong một gạch đầu dòng nhỏ cũng xứng đáng được tự khen mình nhé.',
    'Nếu thấy ngợp, mình cùng chọn đúng một việc 15 phút làm trước thôi.',
    'Não bộ thích sự đều đặn hơn là ép sức, giữ nhịp êm là bền nhất.',
    'Dù hôm nay bận đến đâu, một khoảng lặng ngắn vẫn giúp bạn nạp lại sức.',
    'Bắt đầu luôn là phần khó nhất, qua 5 phút đầu mọi thứ sẽ dịu lại.',
    'Ghi lại một ý chính hôm nay là đã tặng phiên bản ngày mai một món quà.',
    'Cứ kiên nhẫn với bản thân như cách bạn chờ một mầm cây lớn lên nhé.',
    'Ánh sáng của một ngày tốt nằm ở lúc bạn chọn mở sách mà không vội vã.',
    'Mình ở đây canh giờ cùng bạn, làm xong phiên này nhớ đứng dậy vươn vai.',
    'Tâm trí thư thái thì chữ tự thấm, đừng tự tạo thêm căng thẳng nhé.',
    'Mỗi ngày góp một chút đều tay, cuối tuần nhìn lại bạn sẽ thấy bất ngờ.',
  ],
  funny: [
    'Não bảo nghỉ 5 phút, nhớ đừng để nó lướt hết 5 tiếng nhé.',
    'Mở sách lên nào, kiến thức không tự nhảy vào đầu qua sóng Wi-Fi đâu.',
    'Mình canh bàn học cho bạn, còn bạn canh đừng mở tab mua sắm nhé.',
    'Học xong một phiên 25 phút là đủ quyền tự thưởng ly nước mát rồi.',
    'Deadline ở xa thì thấy hiền, làm trước một chút cho nó hiền mãi nhé.',
    'Điện thoại để úp xuống một lúc, lát nữa tin nhắn vẫn ở đó chờ bạn.',
    'Bấm bắt đầu đi, 5 phút nữa cơn buồn ngủ sẽ tự động rút lui thôi.',
    'Một phiên tập trung xịn bằng ba tiếng ngồi nhìn màn hình thở dài.',
    'Giỏi hay chưa tính sau, cứ mở tài liệu ra nhìn mặt nó trước đã.',
    'Đừng để cái giường quyến rũ, làm xong một việc rồi nằm mới sướng.',
    'Hôm nay mình ngồi im làm cảnh, phần tỏa sáng nhường hết cho bạn đó.',
    'Cà phê hay nước lọc sẵn sàng chưa? Bật đồng hồ là vào việc ngay.',
    'Tích tiểu thành đại, ôn 5 thẻ mỗi ngày tới lúc thi khỏi phải cầu may.',
    'Cất bớt 10 tab trình duyệt đi, não bạn sẽ cảm ơn rối rít luôn.',
    'Chỉ cần làm xong việc đầu tiên, mấy việc sau sẽ tự thấy dễ thương hơn.',
    'Mình hứa không kêu meo ồn ào nếu bạn tập trung trọn 25 phút này.',
    'Ghi chú ngắn gọn thôi, viết dài quá lát nữa chính mình đọc cũng chóng mặt.',
    'Học kiểu vui vẻ: làm xong một bài, vươn vai một cái, cười một cái.',
    'Không cần làm siêu nhân hôm nay, làm người hoàn thành đúng 1 việc là ngầu rồi.',
    'Cứ thử 10 phút đi, nếu vào guồng thì chạy tiếp, không thì nghỉ xả hơi.',
    'Chống cằm suy nghĩ cũng tốt, nhưng gõ dòng đầu tiên vẫn nhanh xong hơn.',
    'Đặt mục tiêu nhỏ xinh thôi để tối nay còn khoe với mình là đã xong nhé.',
  ],
  firm: [
    'Bớt nghĩ thêm một chút, mở việc đầu tiên ra làm 15 phút trước đã.',
    'Chọn đúng một việc quan trọng nhất, tắt thông báo và bắt đầu ngay.',
    'Đợi có hứng sẽ rất lâu, hành động trước rồi cảm hứng sẽ tự theo sau.',
    'Chia việc lớn thành một bước 25 phút rõ ràng và hoàn thành dứt điểm.',
    'Tập trung trọn một phiên còn hơn làm nửa vời suốt cả buổi chiều.',
    'Gọn gàng mục tiêu hôm nay: việc nào cần xong trước thì xử lý trước.',
    'Đừng đổi kế hoạch liên tục, bám sát một khung giờ này rồi đánh giá sau.',
    'Mười phút đầu quyết định cả nhịp ngày hôm nay — vào việc dứt khoát nhé.',
    'Đặt điện thoại ra xa tầm tay trong 25 phút, bạn sẽ thấy tốc độ khác hẳn.',
    'Xong một việc rõ ràng rồi mới chuyển sang việc kế tiếp, tránh làm song song.',
    'Giữ lời hứa nhỏ với chính mình hôm nay sẽ xây nền kỷ luật cho cả tuần.',
    'Đọc tới đâu tóm tắt tới đó, chủ động nhớ lại luôn hiệu quả hơn đọc lướt.',
    'Tập trung sâu trong khung giờ đã chọn, xong giờ thì nghỉ ngơi trọn vẹn.',
    'Bắt đầu từ phần khó vừa sức khi đầu óc còn tỉnh táo là nước đi thông minh.',
    'Ít việc nhưng làm tới nơi tới chốn luôn thắng danh sách dài không hồi kết.',
    'Xác định rõ đầu ra của phiên này trước khi bấm đồng hồ tập trung.',
    'Giữ nhịp đều mỗi ngày quan trọng hơn những đợt tăng tốc rồi kiệt sức.',
    'Nếu việc đang lớn quá, cắt ngay lát đầu tiên 20 phút và xử lý liền.',
    'Một bước tiến thật sự hôm nay giá trị hơn mười bản kế hoạch để ngắm.',
    'Đừng để sự cầu toàn giữ chân bạn ở vạch xuất phát — làm bản nháp trước.',
    'Chốt giờ kết thúc rõ ràng để tập trung hết mình trong khoảng thời gian đó.',
    'Từng phiên tập trung gọn gàng sẽ cộng dồn thành kết quả rất đáng nể.',
  ],
};

export function getDefaultPetName(petId: IslandPetId): string {
  const spec = ISLAND_PETS_CATALOG.find((p) => p.id === petId);
  if (!spec) return 'Mèo Cam';
  if (petId === 'lofi-cat') return 'Mèo Cam';
  if (petId === 'matcha-fox') return 'Cáo Matcha';
  if (petId === 'night-owl') return 'Cú Đêm';
  return spec.label.slice(0, MAX_CUSTOM_NAME_LENGTH);
}

export function normalizeCustomQuoteText(raw: string): string {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CUSTOM_QUOTE_LENGTH);
}

export function normalizeCustomPetName(raw: string, petId: IslandPetId): string {
  const cleaned = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CUSTOM_NAME_LENGTH);
  return cleaned || getDefaultPetName(petId);
}

function isValidPetId(val: unknown): val is IslandPetId {
  return val === 'lofi-cat' || val === 'matcha-fox' || val === 'night-owl';
}

function isValidTone(val: unknown): val is PetVoiceTone {
  return val === 'gentle' || val === 'funny' || val === 'firm';
}

export function normalizeCompanionPetSettings(
  raw: unknown,
  unlockedPets?: IslandPetId[]
): CompanionPetSettings {
  const fallbackPet: IslandPetId =
    unlockedPets && unlockedPets.length > 0
      ? unlockedPets[unlockedPets.length - 1]
      : 'lofi-cat';

  if (!raw || typeof raw !== 'object') {
    return {
      petId: fallbackPet,
      customName: getDefaultPetName(fallbackPet),
      tone: 'gentle',
      sourceMode: 'mixed',
      showBubble: true,
      customQuotes: [],
    };
  }

  const obj = raw as Partial<CompanionPetSettings>;
  const petId: IslandPetId = isValidPetId(obj.petId) ? obj.petId : fallbackPet;
  const customName = normalizeCustomPetName(obj.customName ?? '', petId);
  const tone: PetVoiceTone = isValidTone(obj.tone) ? obj.tone : 'gentle';
  const sourceMode = obj.sourceMode === 'custom_only' ? 'custom_only' : 'mixed';
  const showBubble = obj.showBubble !== false;

  const customQuotes: PetCustomQuote[] = Array.isArray(obj.customQuotes)
    ? obj.customQuotes
        .map((q, idx) => {
          if (!q || typeof q !== 'object') return null;
          const text = normalizeCustomQuoteText((q as Partial<PetCustomQuote>).text ?? '');
          if (!text) return null;
          const id =
            typeof (q as Partial<PetCustomQuote>).id === 'string' &&
            (q as Partial<PetCustomQuote>).id!.trim()
              ? (q as Partial<PetCustomQuote>).id!.trim()
              : `pq_${idx + 1}`;
          return { id, text };
        })
        .filter((q): q is PetCustomQuote => q !== null)
        .slice(0, MAX_CUSTOM_QUOTES)
    : [];

  const feedCount = Math.max(0, Math.floor(Number(obj.feedCount) || 0));
  const fedDate = typeof obj.fedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.fedDate)
    ? obj.fedDate
    : undefined;
  const fedTodayCount = Math.max(
    0,
    Math.min(MAX_DAILY_PET_FEEDS, Math.floor(Number(obj.fedTodayCount) || 0))
  );
  const freeMealGrantedDate =
    typeof obj.freeMealGrantedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.freeMealGrantedDate)
      ? obj.freeMealGrantedDate
      : undefined;
  const freeMealUsedDate =
    typeof obj.freeMealUsedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.freeMealUsedDate)
      ? obj.freeMealUsedDate
      : undefined;

  return {
    petId,
    customName,
    tone,
    sourceMode,
    showBubble,
    customQuotes,
    feedCount,
    fedDate,
    fedTodayCount,
    freeMealGrantedDate,
    freeMealUsedDate,
  };
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic daily quote picker (zero AI calls, reload-stable within the same day).
 * - In 'mixed' mode with custom quotes present, uses a 50/50 daily split so custom quotes
 *   appear frequently (~half the days) instead of being drowned out by the 22 built-in quotes.
 * - Changing tone or editing custom quotes updates the result immediately.
 */
export function pickDailyPetQuote(
  settings: CompanionPetSettings,
  todayKey: string,
  userId: string
): { text: string; isCustom: boolean } {
  const custom = settings.customQuotes
    .map((q) => normalizeCustomQuoteText(q.text))
    .filter(Boolean);
  const builtins = BUILTIN_PET_QUOTES[settings.tone] ?? BUILTIN_PET_QUOTES.gentle;

  if (settings.sourceMode === 'custom_only' && custom.length > 0) {
    const idx = stableHash(`${todayKey}::${userId}::custom`) % custom.length;
    return { text: custom[idx], isCustom: true };
  }

  if (settings.sourceMode === 'mixed' && custom.length > 0) {
    const useCustomToday = stableHash(`${todayKey}::${userId}::${settings.tone}::pool`) % 2 === 0;
    if (useCustomToday) {
      const idx = stableHash(`${todayKey}::${userId}::custom`) % custom.length;
      return { text: custom[idx], isCustom: true };
    }
  }

  const idx = stableHash(`${todayKey}::${userId}::${settings.tone}`) % builtins.length;
  return { text: builtins[idx], isCustom: false };
}

export function getEligiblePetQuotePool(settings: CompanionPetSettings): string[] {
  const custom = Array.from(
    new Set(settings.customQuotes.map((q) => normalizeCustomQuoteText(q.text)).filter(Boolean))
  );
  const builtins = BUILTIN_PET_QUOTES[settings.tone] ?? BUILTIN_PET_QUOTES.gentle;
  if (settings.sourceMode === 'custom_only' && custom.length > 0) {
    return custom;
  }
  if (settings.sourceMode === 'mixed' && custom.length > 0) {
    return Array.from(new Set([...custom, ...builtins]));
  }
  return [...builtins];
}

export function pickNextDifferentPetQuote(
  settings: CompanionPetSettings,
  currentQuote: string,
  stepSeed: number
): { text: string; changed: boolean } {
  const pool = getEligiblePetQuotePool(settings);
  const candidates = pool.filter((q) => q !== currentQuote);
  if (candidates.length === 0) {
    return { text: currentQuote, changed: false };
  }
  const idx = Math.abs(stepSeed) % candidates.length;
  return { text: candidates[idx], changed: true };
}

const DAILY_QUOTE_OVERRIDE_PREFIX = 'pathflow_pet_daily_quote_v1_';

interface LocalDailyQuoteOverride {
  date: string;
  tone: PetVoiceTone;
  sourceMode: CompanionPetSettings['sourceMode'];
  quote: string;
}

export function loadLocalDailyQuoteOverride(
  userId: string,
  todayKey: string,
  settings: CompanionPetSettings
): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${DAILY_QUOTE_OVERRIDE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalDailyQuoteOverride>;
    if (
      parsed.date !== todayKey ||
      parsed.tone !== settings.tone ||
      parsed.sourceMode !== settings.sourceMode ||
      typeof parsed.quote !== 'string'
    ) {
      return null;
    }
    const pool = getEligiblePetQuotePool(settings);
    return pool.includes(parsed.quote) ? parsed.quote : null;
  } catch {
    return null;
  }
}

export function saveLocalDailyQuoteOverride(
  userId: string,
  todayKey: string,
  settings: CompanionPetSettings,
  quote: string
): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const payload: LocalDailyQuoteOverride = {
      date: todayKey,
      tone: settings.tone,
      sourceMode: settings.sourceMode,
      quote,
    };
    localStorage.setItem(`${DAILY_QUOTE_OVERRIDE_PREFIX}${userId}`, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}
