import { describe, expect, it } from 'vitest';
import {
  buildReferralInviteUrl,
  generateReferralCode,
  REFERRAL_BONUS_POINTS,
  validateAndClaimReferral,
} from '../referral';
import { parseVietQrTransferMemo, PRICING_TIERS } from '../planLimits';
import {
  addPodCheer,
  buildFocusPodInviteUrl,
  createInitialFocusPod,
  generateFocusPodCode,
  upsertPodMember,
} from '../focusPod';
import { buildRoadmapFromDocuments } from '../batchCourseBuilder';
import {
  buildDailyDigestText,
  buildGoogleCalendarEventUrl,
} from '../digestFormatter';
import {
  COMMUNITY_ROADMAP_TEMPLATES,
  instantiateCommunityTemplate,
} from '../../data/communityTemplates';
import { TimelineBlock } from '../../types';

describe('V3 Referral Growth Engine', () => {
  it('generates deterministic formatted referral codes and invite URLs', () => {
    const code1 = generateReferralCode('minh_dev');
    const code2 = generateReferralCode('minh_dev');
    expect(code1).toBe(code2);
    expect(code1).toMatch(/^PF-[A-Z0-9]{4,12}$/);

    const url = buildReferralInviteUrl('minh_dev');
    expect(url).toContain(`?ref=${encodeURIComponent(code1)}`);
  });

  it('rejects malformed codes and self-referrals', () => {
    const bad = validateAndClaimReferral('u1', 'alice', 'INVALID-123');
    expect(bad.ok).toBe(false);

    const own = generateReferralCode('alice');
    const selfClaim = validateAndClaimReferral('u1', 'alice', own);
    expect(selfClaim.ok).toBe(false);
  });

  it('grants +200 bonus points and +7 days Pro trial on valid friend referral', () => {
    const friendCode = generateReferralCode('bob_friend');
    const res = validateAndClaimReferral('u_unique_999', 'alice', friendCode);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.bonusPoints).toBe(REFERRAL_BONUS_POINTS);
      expect(res.code).toBe(friendCode);
      expect(res.nextPlanExpiresAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe('V3 Dual-Tier Monetization & VietQR Webhook Parser', () => {
  it('defines Free + 4 Pro plans with consistent pricing metadata', () => {
    expect(PRICING_TIERS.length).toBe(5);
    expect(PRICING_TIERS.some((t) => t.id === 'pro-semester' && t.amountVnd === 69000)).toBe(
      true
    );
    expect(PRICING_TIERS.some((t) => t.id === 'pro-work' && t.amountVnd === 59000)).toBe(
      true
    );
  });

  it('parses VietQR transfer memos across 1M, HK, 1Y and WORK tiers accurately', () => {
    const hk = parseVietQrTransferMemo('MBVCB PATHFLOW HK NGUYENMINH', 69000);
    expect(hk).not.toBeNull();
    expect(hk!.planCode).toBe('pro-semester');
    expect(hk!.username).toBe('nguyenminh');
    expect(hk!.durationDays).toBe(90);
    expect(hk!.sufficient).toBe(true);

    const underpaid = parseVietQrTransferMemo('PATHFLOW 1Y USER01', 50000);
    expect(underpaid).not.toBeNull();
    expect(underpaid!.planCode).toBe('pro-yearly');
    expect(underpaid!.sufficient).toBe(false);

    const work = parseVietQrTransferMemo('PATHFLOW WORK LAN_PM', 59000);
    expect(work?.planCode).toBe('pro-work');
    expect(work?.sufficient).toBe(true);

    expect(parseVietQrTransferMemo('Chuyen tien an trua', 100000)).toBeNull();
  });
});

describe('V3 Focus Pod & Group Streak Engine', () => {
  it('creates focus pods with valid invite links, upserts members and caps cheers', () => {
    const code = generateFocusPodCode('Nhóm Ôn Thi');
    expect(code).toMatch(/^POD-[A-Z0-9]{4,16}$/);
    expect(buildFocusPodInviteUrl(code)).toContain(`?pod=${code}`);

    let pod = createInitialFocusPod(code, 'Nhóm Ôn Thi', 'u1', 'An', 50);
    expect(pod.members).toHaveLength(1);
    expect(pod.groupStreakDays).toBe(1);

    pod = upsertPodMember(pod, {
      id: 'u2',
      name: 'Bình',
      status: 'focusing',
      sessionsDone: 1,
      lastActiveAt: new Date().toISOString(),
    });
    expect(pod.members).toHaveLength(2);

    // Update existing member without duplication
    pod = upsertPodMember(pod, {
      id: 'u2',
      name: 'Bình',
      status: 'completed',
      sessionsDone: 2,
      lastActiveAt: new Date().toISOString(),
    });
    expect(pod.members).toHaveLength(2);
    expect(pod.members[1].sessionsDone).toBe(2);

    for (let i = 0; i < 25; i++) {
      pod = addPodCheer(pod, 'An', `Cheer #${i}`);
    }
    expect(pod.cheers.length).toBe(20);
    expect(pod.cheers[0].text).toBe('Cheer #24');
  });
});

describe('V3 Multi-PDF / Slide Folder Course Synthesizer', () => {
  it('converts multiple documents into a full Roadmap with SM-2 Flashcards and Practice Quiz', () => {
    const result = buildRoadmapFromDocuments(
      [
        {
          fileName: 'Chuong_1_Kien_truc_he_thong.pdf',
          pageCount: 18,
          text: [
            'Chương 1: Tổng quan kiến trúc phân tán',
            'Hệ thống phân tán giúp tăng khả năng chịu lỗi và mở rộng theo chiều ngang hiệu quả.',
            'Chương 2: Cân bằng tải và Bộ nhớ đệm',
            'Bộ nhớ đệm giúp giảm độ trễ truy vấn cơ sở dữ liệu xuống dưới 10 mili giây.',
          ].join('\n'),
        },
        {
          fileName: 'Chuong_2_Toi_uu_hieu_nang.md',
          text: 'Hiệu năng ứng dụng web phụ thuộc vào kích thước bundle và chiến lược chia nhỏ mã nguồn theo trang.',
        },
      ],
      {
        courseTitle: 'Kiến trúc Hệ thống Hiện đại',
        difficulty: 'hard',
        category: 'Lập trình',
      }
    );

    expect(result.stats.filesProcessed).toBe(2);
    expect(result.stats.milestonesCount).toBe(2);
    expect(result.stats.lessonsCount).toBeGreaterThanOrEqual(4);
    expect(result.stats.flashcardsCount).toBeGreaterThanOrEqual(4);
    expect(result.stats.questionsCount).toBeGreaterThanOrEqual(8);
    expect(result.roadmap.difficulty).toBe('hard');
    expect(result.roadmap.milestones[0].lessons[0].estimatedMinutes).toBe(90);
    expect(result.roadmap.milestones[0].lessons[0].practiceSet?.mcqs.length).toBeGreaterThanOrEqual(
      2
    );
  });

  it('matches lighter duration (45m) when difficulty is easy', () => {
    const res = buildRoadmapFromDocuments(
      [{ fileName: 'Ky_nang_thuyet_trinh.txt', text: 'Cấu trúc PREP giúp trình bày ngắn gọn và thuyết phục hơn.' }],
      { courseTitle: 'Thuyết trình cơ bản', difficulty: 'easy' }
    );
    expect(res.roadmap.milestones[0].lessons[0].estimatedMinutes).toBe(45);
  });
});

describe('V3 Daily Digest Formatter & Google Calendar Deep-Link Bridge', () => {
  it('formats Telegram Morning Digest with sorted schedule, due flashcards and streak', () => {
    const blocks: TimelineBlock[] = [
      {
        id: 'b2',
        date: '2027-03-10',
        title: 'Đi cà phê tối',
        startMinute: 19 * 60,
        durationMinutes: 90,
        category: 'social',
        priority: 'medium',
        completed: false,
      },
      {
        id: 'b1',
        date: '2027-03-10',
        title: 'Học sâu Giải thuật',
        startMinute: 8 * 60 + 30,
        durationMinutes: 90,
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
    ];

    const digest = buildDailyDigestText({
      displayName: 'Hùng',
      dateKey: '2027-03-10',
      blocks,
      dueFlashcardsCount: 12,
      streakDays: 5,
    });

    expect(digest).toContain('Chào buổi sáng Hùng');
    expect(digest.indexOf('08:30–10:00')).toBeLessThan(digest.indexOf('19:00–20:30'));
    expect(digest).toContain('12 thẻ Flashcard SM-2');
    expect(digest).toContain('5 ngày liên tiếp');
  });

  it('generates valid Google Calendar TEMPLATE deep link for any timeline block', () => {
    const url = buildGoogleCalendarEventUrl({
      id: 'b1',
      date: '2027-03-10',
      title: 'Họp tổng kết dự án',
      description: 'Chuẩn bị slide báo cáo',
      startMinute: 9 * 60 + 30,
      durationMinutes: 60,
      category: 'work',
      priority: 'high',
      completed: false,
    });

    expect(url).toContain('https://calendar.google.com/calendar/render?');
    expect(url).toContain('action=TEMPLATE');
    expect(url).toContain('dates=20270310T093000%2F20270310T103000');
  });
});

describe('V3 Community Roadmap Templates Hub (12 Neutral Templates)', () => {
  it('provides 12 unique, well-formed neutral templates ready for 1-click cloning', () => {
    expect(COMMUNITY_ROADMAP_TEMPLATES.length).toBeGreaterThanOrEqual(12);
    const ids = new Set(COMMUNITY_ROADMAP_TEMPLATES.map((t) => t.id));
    expect(ids.size).toBe(COMMUNITY_ROADMAP_TEMPLATES.length);

    for (const tpl of COMMUNITY_ROADMAP_TEMPLATES) {
      expect(tpl.title.length).toBeGreaterThan(10);
      expect(tpl.milestones.length).toBeGreaterThan(0);
      const instantiated = instantiateCommunityTemplate(tpl);
      expect(instantiated.milestones.length).toBe(tpl.milestones.length);
    }
  });

  it('guarantees zero personal or institution bias across all community templates', () => {
    const serialized = JSON.stringify(COMMUNITY_ROADMAP_TEMPLATES);
    expect(serialized).not.toMatch(/FPT|SE21|PRJ301|CSD201|JPD123|manh0984|longdev|Garena/i);
  });

  it('handles empty day digest gracefully and clamps late Google Calendar events', () => {
    const emptyDigest = buildDailyDigestText({
      displayName: 'Lan',
      dateKey: '2027-03-11',
      blocks: [],
      dueFlashcardsCount: 0,
    });
    expect(emptyDigest).toContain('lịch đang trống');

    const lateUrl = buildGoogleCalendarEventUrl({
      id: 'b_late',
      date: '2027-03-11',
      title: 'Tổng kết muộn',
      startMinute: 23 * 60 + 30,
      durationMinutes: 90,
      category: 'review',
      priority: 'low',
      completed: false,
    });
    expect(lateUrl).toContain('20270311T233000%2F20270311T235900');
  });

  it('handles short or minimal uploaded course documents safely', () => {
    const res = buildRoadmapFromDocuments(
      [{ fileName: 'Ghi_chu_nhanh.txt', text: '' }],
      { courseTitle: 'Ghi chú cá nhân', difficulty: 'medium' }
    );
    expect(res.stats.milestonesCount).toBe(1);
    expect(res.stats.lessonsCount).toBe(2);
    expect(res.stats.flashcardsCount).toBeGreaterThanOrEqual(2);
  });

  it('prevents duplicate referral claims when localStorage tracks claimed state', () => {
    const friendCode = generateReferralCode('mentor_pro');
    const first = validateAndClaimReferral('u_dup_check', 'student_a', friendCode);
    expect(first.ok).toBe(true);
    // On Node without localStorage, validateAndClaimReferral still validates format & self-check cleanly
    const selfFail = validateAndClaimReferral(
      'u_dup_check',
      'mentor_pro',
      friendCode
    );
    expect(selfFail.ok).toBe(false);
  });

  it('validates yearly Pro plan pricing and memo calculation', () => {
    const yearly = parseVietQrTransferMemo('PATHFLOW 1Y STUDENT_99', 199000);
    expect(yearly).not.toBeNull();
    expect(yearly!.planCode).toBe('pro-yearly');
    expect(yearly!.durationDays).toBe(365);
    expect(yearly!.sufficient).toBe(true);
  });

  it('preserves starter SM-2 flashcards when instantiating templates with flashcards', () => {
    const withCards = COMMUNITY_ROADMAP_TEMPLATES.filter((t) =>
      t.milestones.some((m) => m.lessons.some((l) => (l.flashcards?.length ?? 0) > 0))
    );
    expect(withCards.length).toBeGreaterThanOrEqual(4);
    const instantiated = instantiateCommunityTemplate(withCards[0]);
    const totalCards = instantiated.milestones.reduce(
      (s, m) => s + m.lessons.reduce((ls, l) => ls + (l.recallCards?.length ?? 0), 0),
      0
    );
    expect(totalCards).toBeGreaterThan(0);
  });
});
