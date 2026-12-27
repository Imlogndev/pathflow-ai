import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  Copy,
  Flame,
  Loader2,
  Lock,
  Sparkles,
  Trees,
} from 'lucide-react';
import {
  buildPublicProfileUrl,
  loadLocalPublicProfile,
  normalizePublicHandle,
  PublicProfileSnapshot,
  PublicRoadmapItem,
} from '../utils/publicProfile';
import { supabase } from '../services/supabaseClient';
import { PathFlowLogo } from './PathFlowLogo';
import { TreeArtworkSvg } from './TreeCustomizerStudio';
import { UserAvatar } from './UserAvatar';

interface PublicProfileViewProps {
  username: string;
  onBackHome: () => void;
  onCloneRoadmap: (roadmap: PublicRoadmapItem, authorName: string) => void;
}

const AVATAR_BG: Record<string, string> = {
  indigo: 'from-indigo-500 to-violet-600',
  emerald: 'from-emerald-500 to-teal-600',
  sky: 'from-sky-500 to-blue-600',
  violet: 'from-violet-500 to-fuchsia-600',
  amber: 'from-amber-500 to-orange-600',
  rose: 'from-rose-500 to-pink-600',
};

export const PublicProfileView: React.FC<PublicProfileViewProps> = ({
  username,
  onBackHome,
  onCloneRoadmap,
}) => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<PublicProfileSnapshot | null>(null);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      // Check local device preview cache first for instant feedback
      const localSnap = loadLocalPublicProfile(username);
      if (localSnap && active) {
        setProfile(localSnap);
      }

      try {
        const res = await fetch(`/api/public-profile?username=${encodeURIComponent(username)}`);
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const json = (await res.json()) as { ok?: boolean; profile?: PublicProfileSnapshot };
          if (active && json.ok && json.profile) {
            setProfile(json.profile);
            setLoading(false);
            return;
          }
        }
        // Direct Supabase read fallback (public_profiles RLS allows public SELECT where is_public = true)
        if (supabase) {
          const handle = normalizePublicHandle(username);
          const { data: row } = await supabase
            .from('public_profiles')
            .select('payload')
            .eq('username', handle)
            .eq('is_public', true)
            .maybeSingle<{ payload?: PublicProfileSnapshot }>();
          if (active && row?.payload) {
            setProfile(row.payload);
            setLoading(false);
            return;
          }
        }
        if (active && !localSnap) {
          setError('Hồ sơ học tập này đang đặt ở chế độ riêng tư hoặc chưa tồn tại.');
        }
      } catch {
        if (active && !localSnap) {
          setError('Không thể tải hồ sơ công khai lúc này. Vui lòng thử lại sau.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [username]);

  const handleCopyBioLink = async () => {
    try {
      await navigator.clipboard.writeText(buildPublicProfileUrl(username));
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const hoursFocused = profile ? (profile.totalFocusMinutes / 60).toFixed(1) : '0';

  return (
    <div className="min-h-screen bg-[#070B14] text-white relative overflow-x-clip">
      {/* Subtle Ambient Aurora Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(ellipse 75% 50% at 50% 0%, rgba(99,102,241,0.22), transparent 65%), radial-gradient(ellipse 60% 45% at 85% 90%, rgba(16,185,129,0.16), transparent 65%)',
        }}
      />

      {/* Minimal Top Bar */}
      <header className="pf-liquid-glass pf-liquid-glass-dark sticky top-0 z-30 border-b border-white/10">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <PathFlowLogo size={24} />
            <span>PathFlow AI</span>
          </button>

          <button
            type="button"
            onClick={handleCopyBioLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 transition-colors"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Đã chép link</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-indigo-300" />
                <span>Chia sẻ trang</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="pf-view-enter max-w-xl mx-auto px-4 py-8 pb-16 space-y-5">
        {loading && !profile ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
            <p className="text-xs">Đang tải hồ sơ học tập @{username}...</p>
          </div>
        ) : !profile ? (
          <div className="rounded-3xl border border-white/10 bg-[#0E1526]/90 p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 mx-auto flex items-center justify-center">
              <Lock className="w-6 h-6 text-slate-400" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold text-white">@{username}</h1>
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                {error || 'Hồ sơ này đang được đặt ở chế độ riêng tư.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onBackHome}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-indigo-500/20"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tạo không gian PathFlow của riêng bạn</span>
            </button>
          </div>
        ) : (
          <>
            {/* Hero Bio Card (TikTok / IG Link-in-Bio style) */}
            <section className="rounded-3xl border border-white/12 bg-gradient-to-b from-[#111A2E] to-[#0B1220] p-6 text-center space-y-4 shadow-2xl">
              <div className="flex justify-center">
                <UserAvatar
                  displayName={profile.displayName}
                  avatarColor={profile.avatarColor}
                  avatarUrl={profile.avatarUrl}
                  fallbackBgClass={`bg-gradient-to-br ${AVATAR_BG[profile.avatarColor] || AVATAR_BG.indigo}`}
                  className="w-20 h-20 rounded-3xl text-2xl font-extrabold shadow-xl ring-4 ring-white/10"
                />
              </div>

              <div className="space-y-1">
                <h1 className="text-xl font-extrabold tracking-tight text-white">
                  {profile.displayName}
                </h1>
                <p className="text-xs font-mono text-emerald-300">
                  @{profile.username} · {profile.roleTitle}
                </p>
                {profile.bio && (
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md mx-auto pt-1.5">
                    {profile.bio}
                  </p>
                )}
              </div>

              {/* Public Metrics Badges */}
              {(profile.showStreak || profile.showGarden) && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {profile.showStreak && (
                    <>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/15 border border-amber-300/25 text-xs font-bold text-amber-200 whitespace-nowrap">
                        <Flame className="w-3.5 h-3.5 text-amber-400" />
                        {profile.streakDays} ngày Streak
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-400/15 border border-indigo-300/25 text-xs font-bold text-indigo-200 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 text-indigo-300" />
                        {hoursFocused}h tập trung
                      </span>
                    </>
                  )}
                  {profile.showGarden && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/15 border border-emerald-300/25 text-xs font-bold text-emerald-200 whitespace-nowrap">
                      <Trees className="w-3.5 h-3.5 text-emerald-300" />
                      {profile.plantedTreesCount} cây đã nở
                    </span>
                  )}
                </div>
              )}
            </section>

            {/* Miniature Signature Custom Tree Showcase */}
            {profile.showGarden && profile.customTree && (
              <section className="rounded-3xl border border-white/10 bg-[#0D1526]/90 p-5 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-32 h-36 rounded-2xl bg-gradient-to-b from-indigo-950/90 to-slate-950 border border-white/10 flex items-center justify-center shrink-0 p-2">
                  <TreeArtworkSvg
                    styleId={profile.customTree.styleId}
                    paletteId={profile.customTree.paletteId}
                    glowIntensity={profile.customTree.glowIntensity}
                    useCustomColors={profile.customTree.useCustomColors}
                    customColors={profile.customTree.customColors}
                    topperId={profile.customTree.topperId}
                    baseId={profile.customTree.baseId}
                    mode={profile.customTree.mode}
                    freeform={profile.customTree.freeform}
                    className="w-28 h-32"
                  />
                </div>
                <div className="space-y-1.5 text-center sm:text-left min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    <Trees className="w-3 h-3" />
                    Cây Độc Bản trên Đảo Năng Lượng
                  </span>
                  <h2 className="text-base font-bold text-white">
                    {profile.customTree.treeName}
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Được nuôi lớn qua {profile.plantedTreesCount} phiên tập trung sâu trên PathFlow AI.
                  </p>
                </div>
              </section>
            )}

            {/* Shared Roadmaps with 1-Tap Clone */}
            {profile.showRoadmaps && profile.roadmaps.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                    Lộ trình công khai ({profile.roadmaps.length})
                  </h2>
                  <span className="text-[11px] text-emerald-300 font-medium">
                    Miễn phí sao chép 1 chạm
                  </span>
                </div>

                {profile.roadmaps.map((rm) => (
                  <div
                    key={rm.id}
                    className="rounded-3xl border border-white/12 bg-[#0E1628]/95 p-5 space-y-3.5 hover:border-indigo-400/40 transition-colors"
                  >
                    <div className="space-y-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-200 border border-indigo-400/25">
                        {rm.category} · {rm.totalLessons} bài học
                      </span>
                      <h3 className="text-base font-bold text-white leading-snug">{rm.title}</h3>
                      {rm.subtitle && (
                        <p className="text-xs text-slate-400 leading-relaxed">{rm.subtitle}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {rm.milestones.slice(0, 2).map((ms) => (
                        <div
                          key={ms.id}
                          className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/8 text-xs text-slate-300 flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-medium">{ms.title}</span>
                          <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                            {ms.lessons.length} bài
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onCloneRoadmap(rm, profile.displayName)}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 via-teal-500 to-emerald-500 hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/20 transition-[transform,opacity,background-color,border-color]"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Sao chép lộ trình này vào PathFlow (1 chạm)</span>
                    </button>
                  </div>
                ))}
              </section>
            )}

            {/* Viral Footer CTA */}
            <footer className="pt-4 text-center space-y-3">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/8 hover:bg-white/12 border border-white/12 text-xs font-semibold text-slate-200 transition-colors"
              >
                <PathFlowLogo size={18} />
                <span>Tạo trang học tập &amp; Đảo Cây miễn phí tại pathflower.vercel.app</span>
              </button>
            </footer>
          </>
        )}
      </main>
    </div>
  );
};
