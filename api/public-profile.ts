interface ReqLike {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const DEMO_PATHFLOW_PROFILE = {
  username: 'pathflow',
  displayName: 'PathFlow Study Lab',
  roleTitle: 'Cộng đồng Học Thông Minh & Cân Bằng',
  avatarColor: 'indigo',
  bio: 'Lộ trình học tập khoa học chuẩn Ultradian 90/20 + Active Recall SM-2. Bấm 1 chạm để sao chép lộ trình mẫu vào không gian của bạn!',
  showGarden: true,
  showStreak: true,
  showRoadmaps: true,
  streakDays: 21,
  totalFocusMinutes: 1840,
  plantedTreesCount: 24,
  customTree: {
    mode: 'freeform',
    styleId: 'sakura-moon',
    skyId: 'aurora-violet',
    paletteId: 'sakura',
    topperId: 'star',
    baseId: 'island',
    particleMode: 'fireflies',
    particleDensity: 70,
    glowIntensity: 85,
    treeName: 'Bonsai Anh Đào PathFlow',
    freeform: {
      trunkStyle: 'bonsai',
      canopyStyle: 'sakura',
      layers: 4,
      canopyWidth: 108,
      trunkHeight: 102,
      trunkColor: '#7c5238',
      canopyPrimary: '#f472b6',
      canopySecondary: '#be185d',
      glowColor: '#fde68a',
      stickers: [
        { id: 'd1', kind: 'lantern', x: 78, y: 120, scale: 1.05 },
        { id: 'd2', kind: 'butterfly', x: 148, y: 88, scale: 1 },
        { id: 'd3', kind: 'star', x: 112, y: 66, scale: 0.95 },
      ],
    },
  },
  gardenTrees: [],
  roadmaps: [
    {
      id: 'pub_rm_ielts',
      title: 'IELTS 7.0+ trong 12 tuần (Chuẩn Active Recall)',
      subtitle: 'Chia đều 4 kỹ năng Listening · Reading · Writing · Speaking không quá tải',
      category: 'Ngoại ngữ',
      color: 'indigo',
      totalLessons: 6,
      completedLessons: 4,
      milestones: [
        {
          id: 'pub_ms_1',
          title: 'Giai đoạn 1 · Xây nền Listening & Reading',
          lessons: [
            { id: 'p_l1', title: 'Luyện nghe Section 1–2 + Shadowing 30p', estimatedMinutes: 45 },
            { id: 'p_l2', title: 'Skimming & Scanning bài đọc học thuật', estimatedMinutes: 50 },
            { id: 'p_l3', title: 'Tổng hợp 100 từ vựng Academic chủ đề Education', estimatedMinutes: 40 },
          ],
        },
        {
          id: 'pub_ms_2',
          title: 'Giai đoạn 2 · Bứt phá Writing & Speaking',
          lessons: [
            { id: 'p_l4', title: 'Cấu trúc Task 1 Line & Bar Chart chuẩn band 7.5', estimatedMinutes: 50 },
            { id: 'p_l5', title: 'Viết dàn ý Task 2 Opinion Essay + chấm lỗi', estimatedMinutes: 60 },
            { id: 'p_l6', title: 'Luyện Speaking Part 2 Cue Card ghi âm tự sửa', estimatedMinutes: 45 },
          ],
        },
      ],
    },
    {
      id: 'pub_rm_dsa',
      title: 'Cấu trúc dữ liệu & Giải thuật (Ôn thi & Phỏng vấn)',
      subtitle: 'Từ Array, Linked List, Tree đến Graph & Quy hoạch động dễ hiểu',
      category: 'Lập trình & CNTT',
      color: 'emerald',
      totalLessons: 4,
      completedLessons: 2,
      milestones: [
        {
          id: 'pub_ms_dsa1',
          title: 'Trọng tâm Cấu trúc tuyến tính & Cây',
          lessons: [
            { id: 'p_d1', title: 'Two Pointers & Sliding Window trong mảng', estimatedMinutes: 50 },
            { id: 'p_d2', title: 'Stack, Queue & bài toán Ngoặc hợp lệ', estimatedMinutes: 45 },
            { id: 'p_d3', title: 'Binary Search Tree (BST) & Duyệt DFS/BFS', estimatedMinutes: 60 },
            { id: 'p_d4', title: 'Quy hoạch động cơ bản (Fibonacci, Knapsack)', estimatedMinutes: 60 },
          ],
        },
      ],
    },
  ],
  updatedAt: '2026-12-23T00:00:00.000Z',
};

function normalizeHandle(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);
}

export default async function handler(req: ReqLike, res: ResLike) {
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawUsername = Array.isArray(req.query?.username)
    ? req.query?.username[0]
    : req.query?.username;
  const username = normalizeHandle(rawUsername || '');
  if (!username || username.length < 2) {
    return res.status(400).json({ error: 'Username không hợp lệ' });
  }

  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const anonKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (supabaseUrl && anonKey) {
    try {
      const url = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/public_profiles?username=eq.${encodeURIComponent(
        username
      )}&is_public=eq.true&select=username,payload,updated_at&limit=1`;
      const resp = await fetch(url, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
      });
      if (resp.ok) {
        const rows = (await resp.json()) as { payload?: Record<string, unknown> }[];
        if (Array.isArray(rows) && rows[0]?.payload) {
          return res.status(200).json({ ok: true, profile: rows[0].payload });
        }
      }
    } catch {
      // fall through to demo handle or 404
    }
  }

  if (username === 'pathflow') {
    return res.status(200).json({ ok: true, profile: DEMO_PATHFLOW_PROFILE });
  }

  return res.status(404).json({
    ok: false,
    error: 'Hồ sơ này chưa bật chế độ công khai hoặc không tồn tại.',
  });
}
